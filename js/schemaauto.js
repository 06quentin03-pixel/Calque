/* Calque — module « schemaauto » : SCHÉMA ÉLECTRIQUE AUTOMATIQUE de l'installation (demande du 11 décembre 2026).
   JavaScript pur, sans accès à l'écran : testable avec Node. Le plan n'est jamais modifié.

   Une fois tout raccordé, Calque dessine dans l'onglet « Schémas », pour chaque circuit du tableau, les composants et leurs
   liaisons, pour comprendre comment le circuit fonctionne en lisant le schéma (ce n'est pas l'unifilaire, qui existe déjà) :
   - schéma DÉVELOPPÉ (folios « Schéma développé — … ») : par différentiel, chaque circuit en colonnes ; phase, neutre et terre
     en haut (L, N, PE), le disjoncteur du circuit, puis chaque branche : commande(s) → récepteur(s) → retour au neutre ;
     interrupteur simple, double allumage, va-et-vient (navettes) et permutateurs, télérupteur ou minuterie (boutons-poussoirs
     en parallèle → bobine ; contact → éclairages), prises 2P+T en parallèle, contacteur jour/nuit du chauffe-eau, volets…
   - schéma de CÂBLAGE (folios « Schéma de câblage — … », schemacablage.js) : pièces, boîtes de dérivation et conducteurs.
   Les folios créés portent `auto` (format v22) : « Mettre à jour depuis le plan » les remplace (les autres folios ne sont
   jamais touchés). Ils restent modifiables et marchent avec le mode « Tester ».

   Rien n'est inventé : un appareil dont le raccordement dépend du produit (variateur, détecteur, appareil connecté…) est
   dessiné par un symbole simple avec la mention « raccordement selon la notice » (réponse de l'utilisateur). Les valeurs
   (calibre, section) viennent du tableau du plan. Proposition de Calque à vérifier : pas une validation réglementaire. */
import { CMDS, LIGHTS, LINK_TARGETS, SOCKETS } from './elecdonnees.js';
import { ELEC_BY } from './symboles.js';
import { constructeur, nouveauFolio, prochainRepere } from './schema.js';

const POT_H = 270;
const Y = { L0: 75, N0: 80, Q: 95, L: 115, N: 122, PE: 128, haut: 135, bas: 250 };
const X_MAX = 405;
const VV = new Set(['int_vv', 'vv_double']);
const PERMUT = new Set(['permut']);
const BP = new Set(['bp', 'bp_voy', 'bouton_scen']);
const NOTICE = new Set(['var', 'det_pres', 'det_plaf', 'int_crep', 'int_radio', 'horloge', 'int_tempo', 'int_ip']);
const MULTI = { int_d: 2, vv_double: 2, int_triple: 3 };
const RADIATEURS = new Set(['rad_elec', 'sortie_rad', 'seche_serv_e', 'soufflant_sdb']);
const MOTEURS = new Set(['volet_mot', 'velux_mot', 'volet_bat', 'vmc', 'vmc_df', 'vmc_hygro', 'extracteur', 'aerateur', 'ventilateur']);
const CMD_VOLET = new Set(['cmd_vr', 'cmd_vr_c']);
const CHAUFFE_EAU = new Set(['ce', 'ce_instant', 'cumulus', 'chauffe_eau']);
const nomType = (t) => ((ELEC_BY.get(t) || {}).n || t);
const court = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

/* ---------------- analyse d'un circuit : branches à dessiner ----------------
   branche = { k: 'simple' | 'vv' | 'tl' | 'recepteur' | 'prise' | 'moteur', cmds: [éléments], recs: [éléments], ... } */
function branchesCircuit(plan, c) {
  const membres = (plan.elec || []).filter((e) => e.cid === c.id && e.type !== 'traversee' && e.type !== 'derivation' && e.type !== 'derivation_mur');
  const out = [], notes = [];
  if (c.kind === 'eclairage') {
    const parId = new Map(membres.map((e) => [e.id, e]));
    const adj = new Map(membres.map((e) => [e.id, []]));
    for (const l of plan.links || []) { const a = parId.get(l.a), b = parId.get(l.b); if (a && b) { adj.get(a.id).push(b.id); adj.get(b.id).push(a.id); } }
    const vu = new Set();
    for (const e of membres) {
      if (vu.has(e.id) || !(CMDS.has(e.type) || LINK_TARGETS.has(e.type))) continue;
      const pile = [e.id], g = []; vu.add(e.id);
      while (pile.length) { const id = pile.pop(); g.push(parId.get(id)); for (const w of adj.get(id) || []) if (!vu.has(w)) { vu.add(w); pile.push(w); } }
      const K = g.filter((x) => CMDS.has(x.type)), L = g.filter((x) => LINK_TARGETS.has(x.type));
      if (!L.length) { notes.push(`${K.length} commande${K.length > 1 ? 's' : ''} sans éclairage relié sur le plan : non dessinée${K.length > 1 ? 's' : ''}.`); continue; }
      if (!K.length) { out.push({ k: 'recepteur', cmds: [], recs: L, sansCmd: true }); continue; }
      const bps = K.filter((k) => BP.has(k.type)), vvs = K.filter((k) => VV.has(k.type)), perms = K.filter((k) => PERMUT.has(k.type));
      if (bps.length) { out.push({ k: 'tl', cmds: bps, recs: L, app: c.ctrl === 'minuterie' ? 'minuterie' : 'telerupteur' }); continue; }
      if (vvs.length >= 2) { out.push({ k: 'vv', cmds: [vvs[0], ...perms, vvs[1]], recs: L }); for (const k of K) if (!VV.has(k.type) && !PERMUT.has(k.type)) out.push({ k: 'simple', cmds: [k], recs: L }); continue; }
      for (const k of K) {
        const nb = Math.min(MULTI[k.type] || 1, L.length);
        if (nb <= 1) { out.push({ k: 'simple', cmds: [k], recs: L }); continue; }
        const part = Array.from({ length: nb }, () => []); L.forEach((l, i) => part[i % nb].push(l));
        part.forEach((p, i) => out.push({ k: 'simple', cmds: [k], recs: p, touche: i + 1 }));
      }
    }
    for (const e of membres.filter((x) => !CMDS.has(x.type) && !LINK_TARGETS.has(x.type))) out.push(SOCKETS[e.type] || /^pc_/.test(e.type) ? { k: 'prise', cmds: [], recs: [e], poste: 0 } : { k: 'recepteur', cmds: [], recs: [e] }); // BAES, prise rasoir…
    return { branches: out, notes };
  }
  /* volets roulants : chaque moteur et la commande la plus proche du même niveau */
  const cmdsV = membres.filter((e) => CMD_VOLET.has(e.type)), pris = new Set();
  for (const e of membres) {
    if (CMD_VOLET.has(e.type)) continue;
    if (MOTEURS.has(e.type) && cmdsV.length && /volet|velux/.test(e.type)) {
      const k = cmdsV.filter((x) => x.lv === e.lv).sort((a, b) => (a.x - e.x) ** 2 + (a.y - e.y) ** 2 - ((b.x - e.x) ** 2 + (b.y - e.y) ** 2))[0];
      if (k) pris.add(k.id);
      out.push({ k: 'moteur', cmds: k ? [k] : [], recs: [e] }); continue;
    }
    const n = SOCKETS[e.type] || 0;
    if (n || /^pc_/.test(e.type)) { for (let i = 0; i < Math.max(1, n); i++) out.push({ k: 'prise', cmds: [], recs: [e], poste: n > 1 ? i + 1 : 0 }); continue; }
    if (MOTEURS.has(e.type)) { out.push({ k: 'moteur', cmds: [], recs: [e] }); continue; }
    out.push({ k: 'recepteur', cmds: [], recs: [e], hc: c.ctrl === 'contacteur' }); // chauffage, chauffe-eau, plaque, four…
  }
  if (cmdsV.some((k) => !pris.has(k.id))) notes.push('Commande de volet sans moteur proche : non dessinée.');
  return { branches: out, notes };
}

/* ---------------- dessin ---------------- */
/* Repères : numérotés à la suite de ceux des folios non automatiques du projet */
/* repères à la suite de tous les autres folios (faits à la main et autre schéma automatique) : jamais deux appareils
   de même repère ; genre : folios qui seront remplacés (non comptés) */
function compteurs(sch, genre) {
  const autres = { folios: sch.folios.filter((f) => f.auto !== genre) };
  const n = {}; const R = (pre) => { if (n[pre] == null) n[pre] = prochainRepere(autres, pre); else { const m = n[pre].match(/^([A-Z]+)(\d+)$/); n[pre] = m[1] + (+m[2] + 1); } return n[pre]; };
  return R;
}
/* largeur (mm) d'une branche */
function largeur(b) {
  if (b.k === 'tl') return 25 * b.cmds.length + 15 + 25 * b.recs.length;
  if (b.k === 'recepteur' && b.hc) return 55;
  if (b.k === 'simple' || b.k === 'vv' || b.k === 'recepteur') return Math.max(1, b.recs.length) * 25 + 5;
  return 30;
}
const largeurCircuit = (bs) => 25 + Math.max(1, bs.length ? bs.reduce((s, b) => s + largeur(b), 0) : 30);

/* dessine un circuit à partir de x (disjoncteur en x) ; renvoie rien. ctx = { S, W, TX, R, piece, rep } */
function dessinerCircuit(K, c, bs, x, num) {
  const { S, W, TX, R } = K;
  const des = (e, extra) => court([K.piece(e), extra].filter(Boolean).join(' · ') || nomType(e.type), 40);
  /* départ du différentiel et disjoncteur du circuit */
  W([x, Y.L0], [x, Y.Q - 10]); W([x + 10, Y.N0], [x + 10, Y.Q - 10]);
  S('disj2', x, Y.Q, { rep: R('Q'), des: `${num} · ${c.cal || '?'} A · ${c.sec ? String(c.sec).replace('.', ',') + ' mm²' : 'section ?'}` });
  let xb = x + 25;
  const xFin = x + largeurCircuit(bs) - 5;
  /* barres du circuit : phase, neutre, terre (si une prise 2P+T) */
  W([x, Y.Q + 10], [x, Y.L], [Math.max(xb, xFin - 10), Y.L]);
  W([x + 10, Y.Q + 10], [x + 10, Y.N], [Math.max(xb + 10, xFin), Y.N]);
  const avecPE = bs.some((b) => b.k === 'prise');
  if (avecPE) { W([xb + 5, Y.PE], [xFin + 5, Y.PE]); S('pot', xFin + 5, Y.PE, { num: 'PE' }); }
  TX(court(`${num} ${c.name || ''}`, 60), x - 2, Y.bas + 3, { taille: 2.6, gras: true, align: 'left' });
  /* une branche : élément vertical en (xs, y) de bornes y-10 et y+10 */
  const versN = (xs, yb) => W([xs, yb], [xs, yb + 5], [xs + 10, yb + 5], [xs + 10, Y.N]);
  const recepteur = (e, xs, y, extra) => {
    const t = LIGHTS.has(e.type) || LINK_TARGETS.has(e.type) ? 'lampe' : RADIATEURS.has(e.type) || CHAUFFE_EAU.has(e.type) || /four|plaque|cuisson|chauff|seche/.test(e.type) ? 'chauffage' : 'lampe';
    const s = S(t, xs, y, { rep: R('E'), des: des(e, extra) });
    versN(xs, y + 10);
    return s;
  };
  for (const b of bs) {
    const w = largeur(b);
    if (b.k === 'prise') {
      const e = b.recs[0];
      W([xb, Y.L], [xb, Y.haut + 5]); W([xb + 10, Y.N], [xb + 10, Y.haut + 5]); W([xb + 5, Y.PE], [xb + 5, Y.haut + 5]);
      S('prise_t', xb, Y.haut + 15, { rep: R('X'), des: des(e, b.poste ? `prise ${b.poste}` : nomType(e.type).replace(/^Prise de courant ?/i, '').trim()) });
    } else if (b.k === 'moteur') {
      let y = Y.haut;
      W([xb, Y.L], [xb, y]);
      if (b.cmds.length) { S('inter', xb, y + 10, { rep: R('S'), des: des(b.cmds[0], 'commande — raccordement selon la notice') }); y += 20; W([xb, y], [xb, y + 5]); y += 5; }
      S('moteur1', xb, y + 10, { rep: R('M'), des: des(b.recs[0], b.cmds.length ? 'montée / descente selon la notice' : nomType(b.recs[0].type)) });
      W([xb + 10, y], [xb + 10, Y.N]);
    } else if (b.k === 'recepteur') {
      /* récepteur alimenté directement (ou par le contacteur jour/nuit du chauffe-eau) */
      if (b.hc) {
        /* commande : contact heures creuses du compteur → bobine du contacteur ; puissance : contact du contacteur → récepteur */
        const km = R('KM');
        W([xb, Y.L], [xb, Y.haut]);
        S('inter', xb, Y.haut + 10, { rep: R('S'), des: 'Contact heures creuses du compteur (fermé en heures creuses)' });
        W([xb, Y.haut + 20], [xb, Y.haut + 30]);
        S('bobine_km', xb, Y.haut + 40, { rep: km, des: 'Contacteur jour/nuit' });
        versN(xb, Y.haut + 50);
        const xp = xb + 25;
        W([xp, Y.L], [xp, Y.haut]);
        S('contact_no', xp, Y.haut + 10, { rep: km });
        W([xp, Y.haut + 20], [xp, Y.haut + 30]);
        recepteur(b.recs[0], xp, Y.haut + 40);
      } else {
        b.recs.forEach((e, i) => { const xs = xb + 25 * i; W([xs, Y.L], [xs, Y.haut + 30]); recepteur(e, xs, Y.haut + 40, b.sansCmd ? 'sans commande reliée sur le plan' : ''); });
      }
    } else if (b.k === 'simple') {
      const k = b.cmds[0], notice = NOTICE.has(k.type);
      W([xb, Y.L], [xb, Y.haut]);
      S('inter', xb, Y.haut + 10, { rep: R('S'), des: des(k, notice ? `${nomType(k.type)} — raccordement selon la notice` : b.touche ? `touche ${b.touche}` : nomType(k.type)) });
      const yr = Y.haut + 27; // retour de lampe
      W([xb, Y.haut + 20], [xb, yr]);
      if (b.recs.length > 1) W([xb, yr], [xb + 25 * (b.recs.length - 1), yr]);
      b.recs.forEach((e, i) => { const xs = xb + 25 * i; W([xs, yr], [xs, Y.haut + 50]); recepteur(e, xs, Y.haut + 60); });
    } else if (b.k === 'vv') {
      /* va-et-vient : C en haut (phase), navettes, permutateurs, second va-et-vient, retour vers les éclairages */
      const [A, ...reste] = b.cmds, B = reste.pop();
      let y = Y.haut;
      W([xb, Y.L], [xb, y]);
      S('vv', xb, y + 10, { rot: 180, rep: R('S'), des: des(A, 'va-et-vient') }); y += 20;
      for (const p of reste) { W([xb - 5, y], [xb - 5, y + 5]); W([xb + 5, y], [xb + 5, y + 5]); y += 5; S('permut', xb, y + 10, { rep: R('S'), des: des(p, 'permutateur') }); y += 20; }
      W([xb - 5, y], [xb - 5, y + 5]); W([xb + 5, y], [xb + 5, y + 5]); y += 5;
      S('vv', xb, y + 10, { rep: R('S'), des: des(B, 'va-et-vient') }); y += 20;
      const yr = y + 5;
      W([xb, y], [xb, yr]);
      if (b.recs.length > 1) W([xb, yr], [xb + 25 * (b.recs.length - 1), yr]);
      b.recs.forEach((e, i) => { const xs = xb + 25 * i; W([xs, yr], [xs, yr + 5]); recepteur(e, xs, yr + 15); });
    } else if (b.k === 'tl') {
      /* boutons-poussoirs en parallèle → bobine du télérupteur (ou de la minuterie) ; contact → éclairages */
      const kl = R(b.app === 'minuterie' ? 'KT' : 'KL');
      const n = b.cmds.length, xl = xb + 25 * (n - 1);
      b.cmds.forEach((k, i) => { const xs = xb + 25 * i; W([xs, Y.L], [xs, Y.haut]); S('bp_no', xs, Y.haut + 10, { rep: R('S'), des: des(k, 'bouton-poussoir') }); W([xs, Y.haut + 20], [xs, Y.haut + 25]); });
      if (n > 1) W([xb, Y.haut + 25], [xl, Y.haut + 25]);
      W([xb, Y.haut + 25], [xb, Y.haut + 30]);
      S(b.app === 'minuterie' ? 'minuterie' : 'bobine_tl', xb, Y.haut + 40, { rep: kl, des: b.app === 'minuterie' ? 'Minuterie (au tableau)' : 'Télérupteur (au tableau)' });
      W([xb, Y.haut + 50], [xb, Y.haut + 55], [xl + 15, Y.haut + 55], [xl + 15, Y.N]);
      const xp = xl + 25 + 15;
      W([xp, Y.L], [xp, Y.haut]);
      S('contact_no', xp, Y.haut + 10, { rep: kl });
      const yr = Y.haut + 27;
      W([xp, Y.haut + 20], [xp, yr]);
      if (b.recs.length > 1) W([xp, yr], [xp + 25 * (b.recs.length - 1), yr]);
      b.recs.forEach((e, i) => { const xs = xp + 25 * i; W([xs, yr], [xs, Y.haut + 50]); recepteur(e, xs, Y.haut + 60); });
    }
    xb += w;
  }
}

/* Schéma développé de toute l'installation : un ou plusieurs folios par différentiel.
   libelles : { reperes: Map cid → « C1 »…, piece(e) → nom de la pièce }.
   Renvoie { folios: [nouveaux folios], notes: [textes], circuits: n } ; sch n'est pas modifié. */
function schemaDeveloppe(sch, plan, libelles = {}) {
  const nums = libelles.reperes || new Map((plan.circuits || []).map((c, i) => [c.id, 'C' + (i + 1)]));
  const piece = libelles.piece || (() => '');
  const R = compteurs(sch, 'developpe');
  const rn = new Map((plan.rcds || []).map((r, i) => [r.id, 'ID' + (i + 1)]));
  /* libelles.seulement : ids des circuits à dessiner (plan d'exemple) ; sinon tous */
  const circuits = (plan.circuits || []).filter((c) => !libelles.seulement || libelles.seulement.has(c.id));
  const groupes = (plan.rcds || []).map((r) => ({ r, cs: circuits.filter((c) => c.rcd === r.id) })).filter((g) => g.cs.length);
  const sans = circuits.filter((c) => !(plan.rcds || []).some((r) => r.id === c.rcd));
  if (sans.length) groupes.push({ r: null, cs: sans });
  const folios = [], notes = [];
  let n = 0;
  for (const g of groupes) {
    const ana = g.cs.map((c) => ({ c, ...branchesCircuit(plan, c) })).filter((a) => a.branches.length);
    for (const a of ana) for (const t of a.notes) notes.push(`${nums.get(a.c.id) || ''} : ${t}`);
    let i = 0, page = 0;
    while (i < ana.length) {
      page++;
      const titre = g.r ? `Schéma développé — ${rn.get(g.r.id)} (30 mA type ${g.r.type || '?'}, ${g.r.cal || '?'} A)${page > 1 ? ' (suite)' : ''}` : `Schéma développé — circuits sans différentiel${page > 1 ? ' (suite)' : ''}`;
      const f = nouveauFolio(titre, 'developpe'); f.auto = 'developpe';
      const { S, W, TX } = constructeur(f);
      const K = { S, W, TX, R, piece };
      const x0 = 25;
      S('pot', x0, 38, { rot: POT_H, num: 'L' }); S('pot', x0 + 10, 38, { rot: POT_H, num: 'N' });
      let yb = 38;
      if (g.r) { W([x0, 38], [x0, 50]); W([x0 + 10, 38], [x0 + 10, 50]); S('id2', x0, 60, { rep: R('Q'), des: `${rn.get(g.r.id)} · 30 mA type ${g.r.type || '?'} · ${g.r.cal || '?'} A${page > 1 ? ' (suite)' : ''}` }); yb = 70; }
      TX('Schéma développé de chaque circuit, construit depuis le plan (proposition de Calque, à vérifier) — « Tester » pour l’essayer', x0 + 30, 24, { taille: 2.6, align: 'left' });
      let x = x0;
      const placés = [];
      while (i < ana.length) {
        const w = largeurCircuit(ana[i].branches);
        if (placés.length && x + w > X_MAX) break;
        placés.push({ a: ana[i], x }); x += w + 25; i++;
      }
      const xl = placés[placés.length - 1].x;
      W([x0, yb], [x0, Y.L0], [xl, Y.L0]); W([x0 + 10, yb], [x0 + 10, Y.N0], [xl + 10, Y.N0]);
      for (const p of placés) { dessinerCircuit(K, p.a.c, p.a.branches, p.x, nums.get(p.a.c.id) || ''); n++; }
      folios.push(f);
    }
  }
  return { folios, notes, circuits: n };
}

/* Remplace les folios automatiques (`auto`) du schéma par les nouveaux, à la place du premier d'entre eux ; renvoie le
   nombre de folios retirés. Les folios faits à la main ne sont jamais touchés. */
function remplacerAuto(sch, nouveaux, genre) {
  const i0 = sch.folios.findIndex((f) => f.auto === genre);
  const avant = sch.folios.length;
  sch.folios = sch.folios.filter((f) => f.auto !== genre);
  const retires = avant - sch.folios.length;
  sch.folios.splice(i0 >= 0 ? Math.min(i0, sch.folios.length) : sch.folios.length, 0, ...nouveaux);
  return retires;
}

export { branchesCircuit, compteurs, remplacerAuto, schemaDeveloppe };
