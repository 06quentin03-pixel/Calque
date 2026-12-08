/* Calque — outil de développement (ne fait pas partie de l'application) : conversion de la collection d'éléments
   QElectroTech (fichiers .elmt) en symboles de schéma pour Calque.

   Licence de la collection (fichier ELEMENTS.LICENSE de qelectrotech-elements) : utilisation libre dans les schémas ;
   redistribution hors d'un schéma sous licence Creative Commons Attribution 3.0 (CC BY 3.0). Les symboles convertis sont
   donc redistribués avec l'attribution (THIRD_PARTY_LICENSES.md, js/qetindex.js) et la mention des modifications.

   Utilisation :  node outils/qet2calque.mjs <dossier qelectrotech-elements> [identifiant du commit]
   Produit :      js/qetindex.js (catalogue : noms, catégories, bornes, boîtes) et js/qet/<catégorie>.js (dessins).

   Modifications apportées par la conversion (mentionnées dans l'attribution) :
   - échelle : 1 px QElectroTech = 0,5 mm (la grille de 10 px devient la grille de 5 mm de Calque) ;
   - le symbole est déplacé pour que ses bornes tombent sur la grille de 5 mm (symboles impossibles à aligner écartés) ;
   - textes dynamiques (repère, numéros de bornes) retirés : Calque les dessine lui-même ; les numéros servent à nommer les bornes ;
   - remplissages hachurés remplacés par aucun remplissage ; bornes classées par colonne (gauche à droite, haut en bas).
   Aucune donnée technique n'est ajoutée : seuls le dessin, le nom et les bornes sont repris. */
import fs from 'node:fs';
import path from 'node:path';

const SRC = process.argv[2];
const COMMIT = process.argv[3] || 'inconnu';
if (!SRC || !fs.existsSync(path.join(SRC, '10_electric'))) { console.error('Dossier qelectrotech-elements introuvable'); process.exit(1); }
const RACINE = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const RACINES = [['10_allpole', 'a'], ['11_singlepole', 'u'], ['91_en_60617', 'i']];
const K = 0.5; // mm par px

/* ---------------- lecture XML minimale (le format .elmt est simple et régulier) ---------------- */
const ent = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCharCode(parseInt(n, 16))).replace(/&amp;/g, '&');
function attrs(s) { const o = {}; for (const m of s.matchAll(/([\w:-]+)="([^"]*)"/g)) o[m[1]] = ent(m[2]); return o; }
function balises(xml, nom) { const out = []; const re = new RegExp(`<${nom}\\b([^>]*?)(/>|>([\\s\\S]*?)</${nom}>)`, 'g'); for (const m of xml.matchAll(re)) out.push({ a: attrs(m[1]), corps: m[3] || '' }); return out; }
const texteDe = (corps, nom) => { const m = corps.match(new RegExp(`<${nom}>([\\s\\S]*?)</${nom}>`)); return m ? ent(m[1]).trim() : ''; };
function nomFr(xml) {
  const n = {}; for (const m of xml.matchAll(/<name lang="([\w_]+)">([^<]*)<\/name>/g)) n[m[1]] = ent(m[2]).trim();
  return (n.fr || n.en || Object.values(n)[0] || '').replace(/\s+/g, ' ').trim();
}

/* ---------------- styles ---------------- */
const EP = { none: 0, thin: 0.18, normal: 0.35, hight: 0.5, eleve: 0.7 };
const TRAIT = { normal: 0, dashed: 1, dotted: 2, dashdotted: 3 };
const COULEURS = { black: '#000', white: '#fff', red: '#d00', green: '#2a2', blue: '#22c', gray: '#888', lightgray: '#ccc', orange: '#f80', yellow: '#ee0', brun: '#8b4513',
  HTMLOrangeTomato: '#ff6347', HTMLBlueDeepSkyBlue: '#00bfff', HTMLGrayGainsboro: '#dcdcdc', HTMLBlueCornflowerBlue: '#6495ed', HTMLBlueDodgerBlue: '#1e90ff', HTMLWhiteAliceBlue: '#f0f8ff' };
const STYLES = [], STYLE_IDX = new Map();
function style(s) {
  const o = {}; for (const p of String(s || '').split(';')) { const [k, v] = p.split(':'); if (k) o[k.trim()] = (v || '').trim(); }
  const ep = o['line-weight'] in EP ? EP[o['line-weight']] : 0.35, tr = TRAIT[o['line-style']] || 0;
  let fill = o.filling && o.filling !== 'none' ? COULEURS[o.filling] || null : null; // hachures : aucun remplissage
  /* la couleur des traits suit l'encre du schéma (noir) : seules les couleurs de remplissage sont gardées */
  const cle = `${ep}|${tr}|${fill || ''}`;
  if (!STYLE_IDX.has(cle)) { STYLE_IDX.set(cle, STYLES.length); STYLES.push([ep, tr, fill]); }
  return STYLE_IDX.get(cle);
}

/* ---------------- préfixes de repère (désignation de référence usuelle, d'après la catégorie) ---------------- */
function prefixe(chemin, role, kinds, nom) {
  const c = chemin.toLowerCase();
  if (role === 'bobine') return /contacteur/i.test(nom || '') ? 'KM' : /tempo|temporis|timer/i.test(nom || '') ? 'KT' : /t[ée]l[ée]rupteur/i.test(nom || '') ? 'KL' : 'KA';
  if (role === 'borne') return 'X';
  if (role === 'renvoi') return '';
  const R = [[/fuse|fusib/, 'F'], [/thermal|thermique|overload/, 'F'], [/surge|parafoudre/, 'F'], [/differential|residual|differentiel/, 'Q'], [/breaker|disjonct|circuit_break|switch_disconnector|sectionn|isolat/, 'Q'],
    [/200_fuses_protective/, 'Q'], [/310_relays/, 'KA'], [/push_button|bouton|selector|lever_switch|switches|interrupt/, 'S'], [/optical_signal|voyant|lamp_sign/, 'H'], [/acoustic/, 'H'], [/380_signaling/, 'S'],
    [/motor|moteur/, 'M'], [/transformer|transfo/, 'T'], [/power_suppl|alimentation|uninterruptible|ups/, 'G'], [/batter/, 'G'], [/generator|generat/, 'G'], [/converter|inverter|variat/, 'U'],
    [/sensor|capteur|detector|detect|390_sensors/, 'B'], [/meter|measur|instrument|ammeter|voltmeter|compteur/, 'P'], [/130_terminals/, 'X'], [/connector|plug|socket|prise/, 'X'], [/cable|wiring/, 'W'],
    [/lamp|light|eclair|lumin/, 'E'], [/heat|chauff|resist/, 'E'], [/valve|vanne|actuator/, 'Y'], [/plc|automat/, 'A'], [/semicond|electronic|diode|transistor/, 'V'], [/capacit|condens/, 'C'], [/induct/, 'L']];
  for (const [re, p] of R) if (re.test(c)) return p;
  if (kinds.type === 'protection') return 'Q';
  return '';
}

/* ---------------- conversion d'un élément ---------------- */
const ecart = { sansBorne: 0, horsGrille: 0, licence: 0, erreur: 0, image: 0 };
function convertir(xml, rel) {
  const def = attrs((xml.match(/<definition\b([^>]*)>/) || [, ''])[1]);
  if (def.type && def.type !== 'element') return null;
  const inf = (xml.match(/<informations>([\s\S]*?)<\/informations>/) || [, ''])[1];
  const lic = (inf.match(/License:\s*(.*)/i) || [, ''])[1].trim();
  if (lic && !/elements_license|Creative Commons|CC[- ]BY/i.test(lic)) { ecart.licence++; return null; }
  const auteur = ((inf.match(/Author:\s*(.*)/i) || [, ''])[1] || '').trim();
  const desc = (xml.match(/<description>([\s\S]*)<\/description>/) || [, ''])[1];
  if (/<image\b/.test(desc)) { ecart.image++; return null; }
  const kinds = {}; for (const k of balises(xml, 'kindInformation')) kinds[k.a.name] = k.corps.trim();
  const lt = def.link_type || 'simple';
  /* bornes */
  const tb = balises(desc, 'terminal').map((t) => ({ x: +t.a.x, y: +t.a.y, n: (t.a.name || '').trim(), o: t.a.orientation }));
  if (!tb.length) { ecart.sansBorne++; return null; }
  const dx = ((tb[0].x % 10) + 10) % 10, dy = ((tb[0].y % 10) + 10) % 10;
  if (!tb.every((t) => (((t.x - dx) % 10) + 10) % 10 === 0 && (((t.y - dy) % 10) + 10) % 10 === 0)) { ecart.horsGrille++; return null; }
  const X = (v) => Math.round((+v - dx) * K * 100) / 100, Y = (v) => Math.round((+v - dy) * K * 100) / 100, L = (v) => Math.round(+v * K * 100) / 100;
  /* textes dynamiques « saisis » (numéros de bornes) : nomment la borne la plus proche */
  const numeros = balises(desc, 'dynamic_text').filter((d) => d.a.text_from === 'UserText').map((d) => ({ x: +d.a.x, y: +d.a.y, s: texteDe(d.corps, 'text') })).filter((d) => d.s && d.s.length <= 5);
  const bornes = tb.map((t) => {
    let n = t.n;
    if (!n) { let best = null, bd = 16; for (const d of numeros) { const dd = Math.hypot(d.x - t.x, d.y - t.y); if (dd < bd) { bd = dd; best = d; } } if (best) n = best.s; }
    return { n, x: X(t.x), y: Y(t.y) };
  }).sort((a, b) => a.x - b.x || a.y - b.y);
  /* noms distincts : un nom absent ou déjà pris devient le rang de la borne (ou, s'il est pris aussi, rang + lettre) */
  const pris = new Set();
  bornes.forEach((b, i) => {
    if (!b.n || pris.has(b.n)) { let n = String(i + 1), k = 0; while (pris.has(n)) n = String(i + 1) + 'abcdefghijklmnopqrstuvwxyz'[k++]; b.n = n; }
    pris.add(b.n);
  });
  /* dessin */
  const P = []; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const ext = (x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
  for (const m of desc.matchAll(/<(line|polygon|rect|ellipse|circle|arc|text)\b([^>]*?)(\/>|>([\s\S]*?)<\/\1>)/g)) {
    const t = m[1], a = attrs(m[2]);
    try {
      if (t === 'line') { const p = ['l', X(a.x1), Y(a.y1), X(a.x2), Y(a.y2), style(a.style)]; const e1 = a.end1 && a.end1 !== 'none', e2 = a.end2 && a.end2 !== 'none'; if (e1 || e2) p.push(e1 ? a.end1[0] : '', e2 ? a.end2[0] : '', L(a.length1 || 1.5), L(a.length2 || 1.5)); P.push(p); ext(p[1], p[2]); ext(p[3], p[4]); }
      else if (t === 'polygon') { const pts = []; for (let i = 1; a['x' + i] !== undefined; i++) { pts.push(X(a['x' + i]), Y(a['y' + i])); ext(X(a['x' + i]), Y(a['y' + i])); } if (pts.length >= 4) P.push(['p', a.closed === 'false' ? 0 : 1, pts, style(a.style)]); }
      else if (t === 'rect') { const p = ['r', X(a.x), Y(a.y), L(a.width), L(a.height), style(a.style)]; if (+a.rx || +a.ry) p.push(L(a.rx || 0), L(a.ry || 0)); P.push(p); ext(p[1], p[2]); ext(p[1] + p[3], p[2] + p[4]); }
      else if (t === 'ellipse' || t === 'circle') { const w = a.width ?? a.diameter, h = a.height ?? a.diameter; const p = ['e', X(a.x), Y(a.y), L(w), L(h), style(a.style)]; P.push(p); ext(p[1], p[2]); ext(p[1] + p[3], p[2] + p[4]); }
      else if (t === 'arc') { const p = ['a', X(a.x), Y(a.y), L(a.width), L(a.height), +a.start || 0, +a.angle || 0, style(a.style)]; P.push(p); ext(p[1], p[2]); ext(p[1] + p[3], p[2] + p[4]); }
      else if (t === 'text') {
        const s = (a.text || '').trim(); if (!s) continue;
        let taille = +a.size || 0; if (!taille && a.font) taille = +String(a.font).split(',')[1] || 9;
        const p = ['t', X(a.x), Y(a.y), L(taille || 9), s.slice(0, 40)]; if (+a.rotation) p.push(+a.rotation); P.push(p); ext(p[1], p[2]);
      }
    } catch { ecart.erreur++; return null; }
  }
  for (const b of bornes) ext(b.x, b.y);
  if (!P.length) { ecart.erreur++; return null; }
  /* rôle pour les renvois croisés de Calque */
  let role = null, type = null;
  if (lt === 'master' && kinds.type === 'coil') role = 'bobine';
  else if (lt === 'slave') { role = 'contact'; type = kinds.type === 'power' ? 'P' : kinds.state === 'NC' ? 'NF' : 'NO'; }
  else if (lt === 'terminal') role = 'borne';
  else if ((lt === 'next_report' || lt === 'previous_report') && bornes.length === 1) role = 'renvoi';
  if (role === 'borne' && bornes.length !== 2) role = null;
  const r1 = (v) => Math.round(v * 100) / 100;
  return { rel, nom: nomFr(xml) || path.basename(rel), auteur: /qelectrotech team/i.test(auteur) ? '' : auteur.slice(0, 60), role, type,
    tempo: /delay/.test(kinds.type || '') ? kinds.type : null, pre: prefixe(rel, role, kinds, nomFr(xml)), bornes, boite: [r1(x0), r1(y0), r1(x1), r1(y1)], P };
}

/* ---------------- parcours ---------------- */
const nomDossier = (d) => { const f = path.join(d, 'qet_directory'); if (!fs.existsSync(f)) return path.basename(d); return nomFr(fs.readFileSync(f, 'utf8')) || path.basename(d); };
const CATS = [], ENTREES = [], DESSINS = new Map();
for (const [rac, lettre] of RACINES) {
  const base = path.join(SRC, '10_electric', rac);
  for (const sous of fs.readdirSync(base).sort()) {
    const dir = path.join(base, sous); if (!fs.statSync(dir).isDirectory()) continue;
    const id = lettre + (lettre === 'i' ? sous.slice(-2) : sous.split('_')[0]);
    const sousCats = new Map();
    const parcourir = (d) => {
      for (const f of fs.readdirSync(d).sort()) {
        const p = path.join(d, f);
        if (fs.statSync(p).isDirectory()) { parcourir(p); continue; }
        if (!f.endsWith('.elmt')) continue;
        const rel = path.relative(path.join(SRC, '10_electric'), p).replace(/\\/g, '/');
        let e; try { e = convertir(fs.readFileSync(p, 'utf8'), rel); } catch (err) { ecart.erreur++; continue; }
        if (!e) continue;
        const sd = path.relative(dir, path.dirname(p)).split(path.sep)[0] || '';
        if (sd && !sousCats.has(sd)) sousCats.set(sd, nomDossier(path.join(dir, sd)));
        e.t = 'qet:' + rel.replace(/\.elmt$/, ''); e.cat = id; e.sous = sd;
        ENTREES.push(e);
        if (!DESSINS.has(id)) DESSINS.set(id, []);
        DESSINS.get(id).push([e.t, e.P]);
      }
    };
    parcourir(dir);
    if (DESSINS.has(id)) CATS.push({ id, n: nomDossier(dir).replace(/^\d+- /, ''), grp: rac === '91_en_60617' ? 'CEI 60617' : rac === '11_singlepole' ? 'Unifilaire' : 'Multifilaire', subs: Object.fromEntries(sousCats) });
  }
}

/* ---------------- écriture ---------------- */
const EN_TETE = `/* Calque — FICHIER GÉNÉRÉ par outils/qet2calque.mjs : ne pas modifier à la main.
   Symboles de la collection d'éléments QElectroTech (https://github.com/qelectrotech/qelectrotech-elements, commit ${COMMIT}),
   © les auteurs de QElectroTech, sous licence Creative Commons Attribution 3.0 (http://creativecommons.org/licenses/by/3.0/).
   Modifiés par Calque : conversion en millimètres (1 px = 0,5 mm), alignement des bornes sur la grille de 5 mm, textes
   dynamiques retirés, hachures supprimées. Voir THIRD_PARTY_LICENSES.md. */\n`;
const js = (v) => JSON.stringify(v);
const lignes = ENTREES.map((e) => js([e.t, e.nom, e.cat, e.sous, e.pre, e.role, e.type, e.bornes.map((b) => [b.n, b.x, b.y]), e.boite, e.auteur || 0, e.tempo || 0]));
fs.writeFileSync(path.join(RACINE, 'js/qetindex.js'), `${EN_TETE}
/* une entrée : [t, nom, catégorie, sous-catégorie, préfixe du repère, rôle, type de contact, bornes [[nom, x, y]…] (mm),
   boîte [x0, y0, x1, y1] (mm), auteur (s'il n'est pas l'équipe QElectroTech), temporisation] */
const QET_SOURCE = ${js({ depot: 'https://github.com/qelectrotech/qelectrotech-elements', commit: COMMIT, licence: 'CC BY 3.0', url: 'http://creativecommons.org/licenses/by/3.0/' })};
const QET_CATS = ${js(CATS)};
const QET_STYLES = ${js(STYLES)};
const QET_INDEX = [
${lignes.join(',\n')}
];
export { QET_CATS, QET_INDEX, QET_SOURCE, QET_STYLES };
`);
const dossier = path.join(RACINE, 'js/qet');
fs.mkdirSync(dossier, { recursive: true });
for (const f of fs.readdirSync(dossier)) if (f.endsWith('.js')) fs.unlinkSync(path.join(dossier, f));
for (const [id, l] of DESSINS) fs.writeFileSync(path.join(dossier, id + '.js'), `${EN_TETE}export default {\n${l.map(([t, p]) => `${js(t)}:${js(p)}`).join(',\n')}\n};\n`);
console.log(`${ENTREES.length} symboles, ${CATS.length} catégories, ${STYLES.length} styles ; écartés :`, ecart);
console.log('Fichiers :', [...DESSINS.keys()].map((k) => `js/qet/${k}.js`).join(' '));
