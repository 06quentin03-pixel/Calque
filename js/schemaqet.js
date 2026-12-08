/* Calque — module « schemaqet » : symboles de la collection QElectroTech dans les schémas électriques.
   Sans écran (testable avec Node).

   Les symboles viennent de la collection d'éléments QElectroTech (licence CC BY 3.0, voir THIRD_PARTY_LICENSES.md),
   convertis par outils/qet2calque.mjs : catalogue dans qetindex.js (noms, catégories, bornes, boîtes), dessins dans
   qet/<catégorie>.js, chargés à la demande (catégorie par catégorie) pour garder un démarrage rapide sur l'iPad.

   Chaque symbole est déclaré dans SYM_BY (schemasymboles.js) dès le chargement de ce module, avec le même format que les
   symboles dessinés par Calque : { t, cat, n, pre, role, type, bornes, boite, draw }. Les équipotentielles, repères,
   renvois croisés, nomenclatures et le nettoyage du format fonctionnent donc sans attendre les dessins. Tant que le dessin
   d'une catégorie n'est pas chargé, le symbole est dessiné en attente (cadre pointillé et bornes).
   Identifiant : « qet: » + chemin du fichier dans la collection (stable). */
import { SYM_BY } from './schemasymboles.js';
import { QET_CATS, QET_INDEX, QET_SOURCE, QET_STYLES } from './qetindex.js';

const DESSINS = new Map(); // t → primitives
const CHARGEES = new Map(); // catégorie → promesse
const QET = []; // définitions (ordre du catalogue)
const QET_CAT_BY = new Map(QET_CATS.map((c) => [c.id, c]));
const plier = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/* ---------------- dessin des primitives (canvas en mm ; compatible PDF, SVG et DXF) ---------------- */
const TIRETS = [null, [1.5, 1], [0.3, 0.8], [1.5, 0.8, 0.3, 0.8]];
function appliquerStyle(c, si, encre) {
  const [ep, tr, fill] = QET_STYLES[si] || [0.35, 0, null];
  c.lineWidth = ep || 0.35; c.setLineDash(TIRETS[tr] || []);
  return { trait: ep > 0, fill: fill === '#000' ? encre : fill === '#fff' ? '#FFFFFF' : fill };
}
function finir(c, st) { if (st.fill) { c.fillStyle = st.fill; c.fill(); } if (st.trait) c.stroke(); }
function bout(c, x, y, vx, vy, forme, lg) {
  const n = Math.hypot(vx, vy) || 1, ux = vx / n, uy = vy / n;
  if (forme === 'c') { c.beginPath(); c.arc(x - ux * lg / 2, y - uy * lg / 2, lg / 2, 0, Math.PI * 2); c.stroke(); return; }
  const bx = x - ux * lg, by = y - uy * lg, px = -uy * lg / 2, py = ux * lg / 2;
  c.beginPath(); c.moveTo(bx + px, by + py); c.lineTo(x, y); c.lineTo(bx - px, by - py);
  if (forme === 't' || forme === 'd') { c.closePath(); c.save(); c.fillStyle = c.strokeStyle; c.fill(); c.restore(); }
  c.stroke();
}
function dessinerPrimitives(c, prims) {
  const encre = c.strokeStyle;
  for (const p of prims) {
    c.save();
    switch (p[0]) {
      case 'l': { const st = appliquerStyle(c, p[5], encre); c.beginPath(); c.moveTo(p[1], p[2]); c.lineTo(p[3], p[4]); if (st.trait) c.stroke();
        c.setLineDash([]); if (p[6]) bout(c, p[1], p[2], p[1] - p[3], p[2] - p[4], p[6], p[8]); if (p[7]) bout(c, p[3], p[4], p[3] - p[1], p[4] - p[2], p[7], p[9]); break; }
      case 'p': { const st = appliquerStyle(c, p[3], encre), q = p[2]; c.beginPath(); c.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) c.lineTo(q[i], q[i + 1]); if (p[1]) c.closePath(); finir(c, p[1] ? st : { trait: st.trait, fill: null }); break; }
      case 'r': { const st = appliquerStyle(c, p[5], encre); c.beginPath(); c.rect(p[1], p[2], p[3], p[4]); finir(c, st); break; }
      case 'e': { const st = appliquerStyle(c, p[5], encre); c.beginPath(); c.ellipse(p[1] + p[3] / 2, p[2] + p[4] / 2, Math.abs(p[3] / 2), Math.abs(p[4] / 2), 0, 0, Math.PI * 2); finir(c, st); break; }
      case 'a': { /* angles Qt : 0 à 3 h, sens inverse des aiguilles d'une montre ; canvas : sens des aiguilles */
        const st = appliquerStyle(c, p[7], encre), a0 = (-p[5] * Math.PI) / 180, a1 = (-(p[5] + p[6]) * Math.PI) / 180;
        c.beginPath(); c.ellipse(p[1] + p[3] / 2, p[2] + p[4] / 2, Math.abs(p[3] / 2), Math.abs(p[4] / 2), 0, a0, a1, p[6] > 0); if (st.trait) c.stroke(); break; }
      case 't': { c.translate(p[1], p[2]); if (p[5]) c.rotate((p[5] * Math.PI) / 180);
        c.font = `${Math.max(1.2, p[3] * 0.75)}px Helvetica, Arial, sans-serif`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = encre; c.fillText(p[4], 0, 0); break; }
      default: break;
    }
    c.restore();
  }
}
/* dessin d'attente : cadre pointillé de la boîte et traits vers les bornes */
function attente(c, d) {
  const b = d.boite; c.save(); c.lineWidth = 0.2; c.setLineDash([1, 1]); c.beginPath(); c.rect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); c.stroke(); c.restore();
  for (const p of d.bornes) { c.beginPath(); c.arc(p.x, p.y, 0.6, 0, Math.PI * 2); c.stroke(); }
}

/* mode « Tester » : le dessin d'un symbole de la collection ne bouge pas ; un contact fermé est montré par un trait vert
   entre ses bornes (chaque pôle), un appareil déclenché par une croix rouge */
function etatTest(c, d, etat) {
  c.save(); c.setLineDash([]); c.lineCap = 'round';
  if (etat.ferme === true) { c.strokeStyle = 'rgba(30,143,78,.85)'; c.lineWidth = 0.7; for (const [a, b] of paires(d)) { c.beginPath(); c.moveTo(a.x + 1.2, a.y); c.lineTo(b.x + 1.2, b.y); c.stroke(); } }
  if (etat.declenche) { const b = d.boite, x = b.x1 + 1.5, y = b.y0 + 1.5; c.strokeStyle = '#D12F2F'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(x - 1.2, y - 1.2); c.lineTo(x + 1.2, y + 1.2); c.moveTo(x + 1.2, y - 1.2); c.lineTo(x - 1.2, y + 1.2); c.stroke(); }
  c.restore();
}
/* pôles : bornes par paires verticales (haut, bas) dans l'ordre des colonnes ; [] si le symbole n'est pas fait ainsi */
function paires(d) {
  const b = d.bornes; if (b.length < 2 || b.length % 2) return [];
  const out = []; for (let i = 0; i < b.length; i += 2) { if (b[i + 1].x !== b[i].x || !(b[i + 1].y > b[i].y)) return []; out.push([b[i], b[i + 1]]); }
  return out;
}

/* ---------------- comportement dans le mode « Tester » (simulation.js) ----------------
   Déduit du rôle, du nom et de la catégorie du symbole. k : 'poussoir' (revient au repos), 'manuel' (garde sa position),
   'protection' (fermée, déclenchée au toucher), 'thermique' (pôles passants, déclenche ses contacts), 'passant',
   'charge' (récepteur à 2 bornes), 'moteur3' (3 phases) ; nf : contact à ouverture ; lib : [en marche, à l'arrêt].
   null : non simulé (signalé dans le mode « Tester »). */
const LIBS = [[/voyant|lampe|gyrophare|flash|eclairage|fluorescent|luminaire/, ['allumé', 'éteint']], [/sonnerie|sirene|avertisseur|buzzer|klaxon|ronfleur|haut-parleur|sifflet/, ['sonne', 'silencieux']],
  [/moteur|ventilat|pompe/, ['tourne', 'arrêté']], [/electrovanne|vanne/, ['ouverte', 'fermée']], [/frein/, ['alimenté', 'au repos']], [/chauff|resistance/, ['chauffe', 'arrêté']], [/compteur|horloge/, ['compte', 'arrêté']]];
const RECEPTEUR = /^(voyant|lampe|gyrophare|flash|eclairage|tube fluorescent|luminaire|sonnerie|sirene|avertisseur|buzzer|klaxon|ronfleur|haut-parleur|sifflet|moteur|ac motor|servo|ventilat|pompe|electrovanne|frein|element chauffant|resistance|compteur horaire|bobine|organe de commande|relais)/;
function comportementQet(d) {
  const n = plier(d.n), f = `${d.qcat}/${d.sous}`, pp = paires(d), nf = /\b(nf|nc)\b|ouverture|repos/.test(n) && !/(no|nf|nc)\s*\/\s*(no|nf|nc)/.test(n);
  const lib = (LIBS.find(([re]) => re.test(n)) || [, ['en marche', 'arrêté']])[1];
  const impulsion = /telerupteur|bistable/.test(n) || undefined;
  if (d.role === 'bobine') return d.bornes.length === 2 ? { k: 'charge', lib: ['enclenché', 'au repos'], impulsion } : null;
  if (d.role === 'contact' || d.role === 'borne' || d.role === 'renvoi') return null; // traités par le moteur (repère, équipotentielles)
  if (/parafoudre|varistance|eclateur|limiteur de tension/.test(n)) return null;
  if (/^(voyant|lampe|gyrophare|sonnerie|sirene|avertisseur|buzzer)/.test(n)) return d.bornes.length === 2 ? { k: 'charge', lib } : null;
  if (/relais thermique/.test(n) || /30_thermal/.test(f)) return pp.length ? { k: 'thermique' } : null;
  if (/^(disjoncteur|fusible|porte[- ]?fusible|sectionneur|interrupteur[- ]sectionneur|interrupteur differentiel|interrupteur triphase a ouverture|discontacteur|itcv)/.test(n) || /^(a200|u200)\//.test(f)) return pp.length ? { k: 'protection' } : null;
  if (pp.length && /arret d.?urgence|coup de poing/.test(n)) return { k: 'manuel', nf: true };
  if (pp.length === 1 && /rotat|tournant/.test(n)) return { k: 'manuel', nf };
  if (pp.length === 1 && !/sans retour/.test(n) && (/poussoir|pedale|tirette|retour automatique|de passage/.test(n) || /20_push_buttons/.test(f))) return { k: 'poussoir', nf };
  if (pp.length && (/21_selector|25_lever/.test(f) || /interrupteur|commutateur|bouton tournant|selecteur|manipulateur|fin de course|thermostat|pressostat|capteur|actionne par|detecteur|dispositif sensible|contact horloge|contact a (fermeture|ouverture)/.test(n))) return { k: 'manuel', nf };
  if (/ampere|amperemetre|compteur d.?energie|wattheure|varheure/.test(n)) return pp.length === 1 ? { k: 'passant' } : null;
  if (RECEPTEUR.test(n)) {
    const ph = d.bornes.filter((b) => !/^(pe|terre|t)$/i.test(b.n));
    if (/^(moteur|ac motor|servo)/.test(n) && /tri|3/.test(n) && ph.length === 3) return { k: 'moteur3', lib, bornes: d.bornes.map((b, i) => i).filter((i) => !/^(pe|terre|t)$/i.test(d.bornes[i].n)) };
    if (d.bornes.length === 2) return { k: 'charge', lib: /^(bobine|organe|relais)/.test(n) ? ['enclenché', 'au repos'] : lib, impulsion };
  }
  return null;
}

/* ---------------- déclaration des symboles ---------------- */
for (const e of QET_INDEX) {
  const [t, n, cat, sous, pre, role, type, bornes, bx, auteur, tempo] = e;
  const d = {
    t, n, cat: 'qet', qcat: cat, sous, pre: pre || '', role: role || null, bornes: bornes.map(([bn, x, y]) => ({ n: String(bn), x, y })),
    boite: { x0: bx[0], y0: bx[1], x1: bx[2], y1: bx[3] }, qet: true, auteur: auteur || null,
    draw(c, etat) { const p = DESSINS.get(t); if (p) dessinerPrimitives(c, p); else attente(c, d); if (etat) etatTest(c, d, etat); },
  };
  if (type) d.type = type;
  if (tempo) d.tempo = tempo;
  if (role === 'contact' && type === 'P') d.pp = Math.floor(d.bornes.length / 2);
  d.sim = comportementQet(d);
  QET.push(d);
  if (!SYM_BY.has(t)) SYM_BY.set(t, d);
}

/* ---------------- chargement des dessins ---------------- */
function chargerCategorie(cat) {
  if (!QET_CAT_BY.has(cat)) return Promise.resolve(false);
  if (!CHARGEES.has(cat)) {
    CHARGEES.set(cat, import(`./qet/${cat}.js`).then((m) => { for (const [t, p] of Object.entries(m.default)) DESSINS.set(t, p); return true; })
      .catch((err) => { CHARGEES.delete(cat); throw err; }));
  }
  return CHARGEES.get(cat);
}
const estQet = (t) => typeof t === 'string' && t.startsWith('qet:');
const dessinPret = (t) => !estQet(t) || DESSINS.has(t);
/* charge les catégories des symboles QElectroTech utilisés par des schémas (avant un dessin ou un export) */
function chargerPourSchemas(sch) {
  const cats = new Set();
  for (const f of (sch && sch.folios) || []) for (const s of f.syms || []) if (estQet(s.t) && !DESSINS.has(s.t)) { const d = SYM_BY.get(s.t); if (d && d.qcat) cats.add(d.qcat); }
  return Promise.all([...cats].map(chargerCategorie)).then(() => cats.size);
}
function chargerTout() { return Promise.all(QET_CATS.map((c) => chargerCategorie(c.id))); }

/* ---------------- recherche (insensible aux accents et à la casse) ---------------- */
let INDEX_RECH = null;
function chercherQet(q, opts) {
  const mots = plier(q).split(/\s+/).filter(Boolean);
  if (!INDEX_RECH) INDEX_RECH = QET.map((d) => plier(`${d.n} ${d.pre} ${(QET_CAT_BY.get(d.qcat) || {}).n || ''} ${(QET_CAT_BY.get(d.qcat) || {}).subs?.[d.sous] || ''} ${d.t}`));
  const max = (opts && opts.max) || 200, out = [];
  for (let i = 0; i < QET.length && out.length < max; i++) {
    const d = QET[i]; if (opts && opts.cat && d.qcat !== opts.cat) continue;
    if (mots.every((m) => INDEX_RECH[i].includes(m))) out.push(d);
  }
  return out;
}
const symbolesDe = (cat, sous) => QET.filter((d) => d.qcat === cat && (sous == null || d.sous === sous));
const nomSousCategorie = (cat, sous) => ((QET_CAT_BY.get(cat) || {}).subs || {})[sous] || sous || '';
/* mention d'attribution d'un symbole (affichée dans le panneau et la bibliothèque) */
function attribution(d) {
  if (!d || !d.qet) return '';
  return `Symbole de la collection QElectroTech${d.auteur ? ` (auteur : ${d.auteur})` : ''}, licence CC BY 3.0, converti par Calque.`;
}

export { DESSINS as QET_DESSINS, QET, QET_CATS, QET_CAT_BY, QET_SOURCE, attribution, chargerCategorie, chargerPourSchemas, chargerTout, chercherQet, dessinPret,
  dessinerPrimitives, estQet, nomSousCategorie, plier, symbolesDe };
