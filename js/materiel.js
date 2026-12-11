/* Calque — module « materiel » : taux de remplissage des cheminements et liste de matériel (métrés).
   JavaScript pur, sans accès à l'écran : testable avec Node. Le plan n'est jamais modifié.
   - Remplissage : la règle (taux maximal) n'est pas dans l'extrait Legrand fourni → toujours « vérification nécessaire ».
     L'occupation n'est calculée que si toutes les données sont connues (diamètre extérieur de chaque câble, dimensions
     du cheminement) ; rien n'est deviné.
   - Matériel : quantités estimées depuis le plan (longueurs + réserve), à vérifier avant commande. */
import { isNum } from './noyau.js';
import { REGLES, tableDisponible } from './normes.js';
import { longueurRJ45 } from './vdi.js';
import { dansVersion, versionCalcul } from './cheminement.js';
import { aCommander, cheminCircuit, circuitsDe, isElecDuct, longueurGaine, nomChemin, reserveDe, sectionNominale, tailleChemin, TRAVERSEE, typeChemin } from './cheminement.js';
import { conflitsPlan } from './itineraire.js';
import { ELEC_BY } from './symboles.js';
import { FONCTIONS, cablagePlan } from './cablage.js';

const nf = (d) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: d });
const lire = (x) => (x && typeof x === 'object' && isNum(x.v) && x.v > 0 ? x : null);

/* circuits passant dans chaque gaine : ceux qu'elle déclare + ceux dont le cheminement l'emprunte */
function circuitsParGaine(plan) {
  const ducts = (plan.ducts || []).filter((d) => isElecDuct(d) && dansVersion(d, versionCalcul(plan))); // v22 : version chantier
  const per = new Map(ducts.map((d) => [d.id, new Set(circuitsDe(d))]));
  const chs = new Map();
  for (const c of plan.circuits || []) {
    const ch = cheminCircuit(plan, c.id); chs.set(c.id, ch);
    for (const id of ch.ducts) if (per.has(id)) per.get(id).add(c.id);
  }
  return { ducts, per, chs };
}

/* taux de remplissage de chaque gaine électrique */
function remplissageGaines(plan) {
  const { ducts, per } = circuitsParGaine(plan);
  const byId = new Map((plan.circuits || []).map((c) => [c.id, c]));
  const R = REGLES.remplissage;
  return ducts.map((d) => {
    const cs = [...per.get(d.id)].map((id) => byId.get(id)).filter(Boolean);
    const S = sectionNominale(d);
    const cab = cs.map((c) => ({ c, dc: lire(c.calc && c.calc.dcab) }));
    const manq = [];
    if (!typeChemin(d)) manq.push('type du cheminement');
    if (S == null) manq.push(typeChemin(d) && typeChemin(d).forme === 'rect' ? 'largeur et hauteur du cheminement' : 'diamètre du conduit');
    const sans = cab.filter((x) => !x.dc);
    if (sans.length) manq.push(`diamètre extérieur du câble (${sans.map((x) => x.c.name).slice(0, 3).join(', ')}${sans.length > 3 ? '…' : ''})`);
    const occ = cs.length && !sans.length ? cab.reduce((s, x) => s + (Math.PI * x.dc.v * x.dc.v) / 4, 0) : null;
    const taux = occ != null && S ? (occ / S) * 100 : null;
    const st = cab.some((x) => x.dc && x.dc.st === 'estimee') ? 'estimee' : 'saisie';
    let detail;
    if (!cs.length) detail = 'Aucun circuit ne passe dans ce cheminement.';
    else if (taux != null) detail = `Occupation indicative : ${nf(1).format(taux)} % de la section nominale (le diamètre intérieur réel est plus petit : occupation réelle plus forte). Taux maximal admis non couvert par l’extrait Legrand fourni : à vérifier par un professionnel.`;
    else detail = `Occupation non calculée, données manquantes : ${manq.join(' ; ')}.`;
    return {
      id: d.id, lv: d.lv, nom: nomChemin(d), taille: tailleChemin(d), circuits: cs.map((c) => c.id), n: cs.length,
      section: S, occupation: occ, taux, st: taux != null ? st : null, manquantes: manq,
      controle: { id: 'remplissage', nom: R.nom, source: R.source, edition: R.edition, statut: 'verification', detail, tablesManquantes: tableDisponible('remplissage_conduits') ? [] : ['remplissage_conduits'] },
    };
  });
}

/* conducteurs d'un circuit (estimation) : phase + neutre + terre ; triphasé : 3 phases + neutre + terre */
function conducteurs(plan, c) {
  const tri = c.calc && c.calc.phase === 'tri';
  return { n: tri ? 5 : 3, txt: tri ? '3 phases, neutre, terre' : 'phase, neutre, terre' };
}

/* liste de matériel estimée */
function listeMateriel(plan) {
  const res = reserveDe(plan);
  const { ducts, chs } = circuitsParGaine(plan);
  const lignes = [];
  const add = (cat, des, qte, unite, note) => lignes.push({ cat, des, qte, unite, note: note || '', st: 'estimee' });
  /* cheminements : longueur totale (verticales comprises) + réserve */
  const gr = new Map();
  let vertInconnues = 0;
  for (const d of ducts) {
    const k = `${nomChemin(d)}${tailleChemin(d) ? ' ' + tailleChemin(d) : ''}`;
    const L = longueurGaine(plan, d); vertInconnues += L.inconnu;
    const g = gr.get(k) || { cm: 0, n: 0 }; g.cm += L.total; g.n++; gr.set(k, g);
  }
  for (const [k, g] of [...gr.entries()].sort()) add('Cheminements', k, aCommander(g.cm, res), 'm', `${g.n} tronçon${g.n > 1 ? 's' : ''}, ${nf(1).format(g.cm / 100)} m mesurés + réserve`);
  /* conducteurs par section, pour les circuits entièrement raccordés : moteur de câblage (cablage.js) — phase, neutre,
     terre, retours de lampe, navettes, fils de commande et fil pilote ; fils sous conduit en mètres de fil, câbles en
     mètres de câble. Arrondi au mètre par circuit et par fonction, réserve comprise. */
  const sec = new Map(), cables = new Map(), sansL = [];
  const CAB = cablagePlan(plan);
  for (const c of plan.circuits || []) {
    const ch = chs.get(c.id);
    if (!ch || !ch.complet || ch.arbre == null) { if (ch && ch.points.length) sansL.push(c.name); continue; }
    const cab = CAB.circuits.get(c.id);
    const key = isNum(c.sec) ? c.sec : null;
    if (!cab || !cab.troncons.length) { // pas de tronçon (points au tableau) : ancienne estimation
      const m = aCommander(ch.arbre, res), k = conducteurs(plan, c);
      const s = sec.get(key) || { m: 0, circuits: [], fn: {} }; s.m += m * k.n; s.circuits.push(c.name); sec.set(key, s); continue;
    }
    const fns = Object.entries(cab.fils);
    if (fns.length) {
      const s = sec.get(key) || { m: 0, circuits: [], fn: {} };
      for (const [fn, cm] of fns) { const q = aCommander(cm, res); s.m += q; s.fn[fn] = (s.fn[fn] || 0) + q; }
      s.circuits.push(c.name); sec.set(key, s);
    }
    for (const [des, cm] of Object.entries(cab.cables)) {
      const g = cables.get(des) || { m: 0, circuits: [] }; g.m += aCommander(cm, res); g.circuits.push(c.name); cables.set(des, g);
    }
  }
  for (const [s, v] of [...sec.entries()].sort((a, b) => (a[0] || 0) - (b[0] || 0))) {
    const det = Object.entries(v.fn).sort((a, b) => (FONCTIONS[a[0]] || {}).ordre - (FONCTIONS[b[0]] || {}).ordre).map(([fn, q]) => `${FONCTIONS[fn] ? FONCTIONS[fn].n.toLowerCase() : fn} ${q} m`).join(', ');
    add('Conducteurs', s != null ? `Fil ou câble ${nf(1).format(s)} mm²` : 'Section non indiquée', v.m, 'm', `${v.circuits.length} circuit${v.circuits.length > 1 ? 's' : ''}${det ? ' ; ' + det : ' ; phase, neutre et terre'} (schéma de câblage usuel)`);
  }
  for (const [des, v] of [...cables.entries()].sort((a, b) => a[0].localeCompare(b[0], 'fr', { numeric: true }))) {
    add('Conducteurs', `Câble ${des.replace(',', ',')}`, v.m, 'm', `${v.circuits.length} circuit${v.circuits.length > 1 ? 's' : ''} ; mètres de câble (chemins de câbles ou câble choisi)`);
  }
  /* câbles RJ45 (coffret → prise), longueur du plan + réserve ; catégorie non choisie par Calque */
  const rj = longueurRJ45(plan);
  if (rj.n) add('Conducteurs', 'Câble réseau RJ45 (catégorie à préciser)', aCommander(rj.cm, res), 'm', `${rj.n} prise${rj.n > 1 ? 's' : ''} RJ45 reliée${rj.n > 1 ? 's' : ''} au coffret ; longueur du plan + réserve`);
  /* boîtes et accessoires comptés sur le plan */
  const elec = (plan.elec || []);
  const murales = elec.filter((e) => e.cid && (ELEC_BY.get(e.type) || {}).wall).length;
  const plafond = elec.filter((e) => e.cid && e.type === 'pl').length;
  const deriv = elec.filter((e) => e.type === 'derivation' || e.type === 'derivation_mur').length;
  const passages = elec.filter((e) => e.type === TRAVERSEE).length;
  if (murales) add('Boîtes', 'Boîtes d’encastrement (appareils muraux)', murales, 'u', '1 par symbole mural relié à un circuit (à adapter : boîtes doubles ou triples, cloison ou maçonnerie)');
  if (plafond) add('Boîtes', 'Boîtiers DCL de plafond', plafond, 'u', '1 par point lumineux au plafond');
  if (deriv) add('Boîtes', 'Boîtes de dérivation', deriv, 'u', 'posées sur le plan');
  if (passages) add('Percements', 'Passages entre étages', passages, 'u', 'symboles posés (un de chaque côté du plancher)');
  const cf = conflitsPlan(plan);
  const murs = cf.filter((x) => x.kind === 'mur').length, cl = cf.filter((x) => x.kind === 'cloison').length;
  if (murs) add('Percements', 'Traversées de murs', murs, 'u', 'percement ou réservation (vérifier s’il est porteur)');
  if (cl) add('Percements', 'Traversées de cloisons', cl, 'u', 'percement');
  return { lignes, reserve: res, sansLongueur: sansL, vertInconnues };
}

/* longueurs de tous les circuits (déplacé de metres.js en phase 6, pour le moteur documentaire) */
function lignesCircuits(plan) {
  const res = reserveDe(plan);
  const out = (plan.circuits || []).map((c) => {
    const ch = cheminCircuit(plan, c.id);
    const L = c.calc && c.calc.len;
    return { c, ch, cmd: ch.arbre != null ? aCommander(ch.arbre, res) : null, Lfiche: L || (ch.complet && ch.Lmax > 0 ? { v: Math.round(ch.Lmax) / 100, st: 'estimee' } : null) };
  });
  out.res = res;
  return out;
}

export { circuitsParGaine, conducteurs, lignesCircuits, listeMateriel, remplissageGaines };
