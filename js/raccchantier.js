/* Calque — module « raccchantier » : cheminement CHANTIER d'un circuit (demande du 11 décembre 2026).
   JavaScript pur, sans accès à l'écran : testable avec Node. Le plan n'est jamais modifié.

   Sur un chantier, les gaines ne se tirent pas toutes droites comme sur le plan « lisible » : on va au plus court, par les
   endroits qu'on ne voit pas (combles, faux plafond, dalle du plafond, intérieur des murs et cloisons) ; très rarement
   par le sol. Ce cheminement sert à tirer vite et à commander le câble (les longueurs de Calque le suivent).
   Réponses de l'utilisateur : prises repiquées de l'une à l'autre (toujours en dérivation : même potentiel) ; en général,
   boîtes de dérivation pour le reste.

   Méthode (proposition de Calque, à vérifier sur place : solives, fermettes, murs porteurs ; pas une règle de la norme) :
   1. par niveau, les points du circuit à raccorder ; la source est le tableau (même niveau) ou le passage entre étages
      relié au niveau du tableau (le tronçon tableau → passage est ajouté) ;
   2. circuit de prises : arbre le plus court entre la source et les prises (repiquage de prise en prise) ; entre deux
      prises du même mur avec une couche de passage (vide technique, laine, cloison), la gaine suit l'intérieur du mur à
      leur hauteur ; sinon elle monte au plafond, va en ligne droite et redescend ;
   3. autres circuits : une boîte de dérivation au plafond de chaque pièce qui a au moins deux points (boîte déjà posée et
      libre reprise) ; chaque point descend de sa boîte ; boîtes et points isolés reliés à la source par l'arbre le plus
      court, en ligne droite au plafond ;
   4. une ligne droite qui traverserait une zone interdite la contourne par ses angles ;
   5. un point qu'il n'a pas été possible de relier ainsi est raccordé par le moteur habituel (itineraire.js).
   Un seul départ du tableau par circuit. */
import { isNum } from './noyau.js';
import { SOCKETS } from './elecdonnees.js';
import { descenteMur } from './compositions.js';
import { DERIVATIONS, TRAVERSEE, ancrage, cheminCircuit, hauteurNiveau, hauteurSymbole, niveau, tableauDu } from './cheminement.js';
import { inPoly, raccorderCircuit } from './itineraire.js';
import { boiteExistante, placerBoite } from './boites.js';

const POSE = 'plafond';
const MARGE_ZONE = 15; // cm : contournement d'une zone interdite (estimé par Calque)
const d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const longueur = (pts) => { let s = 0; for (let i = 1; i < pts.length; i++) s += d2(pts[i - 1], pts[i]); return s; };

/* ---------------- ligne droite qui contourne les zones interdites ---------------- */
function coupe(p, q, a, b) {
  const o = (u, v, w) => (v.x - u.x) * (w.y - u.y) - (v.y - u.y) * (w.x - u.x);
  const d1 = o(p, q, a), d2_ = o(p, q, b), d3 = o(a, b, p), d4 = o(a, b, q);
  return ((d1 > 1e-9 && d2_ < -1e-9) || (d1 < -1e-9 && d2_ > 1e-9)) && ((d3 > 1e-9 && d4 < -1e-9) || (d3 < -1e-9 && d4 > 1e-9));
}
function traverse(p, q, z) {
  const n = z.length;
  for (let i = 0; i < n; i++) if (coupe(p, q, z[i], z[(i + 1) % n])) return true;
  return inPoly({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, z);
}
/* plus court chemin de a à b qui ne traverse aucune zone (graphe de visibilité entre les angles des zones, écartés) */
function droiteLibre(a, b, zones) {
  const Z = zones.map((z) => z.pts);
  const libre = (p, q) => !Z.some((z) => traverse(p, q, z));
  if (libre(a, b)) return [a, b];
  const coins = [];
  for (const z of Z) {
    const c = { x: z.reduce((s, p) => s + p.x, 0) / z.length, y: z.reduce((s, p) => s + p.y, 0) / z.length };
    for (const p of z) { const L = d2(p, c) || 1; const q = { x: p.x + ((p.x - c.x) / L) * MARGE_ZONE, y: p.y + ((p.y - c.y) / L) * MARGE_ZONE }; if (!Z.some((y) => inPoly(q, y))) coins.push(q); }
  }
  const N = [a, b, ...coins], dist = N.map(() => Infinity), prec = N.map(() => -1), fait = N.map(() => false);
  dist[0] = 0;
  for (;;) {
    let u = -1; for (let i = 0; i < N.length; i++) if (!fait[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
    if (u < 0 || u === 1) break;
    fait[u] = true;
    for (let v = 0; v < N.length; v++) if (!fait[v] && v !== u && libre(N[u], N[v])) { const dv = dist[u] + d2(N[u], N[v]); if (dv < dist[v]) { dist[v] = dv; prec[v] = u; } }
  }
  if (dist[1] === Infinity) return null;
  const out = []; for (let i = 1; i >= 0; i = prec[i]) out.unshift(N[i]);
  return out;
}

/* ---------------- liaison entre deux éléments ---------------- */
/* hauteur sous plafond du niveau et hauteur de pose d'un symbole (null : au plafond ou passage) */
function zPose(plan, e) { const h = hauteurSymbole(plan, e); return h && !h.libre && isNum(h.z) ? h.z : null; }
function descente(plan, e) { return DERIVATIONS.has(e.type) || e.type === TRAVERSEE ? null : descenteMur(plan, e); }
/* deux prises sur la même face du même mur, avec une couche de passage, à la même hauteur et sans ouverture entre elles */
function memeMur(plan, A, B, dA, dB) {
  if (!dA || !dB || dA.wall !== dB.wall || dA.cote !== dB.cote || dA.mode !== 'couche' || dB.mode !== 'couche') return false;
  const zA = zPose(plan, A), zB = zPose(plan, B);
  if (zA == null || zB == null || Math.abs(zA - zB) > 5) return false;
  const w = (plan.walls || []).find((x) => x.id === dA.wall); if (!w) return false;
  const na = (plan.nodes || []).find((n) => n.id === w.a), nb = (plan.nodes || []).find((n) => n.id === w.b); if (!na || !nb) return false;
  const L = d2(na, nb) || 1, ux = (nb.x - na.x) / L, uy = (nb.y - na.y) / L;
  const s = (p) => (p.x - na.x) * ux + (p.y - na.y) * uy, s0 = Math.min(s(dA), s(dB)), s1 = Math.max(s(dA), s(dB));
  return !(plan.openings || []).some((o) => o.wall === w.id && isNum(o.t) && isNum(o.w) && o.t + o.w / 2 > s0 && o.t - o.w / 2 < s1);
}
/* tracé et coût (longueur totale avec les verticales, cm) d'une gaine entre A et B (même niveau) */
function liaison(plan, A, B, zones) {
  const H = hauteurNiveau(niveau(plan, A.lv));
  const aA = ancrage(A), aB = ancrage(B), dA = descente(plan, A), dB = descente(plan, B);
  if (SOCKETS[A.type] && SOCKETS[B.type] && memeMur(plan, A, B, dA, dB)) {
    const pts = [aA, { x: dA.x, y: dA.y }, { x: dB.x, y: dB.y }, aB];
    return { pts, len: longueur(pts), cout: longueur(pts), pose: 'cloison', z: zPose(plan, A) };
  }
  const p = dA ? { x: dA.x, y: dA.y } : aA, q = dB ? { x: dB.x, y: dB.y } : aB;
  const milieu = droiteLibre(p, q, zones); if (!milieu) return null;
  const pts = [...(dA ? [aA] : []), ...milieu, ...(dB ? [aB] : [])];
  const vert = (e) => { const z = zPose(plan, e); return z == null ? 0 : Math.max(0, H - z); };
  const len = longueur(pts);
  return { pts, len, cout: len + vert(A) + vert(B), pose: POSE };
}

/* arbre le plus court (Prim) : racine = sources (le tableau ne sert qu'une fois), noeuds = éléments à relier */
function arbre(plan, sources, noeuds, zones, ajouter, utilise) {
  const relies = sources.slice(), reste = noeuds.slice(), rates = [];
  while (reste.length) {
    let best = null;
    for (const n of reste) for (const r of relies) {
      if (r.type === 'tableau' && utilise.has(r.id)) continue;
      const l = liaison(plan, r, n, zones);
      if (l && (!best || l.cout < best.l.cout)) best = { r, n, l };
    }
    if (!best) { rates.push(...reste); break; }
    if (best.r.type === 'tableau') utilise.add(best.r.id);
    ajouter(best.r, best.n, best.l);
    relies.push(best.n); reste.splice(reste.indexOf(best.n), 1);
  }
  return rates;
}

/* Cheminement chantier d'un circuit.
   plan : plan de travail de la version « chantier » (planEnVersion(plan, 'chantier')) ;
   opts.pieces(lv) → [{ nom, poly, loop }] ; opts.kind : type de gaine.
   Renvoie { cid, gaines: [{ lv, sys, pts, a, b, cid, len, pose, z?, kind? }], boites, reprises, echecs, raison?, mode }
   (même forme que raccorderEnBoites ; boîtes nouvelles désignées par « ~boite0 »…). */
function raccorderChantier(plan, cid, opts = {}) {
  const out = { cid, gaines: [], boites: [], reprises: [], echecs: [], mode: 'boites' };
  const T = tableauDu(plan);
  if (!T) { out.raison = 'Posez d’abord le tableau électrique sur le plan.'; return out; }
  const ch0 = cheminCircuit(plan, cid);
  const byId = new Map((plan.elec || []).map((e) => [e.id, e]));
  const reste = ch0.nonAtteints.map((id) => byId.get(id)).filter(Boolean);
  if (!reste.length) return out;
  const c = (plan.circuits || []).find((x) => x.id === cid) || {};
  const repiquage = c.kind === 'prises' || reste.every((e) => SOCKETS[e.type]);
  out.mode = repiquage ? 'repiquage' : 'boites';
  const tmp = Object.assign({}, plan, { ducts: (plan.ducts || []).slice(), elec: (plan.elec || []).slice() });
  const relies = new Set(ch0.points.filter((x) => x.dist != null).map((x) => x.id));
  let n = 0;
  const ajouter = (A, B, l) => {
    const g = { id: '~ch' + n++, lv: A.lv, sys: 'elec', pts: l.pts.map((p) => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 })), a: A.id, b: B.id, cid, len: l.len, pose: l.pose };
    if (isNum(l.z)) g.z = l.z;
    if (opts.kind) g.kind = opts.kind;
    tmp.ducts.push(g); out.gaines.push(g); relies.add(B.id);
  };
  const restants = [], utilise = new Set(); // le tableau ne sert qu'une fois (un seul départ par circuit)
  const sourcesDe = (lv) => tmp.elec.filter((e) => e.lv === lv && relies.has(e.id) && (e.cid === cid || DERIVATIONS.has(e.type) || e.type === TRAVERSEE || e.id === T.id));
  const zonesDe = (lv) => (plan.zones || []).filter((z) => z.lv === lv && Array.isArray(z.pts) && z.pts.length >= 3);
  /* niveau du tableau d'abord : l'étage repart ensuite du point raccordé le plus proche du passage */
  for (const lv of [...new Set(reste.map((e) => e.lv))].sort((a, b) => (a === T.lv ? -1 : b === T.lv ? 1 : 0))) {
    const zones = zonesDe(lv);
    const pts = reste.filter((e) => e.lv === lv);
    /* sources : le tableau, ou le passage relié au niveau du tableau ; plus les points déjà raccordés du circuit */
    let sources = sourcesDe(lv);
    if (lv === T.lv && !sources.some((e) => e.id === T.id)) sources.push(T);
    if (lv !== T.lv && !sources.length) {
      const passages = tmp.elec.filter((e) => e.lv === lv && e.type === TRAVERSEE && e.to && byId.get(e.to) && byId.get(e.to).lv === T.lv);
      const centre = { x: pts.reduce((s, e) => s + e.x, 0) / pts.length, y: pts.reduce((s, e) => s + e.y, 0) / pts.length };
      passages.sort((a, b) => d2(a, centre) - d2(b, centre));
      const P0 = passages[0];
      if (P0) {
        const J = byId.get(P0.to);
        if (!relies.has(J.id)) { const s0 = sourcesDe(T.lv); if (!s0.some((e) => e.id === T.id)) s0.push(T); arbre(tmp, s0, [J], zonesDe(T.lv), ajouter, utilise); }
        if (relies.has(J.id)) { relies.add(P0.id); sources = [P0]; }
      }
    }
    if (!sources.length) { restants.push(...pts); continue; }
    if (repiquage) { restants.push(...arbre(tmp, sources, pts, zones, ajouter, utilise)); continue; }
    /* boîtes de dérivation : une par pièce qui a au moins deux points */
    const pieces = ((opts.pieces && opts.pieces(lv)) || []).filter((p) => Array.isArray(p.poly) && p.poly.length >= 3);
    const parPiece = new Map(), seuls = [];
    for (const e of pts) {
      const a = ancrage(e), p = pieces.find((q) => inPoly(a, q.poly)) || pieces.find((q) => q.loop && inPoly(a, q.loop));
      if (!p) { seuls.push(e); continue; }
      if (!parPiece.has(p)) parPiece.set(p, []);
      parPiece.get(p).push(e);
    }
    const boites = [], membres = new Map();
    for (const [p, l] of parPiece) {
      if (l.length < 2) { seuls.push(...l); continue; }
      let b = boiteExistante(tmp, lv, p.poly, cid);
      if (b) { out.reprises.push(b.id); }
      else {
        const autres = tmp.elec.filter((e) => e.lv === lv && e.type !== TRAVERSEE).map((e) => ancrage(e));
        const pos = placerBoite(p.poly, l.map(ancrage), autres, zones);
        if (!pos) { seuls.push(...l); continue; }
        b = { id: '~boite' + out.boites.length, lv, type: 'derivation', x: pos.x, y: pos.y, rot: 0, h: null, piece: p.nom || '', n: l.length };
        out.boites.push(b); tmp.elec.push(b);
      }
      boites.push(b); membres.set(b.id, l);
    }
    /* boîtes et points isolés reliés à la source au plus court, puis chaque point à sa boîte */
    const ratesB = arbre(tmp, sources, [...boites, ...seuls], zones, ajouter, utilise);
    for (const b of boites) {
      if (ratesB.includes(b)) { restants.push(...membres.get(b.id)); continue; }
      for (const e of membres.get(b.id)) { const l = liaison(tmp, b, e, zones); if (l) ajouter(b, e, l); else restants.push(e); }
    }
    restants.push(...ratesB.filter((e) => !DERIVATIONS.has(e.type)));
  }
  /* boîte non reliée : pas proposée */
  const perdues = new Set(out.boites.filter((b) => !relies.has(b.id)).map((b) => b.id));
  out.boites = out.boites.filter((b) => !perdues.has(b.id));
  out.gaines = out.gaines.filter((g) => !perdues.has(g.a) && !perdues.has(g.b));
  out.reprises = out.reprises.filter((id) => relies.has(id));
  /* points restants : moteur habituel (itinéraire le long des murs), sinon signalés */
  const ids = new Set(restants.filter((e) => !relies.has(e.id)).map((e) => e.id));
  if (ids.size) {
    const r = raccorderCircuit(tmp, cid, { seulement: ids, pose: POSE, kind: opts.kind, depart: (x) => DERIVATIONS.has(x.type) });
    for (const g of r.gaines) out.gaines.push(Object.assign(g, { pose: g.pose || POSE }));
    out.echecs.push(...r.echecs);
  }
  for (const g of out.gaines) { delete g.id; if (!g.kind) delete g.kind; g.sys = 'elec'; }
  return out;
}

export { droiteLibre, raccorderChantier };
