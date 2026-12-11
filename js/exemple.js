/* Calque — module « exemple » : plan d'exemple (Menu › Ouvrir le plan d'exemple, et premier démarrage).
   RÈGLE DU PROJET : chaque nouvelle fonctionnalité est ajoutée à ce plan, pour que l'utilisateur puisse l'essayer
   tout de suite sur son iPad (voir CLAUDE.md).

   Contenu : une maison (rez-de-chaussée et combles) et un atelier industriel de 40 × 20 m avec sa bande de locaux
   (local technique, vestiaires, sanitaires, bureau) et une mezzanine de bureaux à l'étage.
   Toutes les valeurs saisies ici sont des VALEURS D'EXEMPLE, marquées « saisie » avec leur origine :
   aucune n'est une donnée de fabricant ni une valeur réglementaire. Module JavaScript natif (aucune compilation). */
import { P, blankPlan, inPoly, projSeg, setP, touch, uid, vdot, vsub } from './noyau.js';
import { geo, syncRooms } from './geometrie.js';
import { addWall, clampOpening } from './mutations.js';
import { ELEC_BY, FURN_BY } from './symboles.js';
import { generateFromPlan, circNumbers, roomAt } from './electricite.js';
import { branchesCircuit, schemaDeveloppe } from './schemaauto.js';
import { schemaCablage } from './schemacablage.js';
import { makeElecFromDef, makeItemFromDef, newOpening } from './interaction.js';
import { copyWalls, wallSideName } from './interface.js';
import { appliquerAuMur, appliquerAuNiveau, placerDansCouche, placerPassages } from './compositions.js';
import { articlesFor } from './technique.js';
import { REGLES_VERSION } from './regles.js';
import { changerStatut, chantierDe, noter, nouvelleReserve } from './chantier.js';
import { dupliquer, initialiser } from './variantes.js';
import { appliquerModele, depuisTableau, schemasDe } from './schema.js';
import { colonneTableau } from './cheminement.js';
import { raccorderCircuit } from './itineraire.js';
import { raccorderEnBoites } from './boites.js';
import { raccorderChantier } from './raccchantier.js';
import { cheminCircuit, planEnVersion } from './cheminement.js';
import { cablesRJ45, prisesSansCable } from './vdi.js';
import { agcpLabel } from './elecdonnees.js';
import { integrer, nouvelIntegre } from './integration.js';
import { equiperPiece } from './equipement.js';
import { puissanceConseillee, tExt } from './thermique.js';
import { inclPourA, pansToit } from './toits.js';
import { ajouterGroupes, cablesBus, proposerGroupes } from './knx.js';
import { COMPO_BY } from './compositions.js';

const NOM_EXEMPLE = 'Exemple : maison et atelier';
const EX = 'Valeur d’exemple de Calque (fictive) : à remplacer par la fiche du fabricant';
const EXS = 'Valeur d’exemple de Calque : à adapter à votre projet';
const d = (v, src) => ({ v, st: 'saisie', src: src || EXS });

/* ---------------- maison (plan d'exemple d'origine) ---------------- */
function maison() {
  P.levels = [{ id: 'L0', name: 'Rez-de-chaussée', elev: 0, h: 250, slab: 20 }, { id: 'L1', name: 'Étage', elev: 270, h: 240, slab: 20 }];
  touch();
  const M = { th: 20, kind: 'mur' }, CL = { th: 7, kind: 'cloison' };
  const W = (x1, y1, x2, y2, pr) => addWall('L0', { x: x1, y: y1 }, { x: x2, y: y2 }, pr);
  W(0, 0, 1000, 0, M); W(1000, 0, 1000, 800, M); W(1000, 800, 0, 800, M); W(0, 800, 0, 0, M);
  W(560, 0, 560, 800, CL); W(0, 450, 560, 450, CL); W(330, 450, 330, 800, CL);
  W(560, 380, 1000, 380, CL); W(700, 380, 700, 800, CL); W(700, 620, 1000, 620, CL); W(830, 620, 830, 800, CL);
  touch();
  const op = (x, y, kind, props, toward) => {
    const g = geo('L0'); let best = null;
    for (const wg of g.walls.values()) { const pr = projSeg({ x, y }, wg.A, wg.B); if (pr.t > 0 && pr.t < 1 && pr.d < 12 && (!best || pr.d < best.d)) best = { wg, d: pr.d, t: pr.t * wg.L }; }
    if (!best) return;
    const side = toward ? Math.sign(vdot(vsub(toward, best.wg.A), best.wg.n)) || 1 : 1;
    const o = newOpening(kind, best.wg, best.t, side);
    Object.assign(o, props);
    if (toward && kind === 'door') o.side = side;
    clampOpening(o);
  };
  op(445, 800, 'door', { type: 'entree', w: 90, h: 215 }, { x: 445, y: 700 });
  op(445, 450, 'door', { w: 83 }, { x: 445, y: 550 });
  op(230, 450, 'door', { type: 'coulissante', w: 93, leaves: 1, hinge: 1 }, { x: 230, y: 520 });
  op(560, 620, 'door', { w: 83 }, { x: 630, y: 620 });
  op(630, 380, 'door', { w: 83, hinge: 1 }, { x: 630, y: 300 });
  op(700, 500, 'door', { w: 83 }, { x: 800, y: 500 });
  op(700, 710, 'door', { w: 73 }, { x: 760, y: 710 });
  op(915, 620, 'door', { w: 73, hinge: 1 }, { x: 915, y: 700 });
  op(280, 0, 'window', { type: 'baie', w: 240, h: 215, sill: 0, leaves: 2 });
  op(0, 625, 'window', { w: 100, h: 115, sill: 105, leaves: 2 });
  op(165, 800, 'window', { w: 80, h: 115, sill: 105, leaves: 1 });
  op(780, 0, 'window', { w: 140, leaves: 2 });
  op(1000, 190, 'window', { w: 80, leaves: 1 });
  op(1000, 500, 'window', { type: 'oscillo', w: 60, h: 75, sill: 145, leaves: 1 });
  const it = (k, x, y, rot, extra) => { const d = FURN_BY.get(k); const o = makeItemFromDef(d, 'L0'); Object.assign(o, { x, y, rot }, extra || {}); P.items.push(o); };
  it('tv', 32.5, 220, 270); it('canape3', 290, 210, 90); it('tbasse', 150, 210, 90); it('tab4', 395, 380, 0); it('plante', 60, 60, 0);
  /* escalier quart tournant (en L) : la trémie de l'étage ne découpe que ses deux volées (demande du 13 novembre 2026) */
  it('escQ', 455, 220, 0, { n: 16, w: 200, d: 360, e: 90 });
  it('frigo', 42.5, 483.5, 270); it('ev1', 40, 553.5, 270); it('lv', 40, 623.5, 270);
  /* cuisine en L : meuble bas d'angle en L dans le coin (demande du 15 novembre 2026), meuble haut d'angle au-dessus ;
     la colonne passe au bout du mur du bas pour libérer le coin */
  it('mba90', 55, 745, 180, { flip: true }); it('mha60', 40, 760, 180, { flip: true });
  it('pl60', 130, 760, 180); it('mb60', 190, 760, 180); it('col', 250, 760, 180); it('hotte', 130, 765, 180);
  it('placard', 364.5, 520, 270, { w: 120 });
  it('lit160', 663.5, 190, 270); it('chevet', 583.5, 87.5, 270); it('chevet', 583.5, 292.5, 270); it('armoire', 960, 290, 90);
  it('bain', 905, 579, 180); it('vasque2', 790, 408.5, 0); it('dou90', 945, 428.5, 0); it('sserv', 708.5, 580, 270);
  it('wc', 765, 756, 180); it('lm', 814, 680, 90);
  it('ll', 870, 760, 180); it('sl', 930, 760, 180); it('ce', 962.5, 680, 90);
  const el = (t, x, y, rot, extra) => { const d = ELEC_BY.get(t); const o = makeElecFromDef(d, 'L0'); Object.assign(o, { x, y, rot }, extra || {}); P.elec.push(o); return o; };
  el('pl', 200, 290, 0, { circuit: 'C1 éclairage séjour' }); el('int_vv', 500, 446.5, 180, { circuit: 'C1' }); el('int_vv', 300, 446.5, 180, { circuit: 'C1' });
  el('pc2', 10, 130, 270, { circuit: 'C5 prises séjour' }); el('tv', 10, 262, 270); el('pc2', 10, 320, 270); el('rj45', 10, 378, 270); el('pc', 60, 10, 0, { circuit: 'C5' }); el('pc', 440, 10, 0, { circuit: 'C5' }); el('pc', 150, 446.5, 180, { circuit: 'C5' });
  el('det_ir', 10, 425, 270, { h: 220 });
  el('pl', 170, 620, 0, { circuit: 'C2 éclairage cuisine' }); el('int_s', 300, 453.5, 0, { circuit: 'C2' }); el('vmc', 280, 500, 0);
  el('pc32', 90, 790, 180, { circuit: 'C10 plaque' }); el('pc_pt', 160, 790, 180, { circuit: 'C6 prises cuisine' }); el('pc_pt', 230, 790, 180, { circuit: 'C6' });
  el('pc20', 10, 683.5, 270, { circuit: 'C11 lave-vaisselle' }); el('pc', 10, 483.5, 270, { circuit: 'C6' });
  el('pl', 445, 640, 0, { circuit: 'C3 éclairage entrée' }); el('int_s', 505, 790, 180, { circuit: 'C3' }); el('tableau', 333.5, 700, 270); el('com', 333.5, 640, 270);
  el('clavier', 556.5, 760, 90); el('hublot', 400, 810, 0, { circuit: 'C3' });
  el('pl', 630, 560, 0, { circuit: 'C3' }); el('daaf', 630, 450, 0); el('int_vv', 563.5, 680, 270, { circuit: 'C3' });
  el('pl', 800, 200, 0, { circuit: 'C4 éclairage nuit' }); el('int_s', 690, 376.5, 180, { circuit: 'C4' });
  el('pc', 563.5, 55, 270, { circuit: 'C7 prises chambre' }); el('pc', 563.5, 325, 270, { circuit: 'C7' }); el('pc', 990, 120, 90, { circuit: 'C7' }); el('rad_elec', 780, 10, 0, { circuit: 'C12 chauffage' });
  el('applique', 790, 383.5, 0, { circuit: 'C4' }); el('pc_ip', 745, 383.5, 0, { circuit: 'C8 salle de bain' }); el('pl', 915, 505, 0, { circuit: 'C4' }); el('vmc', 750, 425, 0);
  el('pl', 765, 702, 0, { circuit: 'C4' }); el('vmc', 805, 645, 0);
  el('pc20', 870, 790, 180, { circuit: 'C13 lave-linge' }); el('pc20', 930, 790, 180, { circuit: 'C14 sèche-linge' }); el('sortie', 990, 630, 90, { circuit: 'C9 chauffe-eau' }); el('pl', 935, 735, 0, { circuit: 'C4' });
  el('pc_pt', 40, 790, 180); el('pc_pt', 10, 722, 270); el('pc', 300, 790, 180);
  el('rj45', 990, 160, 90); el('pc', 556.5, 500, 90); el('pc', 696.5, 420, 90); el('centrale', 333.5, 760, 270);
  const S_ = {}; for (const [k, t, x, y, r] of [['sdb', 'int_d', 703.5, 437, 270], ['wc', 'int_s', 696.5, 660, 90], ['bua', 'int_s', 865, 623.5, 0]]) S_[k] = el(t, x, y, r);
  const vmcG = el('vmc_groupe', 635, 650, 0), vmcR = el('sortie_toit', 635, 600, 0);
  el('entree_air', 230, 10, 0); el('entree_air', 330, 10, 0); el('entree_air', 780, 10, 0);
  const el1 = (t, x, y, rot) => { const o = el(t, x, y, rot); o.lv = 'L1'; return o; };
  const plE = el1('pl', 500, 330, 0), plE2 = el1('pl', 780, 560, 0), swE = el1('int_vv', 10, 470, 270);
  el1('pc', 10, 160, 270); el1('pc', 990, 300, 90); el1('pc', 600, 790, 180); el1('daaf', 640, 430, 0);
  for (const e of P.elec) delete e.circuit;
  touch();
  P.links.push({ id: uid('k'), lv: 'L1', a: swE.id, b: plE.id }, { id: uid('k'), lv: 'L1', a: swE.id, b: plE2.id });
  const at = (t, x, y) => P.elec.find((e) => e.type === t && Math.abs(e.x - x) < 0.6 && Math.abs(e.y - y) < 0.6);
  const lk = (a, b) => { if (a && b) P.links.push({ id: uid('k'), lv: 'L0', a: a.id, b: b.id }); };
  lk(at('int_vv', 500, 446.5), at('pl', 200, 290)); lk(at('int_vv', 300, 446.5), at('pl', 200, 290));
  lk(at('int_s', 300, 453.5), at('pl', 170, 620));
  lk(at('int_s', 505, 790), at('pl', 445, 640)); lk(at('int_s', 505, 790), at('hublot', 400, 810));
  lk(at('int_vv', 563.5, 680), at('pl', 630, 560));
  lk(at('int_s', 690, 376.5), at('pl', 800, 200));
  lk(S_.sdb, at('applique', 790, 383.5)); lk(S_.sdb, at('pl', 915, 505));
  lk(S_.wc, at('pl', 765, 702)); lk(S_.bua, at('pl', 935, 735));
  const vk = (a, b2, mid, dia) => { if (a && b2) P.ducts.push({ id: uid('k'), lv: 'L0', sys: 'vmc', mat: 'souple', a: a.id, b: b2.id, dia, pts: [{ x: a.x, y: a.y }, ...mid, { x: b2.x, y: b2.y }] }); };
  vk(vmcG, at('vmc', 280, 500), [{ x: 600, y: 650 }, { x: 600, y: 500 }], 125);
  vk(vmcG, at('vmc', 750, 425), [{ x: 665, y: 650 }, { x: 665, y: 425 }], 80);
  vk(vmcG, at('vmc', 805, 645), [{ x: 635, y: 700 }, { x: 805, y: 700 }], 80);
  vk(vmcG, vmcR, [], 160);
  copyWalls('L0', 'L1');
  /* balcon de l'étage seulement (demande du 13 novembre 2026) : trois garde-corps de 100 cm sur L1, rien au rez-de-chaussée */
  const GC = { th: 10, kind: 'mur' };
  for (const [a, b] of [[{ x: 330, y: 800 }, { x: 330, y: 960 }], [{ x: 330, y: 960 }, { x: 0, y: 960 }], [{ x: 0, y: 960 }, { x: 0, y: 800 }]]) for (const w of addWall('L1', a, b, GC)) w.h = 100;
  /* vide sur l'entrée (double hauteur), fermé par des garde-corps sur l'étage : son sol est supprimé (voir plus bas) */
  const V_ = [{ x: 360, y: 500 }, { x: 540, y: 500 }, { x: 540, y: 760 }, { x: 360, y: 760 }];
  for (let i = 0; i < 4; i++) for (const w of addWall('L1', V_[i], V_[(i + 1) % 4], { th: 7, kind: 'cloison' })) w.h = 100;
  exterieurAppareils();
  syncRooms();
  const name = (x, y, n, lv) => { const g = geo(lv || 'L0'); const r = g.rooms.find((q) => inPoly({ x, y }, q.loop)); if (r && r.label) { r.label.name = n; r.label.x = x; r.label.y = y; } };
  name(150, 395, 'Séjour'); name(175, 560, 'Cuisine'); name(445, 600, 'Entrée'); name(630, 520, 'Dégagement');
  name(860, 150, 'Chambre'); name(790, 505, 'Salle de bain'); name(765, 650, 'WC'); name(880, 690, 'Buanderie');
  name(760, 250, 'Combles aménageables', 'L1');
  name(165, 885, 'Balcon', 'L1'); const bal = P.rooms.find((r) => r.name === 'Balcon' && r.lv === 'L1'); if (bal) bal.ext = 'balcon';
  /* vide sur l'entrée (double hauteur) : sol de la pièce de l'étage supprimé */
  { const r = geo('L1').rooms.filter((q) => inPoly({ x: 450, y: 630 }, q.loop)).sort((p, q) => p.area - q.area)[0]; if (r && r.label) Object.assign(r.label, { name: 'Vide sur entrée', x: 450, y: 630, sol: 'vide' }); }
  const lab = P.rooms.find((r) => r.name === 'Séjour'); if (lab) lab.tint = 1;
  const lab2 = P.rooms.find((r) => r.name === 'Salle de bain'); if (lab2) lab2.tint = 3;
  touch();
}


/* ---------------- atelier industriel (phase 6 : vitrine de toutes les fonctions) ---------------- */
const X0 = 1200, X1 = 2000, X2 = 5200, Y1 = 2000; // bande de locaux x 1200-2000 ; atelier x 2000-5200 ; profondeur 20 m

function porte(lv, x, y, kind, props, toward) {
  const g = geo(lv); let best = null;
  for (const wg of g.walls.values()) { const pr = projSeg({ x, y }, wg.A, wg.B); if (pr.t > 0 && pr.t < 1 && pr.d < 16 && (!best || pr.d < best.d)) best = { wg, d: pr.d, t: pr.t * wg.L }; }
  if (!best) return null;
  const side = toward ? Math.sign(vdot(vsub(toward, best.wg.A), best.wg.n)) || 1 : 1;
  const o = newOpening(kind, best.wg, best.t, side);
  Object.assign(o, props);
  if (toward && kind === 'door') o.side = side;
  clampOpening(o);
  return o;
}
function sym(lv, t, x, y, rot, extra) { const o = makeElecFromDef(ELEC_BY.get(t), lv); Object.assign(o, { x, y, rot }, extra || {}); delete o.circuit; P.elec.push(o); return o; }
function meuble(lv, k, x, y, rot, extra) { const o = makeItemFromDef(FURN_BY.get(k), lv); Object.assign(o, { x, y, rot }, extra || {}); P.items.push(o); return o; }
/* composant personnalisé (phase 2) : copie dans le plan + objets posés qui le désignent */
function composant(c) { P.comps.push(c); return c; }
function poserComp(lv, c, x, y, rot) { return meuble(lv, c.base, x, y, rot, { comp: c.id, name: c.n, w: c.w, d: c.d, label: c.n }); }
/* gaine électrique (phase 4) ; une extrémité posée sur une autre gaine s'y raccorde */
function gaine(lv, pts, o) { const g = Object.assign({ id: uid('k'), lv, sys: 'elec', mat: 'icta', dia: 20, kind: 'icta', pose: 'plafond', pts: pts.map((p) => ({ x: p.x, y: p.y })) }, o || {}); P.ducts.push(g); return g; }
/* descente vers un symbole depuis un point d'une gaine. Deux descentes ne partent jamais du même point :
   une extrémité libre posée sur l'extrémité d'une autre descente s'y raccorderait au lieu de la gaine principale.
   `axe` : sens de la gaine principale ('x' ou 'y'), pour décaler le départ le long de celle-ci. */
const DEPARTS = new Set();
function vers(lv, depuis, e, o, axe) {
  const p = { x: depuis.x, y: depuis.y };
  const ax = axe || (Math.abs(e.x - p.x) > Math.abs(e.y - p.y) ? 'y' : 'x');
  while (DEPARTS.has(`${lv}:${p.x}:${p.y}`)) p[ax] += 8;
  DEPARTS.add(`${lv}:${p.x}:${p.y}`);
  return gaine(lv, [p, { x: e.x, y: e.y }], Object.assign({ b: e.id }, o || {}));
}

function atelier(tableau) {
  const M = { th: 30, kind: 'mur' }, CL = { th: 15, kind: 'cloison' };
  const W = (lv, x1, y1, x2, y2, pr) => addWall(lv, { x: x1, y: y1 }, { x: x2, y: y2 }, pr);
  /* murs du rez-de-chaussée */
  W('L0', X0, 0, X2, 0, M); W('L0', X2, 0, X2, Y1, M); W('L0', X2, Y1, X0, Y1, M); W('L0', X0, Y1, X0, 0, M);
  W('L0', X1, 0, X1, Y1, { th: 20, kind: 'mur' });
  W('L0', X0, 500, X1, 500, CL); W('L0', X0, 1000, X1, 1000, CL); W('L0', X0, 1400, X1, 1400, CL);
  /* mezzanine de bureaux au-dessus de la bande de locaux */
  W('L1', X0, 0, X1, 0, M); W('L1', X1, 0, X1, Y1, { th: 20, kind: 'mur' }); W('L1', X1, Y1, X0, Y1, M); W('L1', X0, Y1, X0, 0, M);
  W('L1', X0, 1300, X1, 1300, CL);
  touch();
  porte('L0', X1, 250, 'door', { w: 93 }, { x: 1600, y: 250 });
  porte('L0', X1, 750, 'door', { w: 93 }, { x: 1600, y: 750 });
  porte('L0', 1600, 1000, 'door', { w: 83 }, { x: 1600, y: 1200 });
  porte('L0', X1, 1700, 'door', { w: 93 }, { x: 1600, y: 1700 });
  porte('L0', 1650, Y1, 'door', { type: 'entree', w: 100, h: 215 }, { x: 1650, y: 1800 });
  porte('L0', 3600, Y1, 'gap', { w: 500 });                          // porte sectionnelle
  porte('L0', 4900, Y1, 'door', { w: 100 }, { x: 4900, y: 1800 });  // issue de secours
  for (const x of [2500, 3100, 3700, 4300, 4900]) porte('L0', x, 0, 'window', { w: 200, h: 120, sill: 200, leaves: 2 });
  porte('L0', X0, 1700, 'window', { w: 120, h: 115, sill: 105, leaves: 2 });
  porte('L0', X0, 750, 'window', { type: 'oscillo', w: 60, h: 60, sill: 170, leaves: 1 });
  porte('L1', 1600, 1300, 'door', { w: 83 }, { x: 1600, y: 1500 });
  porte('L1', X0, 650, 'window', { w: 160, h: 120, sill: 100, leaves: 2 });
  porte('L1', X0, 1650, 'window', { w: 120, h: 120, sill: 100, leaves: 2 });

  /* composants personnalisés (machines et rangements fictifs) */
  const tour = composant({ id: 'ex-tour', kind: 'furn', n: 'Tour à commande numérique', base: 'bloc', rang: 'batiment', w: 320, d: 180, desc: 'Machine-outil 400 V (exemple)', at: 0,
    tech: { desig: 'Machine-outil triphasée 400 V (exemple fictif)', ref: '', fab: '', fiab: 'saisie', source: '' } });
  const fraise = composant({ id: 'ex-fraise', kind: 'furn', n: 'Fraiseuse', base: 'bloc', rang: 'batiment', w: 260, d: 200, desc: 'Machine-outil 400 V (exemple)', at: 0 });
  const rack = composant({ id: 'ex-rack', kind: 'furn', n: 'Rayonnage de stockage', base: 'bloc', rang: 'batiment', w: 600, d: 110, desc: 'Rayonnage lourd (exemple)', at: 0 });
  const etabli = composant({ id: 'ex-etabli', kind: 'furn', n: 'Établi', base: 'bloc', rang: 'batiment', w: 200, d: 80, desc: 'Établi d’atelier (exemple)', at: 0 });
  poserComp('L0', tour, 2600, 300, 0); poserComp('L0', tour, 3400, 300, 0); poserComp('L0', fraise, 4200, 310, 0); poserComp('L0', fraise, 5000, 650, 90);
  poserComp('L0', rack, 4800, 1760, 0); poserComp('L0', rack, 4800, 1880, 0);
  poserComp('L0', etabli, 2500, 1900, 180); poserComp('L0', etabli, 2800, 1900, 180);
  for (const x of [2800, 3600, 4400]) for (const y of [700, 1300]) meuble('L0', 'poteau', x, y, 0);
  meuble('L0', 'voiture', 3600, 1350, 0, { name: 'Véhicule en atelier' });
  meuble('L0', 'escD', 2080, 1450, 0, { n: 16 });
  meuble('L0', 'placard', 1600, 520 + 30, 0, { w: 300 }); meuble('L0', 'chaise', 1600, 900, 0);
  meuble('L0', 'wc', 1260, 1180, 270); meuble('L0', 'lavabo', 1480, 1385, 180); meuble('L0', 'dou90', 1940, 1060, 0);
  meuble('L0', 'bureau', 1450, 1800, 0); meuble('L0', 'chbur', 1450, 1730, 180); meuble('L0', 'biblio', 1960, 1600, 90);
  meuble('L1', 'bureau', 1300, 250, 270); meuble('L1', 'bureau', 1300, 450, 270); meuble('L1', 'bureau', 1650, 300, 0); meuble('L1', 'bureau', 1650, 600, 0);
  for (const [x, y] of [[1300, 250], [1300, 450]]) meuble('L1', 'chbur', x + 60, y, 90);
  meuble('L1', 'tab6', 1600, 1650, 90); meuble('L1', 'plante', 1950, 50, 0);

  /* zone interdite aux cheminements (phase 4) : stockage en hauteur */
  P.zones.push({ id: uid('z'), lv: 'L0', name: 'Rayonnages (pas de cheminement)', pts: [{ x: 4450, y: 1680 }, { x: 5150, y: 1680 }, { x: 5150, y: 1950 }, { x: 4450, y: 1950 }] });

  /* ---- électricité ---- */
  const E = (t, x, y, rot, extra) => sym('L0', t, x, y, rot, extra);
  // local technique : tableau divisionnaire de l'atelier, alimenté depuis le tableau de la maison
  const td = E('tab_div', X0 + 15, 250, 270, { h: 130 });
  const feed = gaine('L0', [tableau, { x: tableau.x, y: 880 }, { x: 1100, y: 880 }, { x: 1100, y: 250 }, td], { a: tableau.id, b: td.id, kind: 'icta', dia: 63, pose: 'sol' });
  // dorsale en chemin de câbles au plafond, puis trois lignes au-dessus de l'atelier
  gaine('L0', [td, { x: 2200, y: 250 }, { x: 2200, y: 1750 }], { a: td.id, kind: 'cdc', lw: 300, lh: 60, pose: 'plafond' });
  for (const y of [400, 1000, 1600]) gaine('L0', [{ x: 2200, y }, { x: 5100, y }], { kind: 'cdc', lw: 200, lh: 60, pose: 'plafond' });
  // goulotte de prises à 1,10 m tout autour de l'atelier
  const GT = [{ x: 2200, y: 250 }, { x: 2200, y: 45 }, { x: 5160, y: 45 }, { x: 5160, y: 1955 }, { x: 2200, y: 1955 }, { x: 2200, y: 1750 }];
  gaine('L0', GT, { kind: 'goulotte', lw: 110, lh: 60, pose: 'hauteur', z: 110 });
  // éclairage de l'atelier : 15 réglettes (flux et puissance d'exemple), sur les lignes de chemin de câbles
  const lum = { flux: d(6000, EX), p: d(45, EX) };
  const regl = [];
  for (const y of [400, 1000, 1600]) for (const x of [2600, 3200, 3800, 4400, 5000]) { const e = E('reglette', x, y + 40, 0, { lum: JSON.parse(JSON.stringify(lum)) }); regl.push(e); vers('L0', { x, y }, e, { pose: 'plafond' }); }
  const cmdA = E('bp', X1 + 10, 1150, 270); vers('L0', { x: 2200, y: 1150 }, cmdA, { pose: 'hauteur', z: 110 });
  for (const e of regl) P.links.push({ id: uid('k'), lv: 'L0', a: cmdA.id, b: e.id });
  // prises : triphasées pour les machines, 16 A sur la goulotte
  const surGoulotte = (t, x, y, rot, extra) => { const e = E(t, x, y, rot, extra); const p = rot === 0 ? { x, y: 45 } : rot === 180 ? { x, y: 1955 } : { x: 5160, y }; vers('L0', p, e, { pose: 'hauteur', z: 110 }); return e; };
  for (const x of [2600, 3400, 4200]) surGoulotte('pc_tri', x, 15, 0, { h: 110 });
  for (const x of [2400, 3000, 3800, 4600]) surGoulotte('pc', x, 15, 0, { h: 110 });
  surGoulotte('pc_tri', X2 - 15, 650, 90, { h: 110 }); surGoulotte('pc', X2 - 15, 1100, 90, { h: 110 }); surGoulotte('arret_urg', X2 - 15, 900, 90);
  surGoulotte('pc', 2600, Y1 - 15, 180, { h: 110 }); surGoulotte('pc', 3000, Y1 - 15, 180, { h: 110 }); surGoulotte('pc3', 4200, Y1 - 15, 180, { h: 110 });
  surGoulotte('baes', 2400, 15, 0); surGoulotte('baes', 4900, Y1 - 15, 180); surGoulotte('baes', X2 - 15, 300, 90); surGoulotte('camera', X2 - 15, 1850, 90);
  surGoulotte('declencheur', 4700, Y1 - 15, 180); surGoulotte('arret_urg', 3300, 15, 0);
  const portail = E('garage_mot', 3600, 1920, 0); vers('L0', { x: 3600, y: 1955 }, portail, { pose: 'hauteur', z: 110 });
  const wifi = E('wifi', 3700, 1030, 0); vers('L0', { x: 3700, y: 1000 }, wifi);
  // extérieur : bornes de recharge et projecteurs (traversées du mur à percer)
  for (const x of [2700, 3150]) { const b = E('borne_ve', x, Y1 + 15, 0); vers('L0', { x, y: 1955 }, b, { pose: 'hauteur', z: 110 }); }
  for (const x of [4300, 5050]) { const p = E('proj_det', x, Y1 + 15, 0); vers('L0', { x, y: 1955 }, p, { pose: 'hauteur', z: 110 }); }
  // bande de locaux : une gaine au plafond depuis le tableau divisionnaire
  gaine('L0', [td, { x: 1500, y: 250 }, { x: 1500, y: 1975 }], { a: td.id, kind: 'irl', dia: 32, pose: 'plafond' });
  const loc = (t, x, y, rot, extra) => { const e = E(t, x, y, rot, extra); vers('L0', { x: 1500, y: Math.min(1950, Math.max(260, y)) }, e); return e; };
  loc('baie', X0 + 15, 420, 270); loc('onduleur', X1 - 10, 300, 90); loc('pl', 1650, 380, 0); loc('int_s', X1 - 10, 350, 90); loc('baes', X1 - 10, 450, 90); loc('det_chaleur', 1400, 280, 0);
  loc('pl', 1650, 750, 0); loc('int_s', X1 - 10, 640, 90); loc('pc', X0 + 15, 600, 270, { h: 30 }); loc('rad_elec', X0 + 15, 880, 270); loc('baes', X1 - 10, 900, 90);
  loc('pl', 1650, 1200, 0); loc('int_s', 1700, 1015, 0); loc('ce_elec', 1900, 1300, 0); loc('extracteur', X0 + 15, 1300, 270); loc('pc_ip', 1300, 1385, 180);
  const b1 = loc('dalle_led', 1350, 1650, 0, { lum: { flux: d(3600, EX), p: d(32, EX) } }), b2 = loc('dalle_led', 1750, 1650, 0, { lum: { flux: d(3600, EX), p: d(32, EX) } });
  const ib = loc('int_s', 1750, Y1 - 15, 180); P.links.push({ id: uid('k'), lv: 'L0', a: ib.id, b: b1.id }, { id: uid('k'), lv: 'L0', a: ib.id, b: b2.id });
  loc('pc', X0 + 15, 1500, 270, { h: 30 }); loc('pc', X0 + 15, 1900, 270, { h: 30 }); loc('pc', 1450, Y1 - 15, 180, { h: 30 }); loc('rj45', X0 + 15, 1550, 270); loc('rj45', X0 + 15, 1850, 270);
  loc('clim', X1 - 10, 1550, 90); loc('badge', 1550, Y1 + 15, 0); loc('daaf', 1650, 1600, 0);
  // passage vers la mezzanine (phase 4 : symboles jumeaux d'un étage à l'autre)
  const t0 = E('traversee', 1700, 420, 0), t1 = sym('L1', 'traversee', 1700, 420, 0);
  t0.to = t1.id; t1.to = t0.id;
  vers('L0', { x: 1500, y: 420 }, t0);
  /* mezzanine (étage) */
  const E1 = (t, x, y, rot, extra) => sym('L1', t, x, y, rot, extra);
  gaine('L1', [t1, { x: 1700, y: 1950 }], { a: t1.id, kind: 'icta', dia: 25, pose: 'sol' });
  const mez = (t, x, y, rot, extra) => { const e = E1(t, x, y, rot, extra); vers('L1', { x: 1700, y: Math.min(1950, Math.max(425, y)) }, e, { pose: 'sol' }); return e; };
  const dl = []; for (const [x, y] of [[1400, 300], [1400, 900], [1900, 300], [1900, 900], [1450, 1650], [1850, 1650]]) dl.push(mez('dalle_led', x, y, 0, { lum: { flux: d(3600, EX), p: d(32, EX) } }));
  const im = mez('int_vv', 1550, 1285, 0); for (const e of dl.slice(0, 4)) P.links.push({ id: uid('k'), lv: 'L1', a: im.id, b: e.id });
  const ir = mez('int_s', 1550, 1315, 180); for (const e of dl.slice(4)) P.links.push({ id: uid('k'), lv: 'L1', a: ir.id, b: e.id });
  for (const y of [200, 500, 800, 1100]) mez('pc', X0 + 15, y, 270, { h: 30 });
  for (const y of [350, 950]) mez('rj45', X0 + 15, y, 270);
  mez('pc', X0 + 15, 1500, 270, { h: 30 }); mez('hdmi', X0 + 15, 1800, 270); mez('tv', X1 - 10, 1650, 90); mez('clim', X1 - 10, 600, 90); mez('daaf', 1600, 650, 0);
  return { feed, regl };
}

/* ---------------- plan d'exemple complet ---------------- */
function samplePlan() {
  DEPARTS.clear();
  setP(blankPlan(NOM_EXEMPLE));
  maison();
  const tableau = P.elec.find((e) => e.type === 'tableau');
  atelier(tableau);
  syncRooms();
  const name = (x, y, n, lv) => { const g = geo(lv || 'L0'); const r = g.rooms.find((q) => inPoly({ x, y }, q.loop)); if (r && r.label) { r.label.name = n; r.label.x = x; r.label.y = y; return r.label; } return null; };
  name(1600, 220, 'Local technique'); name(1600, 700, 'Vestiaires'); name(1600, 1150, 'Sanitaires'); name(1600, 1520, 'Bureau d’atelier');
  const salle = name(3600, 1100, 'Atelier');
  name(1600, 1000, 'Open space', 'L1'); name(1450, 1450, 'Salle de réunion', 'L1');
  const lab = P.rooms.find((r) => r.name === 'Atelier'); if (lab) lab.tint = 2;
  touch();
  /* installation (phase 3) : triphasé, ks et réserve saisis à titre d'exemple */
  Object.assign(P.install, { kva: 36, parafoudre: true, row: 13, reseau: 'tri', ks: d(0.7), reserve: d(15) });
  generateFromPlan();
  /* données de calcul (phase 3) : quelques circuits complétés, les autres laissés incomplets pour voir « Manquante » */
  const ph = ['L1', 'L2', 'L3']; let k = 0;
  for (const c of P.circuits) {
    const els = P.elec.filter((e) => e.cid === c.id);
    const calc = {};
    if (els.some((e) => e.type === 'pc_tri')) Object.assign(calc, { p: d(7500), cos: d(0.85), phase: 'tri', mat: 'cu' });
    else if (els.some((e) => e.type === 'reglette')) Object.assign(calc, { cos: d(0.95), phase: ph[k++ % 3] });
    else if (c.kind === 'chauffage' || c.kind === 'chauffe_eau') Object.assign(calc, { cos: d(1), phase: ph[k++ % 3] });
    else if (c.kind === 'eclairage' || c.kind === 'prises') { if (k % 2) calc.phase = ph[k % 3]; k++; }
    if (c.kind === 'irve') Object.assign(calc, { p: d(7400), cos: d(1), len: d(32), phase: 'tri', dcab: d(14) });
    if (Object.keys(calc).length) c.calc = calc;
  }
  /* références de la bibliothèque technique (phase 2) : articles génériques sur quelques symboles */
  for (const e of P.elec) { const a = articlesFor(e.type)[0]; if (a && (e.type === 'pc_tri' || e.type === 'tab_div' || e.type === 'pc')) e.art = a.id; }
  /* études d'éclairage (phase 5) : éclairement visé saisi (aucune valeur réglementaire n'est fournie par Calque) */
  const etude = (lv, room, E, lums) => { if (room) P.etudes.push({ id: uid('et'), lv, room: room.id, E: d(E, 'Valeur d’exemple saisie : à fixer selon votre cahier des charges'), lums }); };
  etude('L0', salle, 300, [{ type: 'reglette', flux: d(6000, EX), p: d(45, EX) }, { type: 'dalle_led', flux: d(3600, EX), p: d(32, EX) }]);
  etude('L0', P.rooms.find((r) => r.name === 'Bureau d’atelier'), 500, [{ type: 'dalle_led', flux: d(3600, EX), p: d(32, EX) }]);
  etude('L1', P.rooms.find((r) => r.name === 'Open space'), 500, [{ type: 'dalle_led', flux: d(3600, EX), p: d(32, EX) }]);
  etude('L0', P.rooms.find((r) => r.name === 'Séjour'), 150, [{ type: 'spot', flux: d(450, EX), p: d(5, EX) }]);
  /* dossier PDF (phase 6) : cartouche et un premier indice */
  P.doc = { client: 'Client fictif (exemple)', adresse: '1 rue de l’Exemple, 00000 Calque-sur-Plan', entreprise: 'Entreprise fictive', auteur: 'Calque', affaire: 'EX-2026-001',
    revisions: [{ i: 'A', date: Date.UTC(2026, 10, 5, 9), objet: 'Première diffusion du plan d’exemple', par: 'Calque', regles: REGLES_VERSION }] };
  /* suivi de chantier (phase 7) : valeurs d'exemple (cases « posé », réserves, annotations, photos à prendre).
     Aucune photo n'est inventée : seulement des emplacements « photo à prendre ». */
  chantierExemple();
  variantesExemple();
  chiffrageExemple();
  plansElectriquesExemple();
  demandesExemple();
  compositionsExemple();
  boitesExemple(); // après les compositions : les descentes se logent dans la couche de passage des murs
  exterieurExemple(); // demandes du 17 novembre 2026 : toit, terrasse, piscine, maison en A à ossature bois, chauffe-eau, KNX
  schemasExemple(); // après : la distribution reprend tous les circuits du tableau
  touch();
  return JSON.parse(JSON.stringify(P));
}
/* composition des murs, des planchers et des plafonds (format v16, demande du 14 novembre 2026). Couches et épaisseurs
   d'EXEMPLE (saisies, nom suivi de « exemple ») choisies pour garder les épaisseurs des murs du plan ; la gaine encastrée du
   local technique est placée dans la laine de verre du doublage. */
function compositionsExemple() {
  const c = (m, e) => ({ m, e });
  const poser = (lv, filtre, couches, nom) => {
    const g = geo(lv);
    for (const w of P.walls.filter((x) => x.lv === lv && filtre(x))) {
      const wg = g.walls.get(w.id); if (!wg) continue;
      const ext1 = wallSideName(wg, 1) === 'extérieur' && wallSideName(wg, -1) !== 'extérieur'; // couches données de la pièce vers l'extérieur
      appliquerAuMur(w, ext1 ? couches.slice().reverse() : couches, nom);
    }
  };
  const maison = (w) => { const n = P.nodes.find((x) => x.id === w.a); return n && n.x <= 1000 && n.y <= 800; };
  /* maison : murs de 20 cm (brique de 10 doublée), cloisons de 7 cm (plaque + laine de verre ; une en brique plâtrière) */
  poser('L0', (w) => maison(w) && w.kind === 'mur', [c('plaque', 1.25), c('laine_verre', 7.5), c('brique', 10), c('enduit_ext', 1.25)], 'Brique de 10 + doublage laine de verre 7,5 (exemple)');
  poser('L0', (w) => maison(w) && w.kind === 'cloison', [c('plaque', 1.25), c('laine_verre', 4.5), c('plaque', 1.25)], 'Cloison plaque + laine de verre 45 (exemple)');
  const bp = P.walls.find((w) => { if (w.lv !== 'L0' || w.kind !== 'cloison') return false; const a = P.nodes.find((x) => x.id === w.a), b = P.nodes.find((x) => x.id === w.b); return a && b && a.x === 830 && b.x === 830; });
  if (bp) appliquerAuMur(bp, [c('enduit_platre', 1), c('brique_platriere', 5), c('enduit_platre', 1)], 'Brique plâtrière de 5 enduite (exemple)');
  /* plaque hydrofuge côté salle de bain, tronçon par tronçon (demande du 14 novembre 2026) : les tronçons voisins alignés
     (côté cuisine, couloir…) gardent la plaque ordinaire */
  const gl = geo('L0');
  for (const w of P.walls.filter((x) => x.lv === 'L0' && x.kind === 'cloison' && maison(x) && x.couches && x.couches[0].m === 'plaque')) {
    const wg = gl.walls.get(w.id); if (!wg) continue;
    const s1 = /Salle de bain/.test(wallSideName(wg, 1)), s2 = /Salle de bain/.test(wallSideName(wg, -1));
    if (!s1 && !s2) continue;
    const l = w.couches.map((k) => ({ m: k.m, e: k.e }));
    if (s1) l[0].m = 'plaque_h';
    if (s2) l[l.length - 1].m = 'plaque_h';
    appliquerAuMur(w, l, 'Cloison plaque + laine de verre 45, hydrofuge côté salle de bain (exemple)');
  }
  /* atelier : murs de 30 cm en parpaing de 15 avec doublage sur ossature (vide technique et laine de verre) */
  poser('L0', (w) => !maison(w) && w.kind === 'mur' && Math.abs(w.th - 30) < 0.01, [c('plaque', 1.25), c('vide_tech', 4.5), c('laine_verre', 7.5), c('parpaing', 15), c('enduit_ext', 1.75)], 'Parpaing de 15 + doublage sur ossature (exemple)');
  /* plancher et plafonds du rez-de-chaussée, plafond de l'étage (combles) */
  const L0 = P.levels.find((l) => l.id === 'L0'), L1 = P.levels.find((l) => l.id === 'L1');
  if (L0) {
    appliquerAuNiveau(L0, 'sol', [c('carrelage', 1), c('chape', 5), c('pu', 4), c('dalle', 10)], 'Dalle sur terre-plein isolée (exemple)');
    appliquerAuNiveau(L0, 'plafond', [c('plenum', 10), c('laine_verre', 10), c('plaque', 1.25)], 'Faux plafond avec laine de verre 10, plénum de 10 (exemple)');
  }
  if (L1) appliquerAuNiveau(L1, 'plafond', [c('laine_verre', 30), c('vide_tech', 2.7), c('plaque', 1.25)], 'Plafond sous combles, laine de verre 30 (exemple)');
  touch();
  const g = P.ducts.find((d) => d.pose === 'cloison');
  if (g) placerDansCouche(P, g);
  /* gaine du faux plafond passée dans la laine de verre (format v17) */
  const gp = P.ducts.find((d) => d.lv === 'L0' && d.sys === 'elec' && d.pose === 'plafond' && (d.dia == null || d.dia <= 100));
  if (gp) gp.couche = 'laine_verre';
  thermiqueExemple();
  integrationExemple();
  passagesExemple();
}
/* passage entre étages dans la couche de passage des murs (demande du 15 novembre 2026) : le local technique a un mur brut
   (parpaing de 20, sans doublage) : le passage y monte en goulotte, puis rejoint à l'étage la laine de verre du doublage du
   mur du dessus. Compositions d'EXEMPLE (épaisseurs du plan gardées : 20 cm). Le rez-de-chaussée, là où aucune pièce
   n'est dessinée au-dessus, est donné sous un « local chauffé » (valeur d'exemple saisie : logement voisin fictif). */
function passagesExemple() {
  const c = (m, e) => ({ m, e });
  const nd = (id) => P.nodes.find((n) => n.id === id);
  const murX = (lv, x, y) => P.walls.find((w) => { if (w.lv !== lv) return false; const a = nd(w.a), b = nd(w.b); return a && b && a.x === x && b.x === x && Math.min(a.y, b.y) <= y && Math.max(a.y, b.y) >= y; });
  const bas = murX('L0', 2000, 250), haut = murX('L1', 2000, 250);
  if (!bas || !haut || Math.abs(bas.th - 20) > 0.01 || Math.abs(haut.th - 20) > 0.01) return;
  const cote = (w) => { const a = nd(w.a), b = nd(w.b); return b.y > a.y; }; // côté 1 (normale +n) = x < 2000 si le mur va vers le bas
  appliquerAuMur(bas, [c('parpaing', 20)], 'Parpaing de 20 brut, sans doublage (exemple)');
  const dbl = [c('plaque', 1.25), c('laine_verre', 3.75), c('parpaing', 15)];
  appliquerAuMur(haut, cote(haut) ? dbl : dbl.slice().reverse(), 'Parpaing de 15 + doublage laine de verre (exemple)');
  const t0 = sym('L0', 'traversee', 1990, 250, 0), t1 = sym('L1', 'traversee', 1990, 250, 0);
  t0.to = t1.id; t1.to = t0.id;
  touch();
  placerPassages(P);
  const L0 = P.levels.find((l) => l.id === 'L0'); if (L0) L0.dessus = 'chauffe';
}
/* électroménager intégré (format v18, demande du 15 novembre 2026) : four sous la plaque de cuisson, micro-ondes dans la
   colonne, lave-vaisselle sous un plan de travail ; radiateur du séjour (mobilier) raccordé par une sortie de câble
   radiateur posée par Calque derrière lui, de la puissance conseillée d'après les déperditions de la pièce.
   Hauteurs de pose : valeurs d'usage de Calque (« saisie »), ni données de fabricant ni exigences réglementaires. */
function integrationExemple() {
  const items = P.items.filter((x) => x.lv === 'L0');
  const plaque = items.find((x) => x.type === 'plaque'), col = items.find((x) => x.type === 'colonne'), lv = items.find((x) => x.type === 'lave_vaisselle');
  if (plaque) nouvelIntegre(P, plaque, FURN_BY.get('four'), uid('i'));
  if (col) nouvelIntegre(P, col, FURN_BY.get('mo'), uid('i'));
  if (lv) { const pt = meuble('L0', 'pt', lv.x + 2.5, lv.y, lv.rot, { w: 60 }); integrer(P, lv, pt); }
  /* radiateur du séjour sous forme de meuble, sur le mur de gauche */
  const rad = meuble('L0', 'rad', 15, 380, 270);
  touch();
  const r = geo('L0').rooms.find((q) => q.label && q.label.name === 'Séjour' && inPoly(rad, q.loop));
  if (!r) return;
  const prop = equiperPiece(P, { lv: 'L0', nom: 'Séjour', poly: r.poly, loop: r.loop, aire: r.area / 10000 });
  const p = prop.poses.find((x) => x.pour === rad.id); if (!p) return;
  const toutes = new Map(P.levels.map((l) => [l.id, geo(l.id).rooms]));
  const c = puissanceConseillee(P, r, { toutes, te: tExt(P), pieces: toutes.get('L0') }, null);
  const ch = P.circuits.find((k) => k.kind === 'chauffage' && P.elec.some((e) => e.cid === k.id && e.lv === 'L0' && e.x < 1000));
  sym('L0', 'sortie_rad', p.x, p.y, p.rot, Object.assign({ h: p.h }, c.conseil ? { p: c.conseil } : {}, ch ? { cid: ch.id } : {}));
}
/* déperditions (format v17) : valeurs d'EXEMPLE saisies (température extérieure, fenêtres, pièces), le reste estimé */
function thermiqueExemple() {
  P.install.text = d(-7, 'Valeur d’exemple : à remplacer par la température de base de votre commune');
  /* note de calcul du chauffage (v19) : puissance de relance d'exemple, saisie (demande du 16 novembre 2026) */
  P.install.frh = d(10, 'Valeur d’exemple : relance après un réduit de nuit, à fixer selon votre projet');
  const L0 = P.levels.find((l) => l.id === 'L0'), L1 = P.levels.find((l) => l.id === 'L1');
  if (L0) L0.dessous = 'terreplein';
  if (L1) L1.dessus = 'combles';
  for (const o of P.openings) if (o.kind === 'window' && P.walls.some((w) => w.id === o.wall && w.lv === 'L0' && (P.nodes.find((n) => n.id === w.a) || {}).x <= 1000)) o.uw = 1.3; // fenêtres de la maison (exemple)
  const sdb = P.rooms.find((r) => r.lv === 'L0' && /Salle de bain/.test(r.name)); if (sdb) sdb.ti = 22;
  const nc = P.rooms.find((r) => r.lv === 'L0' && /Buanderie|Cellier|Garage/.test(r.name)); if (nc) nc.nc = true;
  /* radiateur de la chambre (puissance d'exemple saisie), comparé aux déperditions de la pièce */
  const sej = P.rooms.find((r) => r.lv === 'L0' && r.name === 'Chambre');
  if (sej) for (const e of P.elec.filter((x) => x.lv === 'L0' && x.type === 'rad_elec')) { const gr = geo('L0').rooms.find((q) => q.label === sej); if (gr && inPoly(e, gr.loop)) e.p = 1000; }
}
/* module « Plans électriques » (format v12) : personnalisation des calques, vue enregistrée, couleur, courbe et type de
   conducteur de circuits, taille de symboles, télérupteur et fil pilote pour montrer le moteur de câblage.
   Valeurs d'exemple choisies par Calque (« saisie ») : ni données de fabricant, ni exigences réglementaires. */
function plansElectriquesExemple() {
  P.calques = { mobilier: { op: 0.7 }, faibles: { col: '#0E7490' }, cotations: { nom: 'Cotes' } };
  for (const c of P.circuits) {
    const els = P.elec.filter((e) => e.cid === c.id);
    c.courbe = c.kind === 'pac' || c.kind === 'motorisation' ? 'D' : 'C';
    if (els.some((e) => e.type === 'pc_tri')) c.cond = 'r2v'; // goulotte de l'atelier : câble à gaine
    else if (c.kind === 'prises' && els.every((e) => e.lv === 'L0' && e.x < 1100)) c.cond = 'h07vu'; // maison : fils sous ICTA
    if (c.kind === 'irve') c.col = '#15803D';
    /* boutons-poussoirs de l'atelier : télérupteur au tableau (fil de commande compté par le moteur de câblage) */
    if (els.some((e) => e.type === 'bp')) c.ctrl = 'telerupteur';
  }
  const tg = P.elec.find((e) => e.type === 'tableau'); if (tg) tg.sc = 1.25;
  const td = P.elec.find((e) => e.type === 'tab_div');
  if (td) { td.sc = 1.5; sym('L0', 'prog_fp', td.x + 30, td.y + 120, 270, { h: 130 }); } // fil pilote des radiateurs
  /* mezzanine : second va-et-vient relié aux mêmes dalles (navettes comptées par le moteur de câblage) */
  const im = P.elec.find((e) => e.lv === 'L1' && e.type === 'int_vv' && e.x > 1100);
  if (im) {
    const vv = sym('L1', 'int_vv', im.x + 300, im.y, im.rot, { h: im.h, cid: im.cid });
    for (const l of P.links.filter((k) => k.a === im.id)) P.links.push({ id: uid('k'), lv: 'L1', a: vv.id, b: l.b });
    vers('L1', { x: 1700, y: im.y }, vv, { pose: 'sol' });
  }
  /* local technique : boîte de dérivation murale reliée par le plafond, puis gaine encastrée dans le mur (le long de son axe)
     jusqu'à une sortie de câble radiateur (puissance d'exemple saisie) sur le circuit de chauffage des locaux */
  const ch = P.circuits.find((c) => c.kind === 'chauffage' && P.elec.some((e) => e.cid === c.id && e.x >= X0 && e.x <= X1));
  const dm = sym('L0', 'derivation_mur', X0 + 15, 150, 270, { h: 220 });
  const sr = sym('L0', 'sortie_rad', X0 + 15, 70, 270, Object.assign({ h: 20, p: 1000 }, ch ? { cid: ch.id } : {}));
  gaine('L0', [{ x: 1500, y: 300 }, { x: 1500, y: 150 }, { x: X0 + 28, y: 150 }], { b: dm.id }); // piquée sur la gaine IRL des locaux
  gaine('L0', [{ x: X0 + 28, y: dm.y }, { x: X0, y: dm.y }, { x: X0, y: sr.y }, { x: X0 + 28, y: sr.y }], { a: dm.id, b: sr.id, pose: 'cloison', z: 20, dia: 20, cid: ch ? ch.id : undefined });
  const eclAtelier = P.circuits.filter((c) => c.kind === 'eclairage' && P.elec.some((e) => e.cid === c.id && e.type === 'reglette')).map((c) => c.id);
  P.vues = [{ id: 'vu-ex-atelier', nom: 'Atelier : éclairage câblé', off: ['mobilier', 'prises', 'specialises', 'faibles', 'annotations', 'cotations'], fade: ['archi'], circs: eclAtelier }];
}
/* variantes (phase 7) : « Standard » (principale, affichée), « Économique » et « Haut de gamme ».
   Valeurs d'exemple de Calque (fictives) : aucune n'est une donnée de fabricant. */
function variantesExemple() {
  initialiser(P, { nom: 'Standard', gamme: 'std', at: Date.UTC(2026, 10, 2, 9) });
  const eco = dupliquer(P, { nom: 'Économique', gamme: 'eco', at: Date.UTC(2026, 10, 2, 10) });
  const haut = dupliquer(P, { nom: 'Haut de gamme', gamme: 'haut', at: Date.UTC(2026, 10, 2, 11) });
  // économique : sans climatisation, caméra ni prises multimédia de la mezzanine ; réglettes moins puissantes ; sans parafoudre
  const D = eco.data, retire = new Set(D.elec.filter((e) => ['clim', 'camera', 'tv', 'hdmi'].includes(e.type)).map((e) => e.id));
  D.elec = D.elec.filter((e) => !retire.has(e.id));
  D.links = D.links.filter((l) => !retire.has(l.a) && !retire.has(l.b));
  for (const g of D.ducts) { if (retire.has(g.a)) g.a = null; if (retire.has(g.b)) g.b = null; }
  D.circuits = D.circuits.filter((c) => D.elec.some((e) => e.cid === c.id));
  D.install.parafoudre = false;
  for (const e of D.elec) if (e.type === 'reglette' && e.lum) e.lum = { flux: d(4800, EX), p: d(36, EX) };
  eco.note = 'Exemple : version au plus juste';
  // haut de gamme : réglettes plus puissantes (valeurs d'exemple)
  for (const e of haut.data.elec) if (e.type === 'reglette' && e.lum) e.lum = { flux: d(7500, EX), p: d(52, EX) };
  haut.note = 'Exemple : éclairage renforcé de l’atelier';
  P.variantes = JSON.parse(JSON.stringify(P.variantes));
}
function chantierExemple() {
  const J = (j, h) => Date.UTC(2026, 10, j, h || 9);
  const ch = chantierDe(P);
  const local = P.rooms.find((r) => r.name === 'Local technique'), atelier = P.rooms.find((r) => r.name === 'Atelier');
  // maison : tout posé ; atelier : la bande de locaux posée, le hall en cours
  let k = 0;
  for (const e of P.elec) {
    if (e.lv === 'L0' && (e.x < 1100 || (e.x < 2000 && e.y < 1000))) ch.poses.app[e.id] = J(3 + (k++ % 3), 8 + (k % 8));
  }
  for (const c of P.circuits) {
    const els = P.elec.filter((e) => e.cid === c.id);
    if (els.length && els.every((e) => ch.poses.app[e.id])) ch.poses.circ[c.id] = J(5, 16);
  }
  noter(P, 'note', 'Début du chantier (exemple fictif de Calque)', J(3, 7));
  noter(P, 'pose', `Maison et locaux techniques : ${Object.keys(ch.poses.app).length} appareils posés (exemple)`, J(5, 17));
  const tri = P.elec.find((e) => e.type === 'pc_tri'), baes = P.elec.find((e) => e.type === 'baes' && e.x > 2000), borne = P.elec.find((e) => e.type === 'borne_ve');
  const r1 = nouvelleReserve(P, { lv: 'L0', x: tri.x + 30, y: tri.y + 30 }, { at: J(5, 10), ref: { t: 'elec', id: tri.id }, titre: 'Exemple : prise triphasée à refixer', detail: 'Valeur d’exemple de Calque : boîtier mal fixé sur le poteau.' });
  r1.echeance = J(12, 12);
  const r2 = nouvelleReserve(P, { lv: 'L0', x: baes.x - 40, y: baes.y + 30 }, { at: J(5, 11), ref: { t: 'elec', id: baes.id }, titre: 'Exemple : BAES à remplacer', detail: 'Valeur d’exemple de Calque : appareil reçu abîmé.' });
  changerStatut(P, r2, 'en_cours', J(6, 9));
  const r3 = nouvelleReserve(P, { lv: 'L0', x: (local ? local.x : 1600) + 60, y: (local ? local.y : 220) + 40 }, { at: J(4, 14), titre: 'Exemple : repérage des câbles du tableau divisionnaire', detail: 'Valeur d’exemple de Calque.' });
  changerStatut(P, r3, 'levee', J(6, 15));
  if (borne) nouvelleReserve(P, { lv: 'L0', x: borne.x + 30, y: borne.y - 30 }, { at: J(6, 16), ref: { t: 'elec', id: borne.id }, titre: 'Exemple : attendre le passage du câble enterré' }).echeance = J(4, 12); // échéance dépassée (exemple)
  // photos à prendre (aucune image inventée)
  ch.photos.push({ id: uid('ph'), lv: 'L0', x: tri.x - 40, y: tri.y + 50, legende: 'Exemple : photo à prendre de la prise triphasée', aFaire: true, reserve: r1.id });
  ch.photos.push({ id: uid('ph'), lv: 'L0', x: (atelier ? atelier.x : 3600) - 300, y: (atelier ? atelier.y : 1100) + 200, legende: 'Exemple : photo à prendre du chemin de câbles avant fermeture', aFaire: true });
  noter(P, 'photo', 'Deux photos à prendre ajoutées (exemple)', J(6, 17));
  // annotations au Pencil (exemple) : un entourage et une flèche près de la réserve n° 1
  const cx = tri.x, cy = tri.y, pts = [];
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2; pts.push(Math.round((cx + 70 * Math.cos(a)) * 10) / 10, Math.round((cy + 55 * Math.sin(a)) * 10) / 10); }
  ch.notes.push({ id: uid('an'), lv: 'L0', pts, col: '#D0342C', ep: 5, at: J(5, 10) });
  ch.notes.push({ id: uid('an'), lv: 'L0', pts: [cx + 260, cy + 200, cx + 90, cy + 60, cx + 120, cy + 100, cx + 90, cy + 60, cx + 135, cy + 62], col: '#1F5FD1', ep: 5, at: J(5, 10) });
}

/* chiffrage (quantitatif) : quelques prix unitaires et temps de pose FICTIFS, marqués « saisie » avec leur origine,
   pour montrer un total « partiel » : les autres lignes restent « non chiffrées ». Aucun prix de fabricant. */
function chiffrageExemple() {
  const src = 'Valeur d’exemple fictive de Calque (pas un prix réel)';
  const prix = { 'art:pc-2pt-16': 8, 'app:pc2': 14, 'app:int_s': 7, 'app:pl': 5, 'art:pc-3pnt-20': 28, 'app:reglette': 35, 'disj:16:mono': 9, 'disj:20:mono': 9, 'disj:20:tri': 45, 'parafoudre': 90,
    'mat:Cheminements|Gaine ICTA Ø20': 0.6, 'mat:Conducteurs|Fil ou câble 2,5 mm²': 0.45 };
  const temps = { 'art:pc-2pt-16': 20, 'app:pc2': 25, 'app:int_s': 20, 'app:pl': 15, 'art:pc-3pnt-20': 40, 'app:reglette': 30 };
  const c = { prix: {}, temps: {}, tauxH: { v: 45, st: 'saisie', src }, tva: { v: 20, st: 'saisie', src } };
  for (const [k, v] of Object.entries(prix)) c.prix[k] = { v, st: 'saisie', src };
  for (const [k, v] of Object.entries(temps)) c.temps[k] = { v, st: 'saisie', src };
  P.chiffrage = c;
}

/* onglet « Schémas » : les modèles de Calque (démarrage direct, inverseur, télérupteur, va-et-vient) et la distribution
   créée depuis le tableau du plan. Aucune référence de matériel : elles restent à saisir. */
/* demandes du 13 novembre 2026 (format v15) : colonne de passage du tableau sur les deux niveaux, circuits de l'étage
   de la maison raccordés par cette colonne, choix des conducteurs dans deux gaines (fils, câble 5 conducteurs).
   (L'escalier en L, le balcon et le vide sur entrée sont posés dans maison().) Valeurs d'exemple « saisie ». */
function demandesExemple() {
  touch();
  const T = P.elec.find((e) => e.type === 'tableau');
  const col = colonneTableau(P, T, () => uid('e'));
  for (const m of col.nouveaux) P.elec.push(m);
  touch();
  /* circuits de l'étage de la maison : raccordés au tableau par la colonne (gaines au plafond de l'étage) */
  const etage = P.circuits.filter((c) => P.elec.some((e) => e.cid === c.id && e.lv === 'L1' && e.x < 1100));
  const choisis = [];
  for (const c of etage) {
    const r = raccorderCircuit(P, c.id, { kind: 'icta', pose: 'plafond' });
    for (const g of r.gaines) { const d = Object.assign({}, g, { id: uid('k'), mat: 'icta', dia: 20, auto: true }); delete d.len; P.ducts.push(d); choisis.push([c, d]); }
  }
  /* choix des conducteurs : fils dans la première gaine, câble de 5 conducteurs (avec réserve) dans la deuxième */
  if (choisis[0]) choisis[0][1].conds = { [choisis[0][0].id]: { t: 'h07vu' } };
  if (choisis[1]) choisis[1][1].conds = { [choisis[1][0].id]: { t: 'r2v', n: 5 } };
  touch();
}
/* raccordement en boîtes de dérivation (demande du 16 novembre 2026) : le circuit des prises de la chambre et du séjour de la
   maison est raccordé par le moteur (boites.js) — une boîte au plafond de chaque pièce, gaines ICTA au plafond,
   descentes dans les cloisons. Les autres circuits du rez-de-chaussée restent à raccorder, pour essayer « Tirer les
   câbles » et « Raccorder les circuits incomplets » ; le sèche-serviettes et la hotte (meubles) attendent leur
   raccordement dans « Équipement minimal ».
   Gaines et boîtes posées par le moteur : marquées `auto` (« Supprimer les cheminements », 11 décembre 2026). */
function boitesExemple() {
  touch();
  const de = (t, x, y) => P.elec.find((e) => e.lv === 'L0' && e.type === t && Math.abs(e.x - x) < 0.6 && Math.abs(e.y - y) < 0.6);
  const cids = [de('pc', 563.5, 55)].map((e) => e && e.cid).filter(Boolean);
  const pieces = (lv) => geo(lv).rooms.map((r) => ({ nom: r.label ? r.label.name : '', poly: r.poly, loop: r.loop }));
  for (const cid of cids) {
    const r = raccorderEnBoites(planEnVersion(P, 'lisible'), cid, { pieces, kind: 'icta' });
    /* deux cheminements (format v22, 11 décembre 2026) : « lisible » (boîtes, tracé droit) puis « chantier » (au plus court) */
    const rc = raccorderChantier(planEnVersion(P, 'chantier'), cid, { pieces, kind: 'icta' });
    for (const [res, ver] of [[r, 'lisible'], [rc, 'chantier']]) {
      const ids = new Map();
      for (const b of res.boites) ids.set(b.id, sym(b.lv, 'derivation', b.x, b.y, 0, { h: null, auto: true, ver }).id);
      for (const g of res.gaines) { const d = Object.assign({}, g, { id: uid('k'), mat: 'icta', dia: 20, auto: true, ver, a: ids.get(g.a) || g.a, b: ids.get(g.b) || g.b }); delete d.len; P.ducts.push(d); }
    }
    touch();
  }
  /* câbles RJ45 (demande du 16 novembre 2026) : les deux prises RJ45 de la maison reliées au coffret de communication */
  const com = P.elec.find((e) => e.lv === 'L0' && e.type === 'com' && e.x < 1000);
  if (com) {
    const r = cablesRJ45(P, com, prisesSansCable(P, 'L0').filter((e) => e.x < 1000));
    for (const g of r.cables) { const d = Object.assign({}, g, { id: uid('k'), mat: 'icta', dia: 20 }); delete d.len; P.ducts.push(d); }
    touch();
  }
}
function schemasExemple() {
  const sch = schemasDe(P);
  for (const m of ['demarrage', 'inversion', 'telerupteur', 'vaetvient', 'relais_qet']) appliquerModele(sch, m);
  /* fiches des composants (8 décembre 2026) : caractéristiques SAISIES d'exemple sur le disjoncteur et la bobine du folio
     « Relais auxiliaire » (valeurs d'exemple, pas celles d'un produit) ; visibles dans le panneau et la nomenclature */
  const fq = sch.folios[sch.folios.length - 1], ex = (v) => ({ v, st: 'saisie', src: 'valeur d’exemple' });
  for (const s of fq.syms) {
    if (/\/disjonct_m_1f$/.test(s.t)) s.car = { in: ex(2), courbe: ex('C'), poles: ex('1P+N') };
    if (/\/bobine3$/.test(s.t)) s.car = { uc: ex(230), nat: ex('alternatif (~)') };
  }
  /* contrôles des raccordements (8 décembre 2026) : folio d'EXERCICE avec trois erreurs volontaires, signalées dans
     « Contrôles du schéma » : bobine 24 V = (valeur d'exemple saisie) alimentée en 230 V ~, étiquette N posée sur le fil L
     (court-circuit), fil du retour de la lampe effacé (borne non raccordée) */
  const fx = appliquerModele(sch, 'relais_qet');
  fx.titre = 'Exercice : 3 erreurs de raccordement (volontaires)';
  for (const s of fx.syms) if (/\/bobine3$/.test(s.t)) s.car = { uc: ex(24), nat: ex('continu (=)') };
  const pl = fx.syms.find((s) => s.t === 'pot' && s.num === 'L' && s.x === 60);
  fx.syms.push({ id: 'sxN', t: 'pot', x: pl.x, y: pl.y, rot: pl.rot, num: 'N' });
  fx.fils = fx.fils.filter((w) => !(w.pts[0].x === 120 && w.pts[0].y === 120));
  fx.textes.push({ id: 'txEx', x: 200, y: 60, s: 'Exercice : ce folio contient 3 erreurs volontaires. Touchez le fond du folio : « Contrôles du schéma ».', taille: 3.5 });
  const inst = P.install || {};
  depuisTableau(sch, P, { reperes: circNumbers(), arrivee: `Arrivée : disjoncteur de branchement ${agcpLabel(inst.kva, inst.reseau)} (${inst.kva} kVA, valeurs estimées)` });
  /* schéma automatique du plan (11 décembre 2026) : schéma développé et schéma de câblage (cheminement chantier) de trois
     circuits représentatifs : va-et-vient, télérupteur, prises repiquées. « Schéma du plan › Mettre à jour » les refait
     pour tous les circuits. */
  const choix = new Set(), kinds = (c) => branchesCircuit(P, c).branches.map((b) => b.k);
  const PC = planEnVersion(P, 'chantier'), complet = (c) => cheminCircuit(PC, c.id).complet;
  const prendre = (test) => { const c = P.circuits.find((x) => !choix.has(x.id) && test(kinds(x)) && complet(x)) || P.circuits.find((x) => !choix.has(x.id) && test(kinds(x))); if (c) choix.add(c.id); };
  prendre((k) => k.includes('vv')); prendre((k) => k.includes('tl')); prendre((k) => k.filter((x) => x === 'prise').length >= 4);
  const lib = { reperes: circNumbers(), piece: (e) => { const r = roomAt(e); return r && r.label ? r.label.name : ''; }, seulement: choix };
  sch.folios.push(...schemaDeveloppe(sch, P, lib).folios);
  sch.folios.push(...schemaCablage(sch, P, lib).folios);
}

/* appareils du 17 novembre 2026 posés avant la génération du tableau (leurs circuits viennent de generateFromPlan,
   comme avec « Régénérer depuis le plan ») : équipements de la piscine, chauffe-eau instantané, appareils KNX */
function exterieurAppareils() {
  /* piscine 7 × 3,5 m, ses équipements hors des volumes ; projecteur 12 V au bord (dans le volume 1 : vérifié à l'écran) */
  meuble('L0', 'piscine', 450, 1600, 0, { w: 700, d: 350 });
  sym('L0', 'proj_piscine', 450, 1440, 0);
  sym('L0', 'coffret_piscine', -330, 1520, 0); sym('L0', 'pac_piscine', -330, 1660, 0); sym('L0', 'transfo_piscine', -330, 1760, 0);
  sym('L0', 'electrolyseur', -250, 1520, 0);
  sym('L0', 'ce_instant', X0 + 15, 900, 270, { ce: { q: 8, dt: 30, reseau: 'tri', p: { v: 18000, st: 'saisie', src: EX } } });
  /* KNX sur la mezzanine : alimentation, actionneur et interface IP contre le mur est, boutons, détecteur, thermostat,
     station météo ; bus tiré d'appareil en appareil, adresses de groupe proposées */
  const k = (t, x, y, rot, extra) => sym('L1', t, x, y, rot, extra);
  k('knx_alim', X1 - 10, 600, 90, { knx: { alim: { v: 640, st: 'saisie', src: EX } } }); k('knx_act', X1 - 10, 650, 90); k('knx_ip', X1 - 10, 700, 90);
  k('knx_bp', X0 + 15, 900, 270); k('knx_det', 1600, 800, 0); k('knx_thermo', X0 + 15, 1550, 270); k('knx_bp', X0 + 15, 1650, 270);
  k('knx_meteo', X0 + 15, 300, 270);
}
/* demandes du 17 novembre 2026 (format v20) : toit à deux pans de la maison avec panneaux solaires, terrasse en bois
   (sol sans murs), piscine et ses équipements, abri de jardin en A (murs inclinés, ossature bois à l'américaine 2×6),
   batterie à côté de l'onduleur, chauffe-eau (volume choisi, instantané), installation KNX de la mezzanine (bus, adresses
   de groupe). Valeurs d'EXEMPLE marquées « saisie » : ni données de fabricant ni valeurs réglementaires. */
function exterieurExemple() {
  touch();
  /* toit de la maison, posé sur les murs de l'étage (débord de 40 cm) ; panneaux solaires sur le pan sud */
  const toit = { id: uid('s'), lv: 'L1', kind: 'toit', name: 'Toit de la maison', forme: '2pans', pente: 35, sens: 0, e: 25, mat: 'tuile',
    pts: [{ x: -40, y: -40 }, { x: 1040, y: -40 }, { x: 1040, y: 840 }, { x: -40, y: 840 }] };
  const sud = pansToit(toit).find((pn) => pn.sens === 90);
  toit.pv = { pan: sud ? sud.i : 0, lm: 113, hm: 172, marge: 30, jeu: 2, wc: { v: 400, st: 'saisie', src: EX } };
  /* terrasse en bois devant la maison (sol sans murs), dessus au niveau du sol fini */
  const terrasse = { id: uid('s'), lv: 'L0', kind: 'terrasse', name: 'Terrasse', z: 0, e: 15, mat: 'bois', sens: 0,
    pts: [{ x: 330, y: 810 }, { x: 1000, y: 810 }, { x: 1000, y: 1120 }, { x: 330, y: 1120 }] };
  const plage = { id: uid('s'), lv: 'L0', kind: 'terrasse', name: 'Plage de la piscine', z: 0, e: 10, mat: 'dalle',
    pts: [{ x: 40, y: 1360 }, { x: 860, y: 1360 }, { x: 860, y: 1840 }, { x: 40, y: 1840 }] };
  P.surfaces = [toit, terrasse, plage];
  /* abri de jardin en A : deux murs parallèles à ossature bois 2×6, inclinés l'un vers l'autre (faîte à 3 m) */
  const ab = [...addWall('L0', { x: -600, y: 2000 }, { x: -200, y: 2000 }, { th: 20, kind: 'mur' }), ...addWall('L0', { x: -200, y: 2400 }, { x: -600, y: 2400 }, { th: 20, kind: 'mur' })];
  touch();
  const us = COMPO_BY.get('us2x6');
  for (const w of ab) { w.h = 300; appliquerAuMur(w, us.couches.map((c) => ({ m: c.m, e: c.e })), 'Ossature bois 2×6 à l’américaine (exemple)'); }
  touch();
  const ang = inclPourA(400, 300), g0 = geo('L0');
  for (const w of ab) {
    const wg = g0.walls.get(w.id), autre = ab.find((x) => x !== w), og = autre && g0.walls.get(autre.id); if (!wg || !og) continue;
    const m = { x: (og.A.x + og.B.x) / 2 - wg.A.x, y: (og.A.y + og.B.y) / 2 - wg.A.y };
    w.incl = Math.round(Math.sign(m.x * wg.n.x + m.y * wg.n.y) * ang * 10) / 10;
  }
  /* batterie de stockage à côté de l'onduleur du local technique */
  sym('L0', 'batterie', X1 - 10, 380, 90);
  /* chauffe-eau : volume choisi pour celui des sanitaires ; instantané électrique aux vestiaires */
  const ce = P.elec.find((e) => e.type === 'ce_elec' && e.x > X0);
  if (ce) ce.ce = { pers: 6, usage: 'normal', vol: { v: 300, st: 'saisie', src: EXS }, p: { v: 3000, st: 'saisie', src: EX } };
  for (const e of P.elec) if (e.lv === 'L1' && e.type === 'knx_bp') e.knx = { ma: { v: 12, st: 'saisie', src: EX } };
  touch();
  const bus = cablesBus(P, 'L1');
  for (const g of bus.cables) { const dd = Object.assign({}, g, { id: uid('k'), mat: 'icta', dia: 16 }); delete dd.len; P.ducts.push(dd); }
  touch();
  const pieces = (lv) => geo(lv).rooms.filter((r) => r.label).map((r) => ({ id: r.label.id, name: r.label.name, contient: (e) => inPoly(e, r.loop) }));
  ajouterGroupes(P, proposerGroupes(P, pieces), uid);
  /* gaines des nouveaux circuits de l'atelier (chauffe-eau instantané, KNX) : raccordés au tableau comme le reste de l'atelier */
  const neufs = new Set(P.elec.filter((e) => ['ce_instant', 'knx_alim', 'knx_ip'].includes(e.type)).map((e) => e.cid).filter(Boolean));
  for (const c of P.circuits.filter((x) => neufs.has(x.id))) {
    const rc = raccorderCircuit(P, c.id, { kind: 'icta', pose: 'plafond' });
    for (const g of rc.gaines) { const dd = Object.assign({}, g, { id: uid('k'), mat: 'icta', dia: 20, auto: true }); delete dd.len; P.ducts.push(dd); }
    touch();
  }
}

export { NOM_EXEMPLE, samplePlan };
