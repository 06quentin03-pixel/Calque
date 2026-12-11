/* Calque — module « schemacablage » : SCHÉMA DE CÂBLAGE automatique de chaque circuit (demande du 11 décembre 2026).
   JavaScript pur, sans accès à l'écran : testable avec Node. Le plan n'est jamais modifié.

   Un folio par circuit. À gauche, le départ du tableau (disjoncteur du circuit, phase, neutre, terre ; commande et retour
   du télérupteur ou de la minuterie s'il y en a) ; puis, colonne par colonne, ce que la gaine dessert en suivant le
   cheminement CHANTIER (celui des câbles commandés) : boîtes de dérivation et appareils.
   Chaque conducteur est un fil de sa couleur usuelle (phase marron, neutre bleu, terre vert/jaune, retour orange, navettes
   violet…) ; dans une boîte de dérivation, les conducteurs qui se rejoignent sont raccordés sur une borne de connexion
   (bornes « X… » du schéma : elles apparaissent aussi dans la liste des borniers). Un appareil repiqué (prise) relie
   l'amont et l'aval sur ses propres bornes.
   Les conducteurs sont ceux du moteur de câblage (cablage.js) : phase, neutre, terre, retours, navettes, commande.
   Proposition de Calque, à vérifier (schéma usuel) : pas une validation réglementaire. */
import { LINK_TARGETS } from './elecdonnees.js';
import { ELEC_BY } from './symboles.js';
import { DERIVATIONS, cheminCircuit, planEnVersion, tableauDu } from './cheminement.js';
import { constructeur, nouveauFolio } from './schema.js';
import { SYM_BY, versMonde } from './schemasymboles.js';
import { branchesCircuit, compteurs } from './schemaauto.js';

const nomType = (t) => ((ELEC_BY.get(t) || {}).n || t);
const court = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const ROOT = '#T';

/* ---------------- arbre du circuit le long des gaines (version chantier) ---------------- */
function arbreGaines(plan, cid) {
  const T = tableauDu(plan); if (!T) return null;
  const E = new Map((plan.elec || []).map((e) => [e.id, e]));
  /* arêtes du chemin du circuit (le plus court, par les gaines) : arbre enraciné au tableau */
  const ch = cheminCircuit(plan, cid);
  const adj = new Map();
  for (const ed of ch.edges || []) { for (const [u, w] of [[ed.a, ed.b], [ed.b, ed.a]]) { if (!adj.has(u)) adj.set(u, []); adj.get(u).push(w); } }
  const src = 'e:' + T.id, sym = (n) => (n.startsWith('e:') ? n.slice(2) : null);
  /* parent de chaque symbole = symbole le plus proche en amont (les sommets des gaines sont transparents) */
  const parent = new Map([[T.id, null]]), ordre = [T.id], vu = new Set([src]), pile = [[src, T.id]];
  while (pile.length) {
    const [n, haut] = pile.shift();
    for (const w of adj.get(n) || []) {
      if (vu.has(w)) continue; vu.add(w);
      const id = sym(w); let h = haut;
      if (id && E.has(id) && !parent.has(id)) { parent.set(id, haut); ordre.push(id); h = id; }
      pile.push([w, h]);
    }
  }
  return { T, E, parent, ordre };
}

/* ---------------- conducteurs (réseaux) et bornes des appareils ---------------- */
/* renvoie { nets: [{ key, fn, nom, ends: [{ id, term }] }], devices: Map id → { sym: [{ t, rot, des }], terms: [{ key, sym, borne }] } } */
function reseaux(plan, c) {
  const { branches } = branchesCircuit(plan, c);
  const nets = new Map(), devices = new Map();
  const net = (key, fn, nom) => { if (!nets.has(key)) nets.set(key, { key, fn, nom, ends: [] }); return nets.get(key); };
  const bout = (key, fn, nom, id, term) => net(key, fn, nom).ends.push({ id, term });
  const dev = (e, t, extra) => { if (!devices.has(e.id)) devices.set(e.id, { e, syms: [], terms: [] }); const d = devices.get(e.id); d.syms.push(Object.assign({ t }, extra || {})); return d.syms.length - 1; };
  const term = (e, k, borne, key, fn, nom) => { devices.get(e.id).terms.push({ key, sym: k, borne }); bout(key, fn, nom, e.id, `${k}:${borne}`); };
  bout('L', 'L', 'Phase', ROOT, 'L'); bout('N', 'N', 'Neutre', ROOT, 'N');
  let g = 0, nav = 0, m = 0;
  for (const b of branches) {
    g++;
    if (b.k === 'prise') {
      const e = b.recs[0]; if (devices.has(e.id)) continue;
      const k = dev(e, 'prise_t');
      term(e, k, 0, 'L', 'L', 'Phase'); term(e, k, 1, 'N', 'N', 'Neutre'); term(e, k, 2, 'PE', 'PE', 'Terre');
      continue;
    }
    if (b.k === 'moteur') {
      const e = b.recs[0], k = dev(e, 'moteur1', { des: `Raccordement selon la notice — ${nomType(e.type)}` });
      if (b.cmds.length) {
        const kc = b.cmds[0], key = 'M' + (++m), j = devices.has(kc.id) ? null : dev(kc, 'inter', { des: 'commande (montée / descente selon la notice)' });
        if (j != null) term(kc, j, 0, 'L', 'L', 'Phase');
        if (j != null) term(kc, j, 1, key, 'M', 'Montée / descente');
        term(e, k, 0, key, 'M', 'Montée / descente');
      } else term(e, k, 0, 'L', 'L', 'Phase');
      term(e, k, 1, 'N', 'N', 'Neutre');
      continue;
    }
    if (b.k === 'recepteur') {
      for (const e of b.recs) {
        const t = LINK_TARGETS.has(e.type) ? 'lampe' : 'chauffage';
        const k = dev(e, t, t === 'chauffage' && !/rad|chauf|conv|plancher|seche_serv/.test(e.type) ? { des: `Raccordement selon la notice — ${nomType(e.type)}` } : null);
        term(e, k, 0, b.hc ? 'HC' : 'L', 'L', b.hc ? 'Sortie du contacteur jour/nuit' : 'Phase'); term(e, k, 1, 'N', 'N', 'Neutre');
        if (b.hc) bout('HC', 'L', 'Sortie du contacteur jour/nuit', ROOT, 'HC');
      }
      continue;
    }
    const R = 'R' + g;
    if (b.k === 'simple') {
      const kc = b.cmds[0];
      if (!devices.has(kc.id) || b.touche) { const k = dev(kc, 'inter', { des: b.touche ? `touche ${b.touche}` : '' }); term(kc, k, 0, 'L', 'L', 'Phase'); term(kc, k, 1, R, 'R', 'Retour de lampe'); }
    } else if (b.k === 'vv') {
      const ch = b.cmds;
      let prev = null;
      ch.forEach((kc, i) => {
        if (i === 0) { const k = dev(kc, 'vv', { rot: 180 }); term(kc, k, 0, 'L', 'L', 'Phase'); prev = { kc, k, b1: 1, b2: 2 }; return; }
        const a = 'NAV' + (++nav), bb = 'NAV' + (++nav);
        term(prev.kc, prev.k, prev.b1, a, 'NAV', 'Navette'); term(prev.kc, prev.k, prev.b2, bb, 'NAV', 'Navette');
        if (i === ch.length - 1) { const k = dev(kc, 'vv'); term(kc, k, 1, a, 'NAV', 'Navette'); term(kc, k, 2, bb, 'NAV', 'Navette'); term(kc, k, 0, R, 'R', 'Retour de lampe'); }
        else { const k = dev(kc, 'permut'); term(kc, k, 0, a, 'NAV', 'Navette'); term(kc, k, 1, bb, 'NAV', 'Navette'); prev = { kc, k, b1: 2, b2: 3 }; }
      });
    } else if (b.k === 'tl') {
      const C = 'CMD' + g;
      Object.assign(net(C, 'CMD', 'Commande du télérupteur'), { app: b.app, ret: R });
      for (const kc of b.cmds) { const k = dev(kc, 'bp_no'); term(kc, k, 0, 'L', 'L', 'Phase'); term(kc, k, 1, C, 'CMD', 'Commande du télérupteur'); }
      bout(C, 'CMD', 'Commande du télérupteur', ROOT, C);
      bout(R, 'R', 'Retour de lampe', ROOT, R);
    }
    for (const e of b.recs) { if (devices.has(e.id)) continue; const k = dev(e, 'lampe'); term(e, k, 0, R, 'R', 'Retour de lampe'); term(e, k, 1, 'N', 'N', 'Neutre'); }
  }
  if (nets.has('PE')) bout('PE', 'PE', 'Terre', ROOT, 'PE');
  return { nets: [...nets.values()].filter((n) => new Set(n.ends.map((x) => x.id)).size >= 2), devices, branches };
}

/* ---------------- dessin ---------------- */
const ACC = 5; // longueur du premier tronçon d'un fil depuis une borne (mm)
const Y0 = 52, YMAX = 240; // zone de dessin d'un folio (mm)
function schemaCablageCircuit(sch, plan, c, num, piece, R) {
  const A = arbreGaines(plan, c.id); if (!A) return null;
  const { nets, devices } = reseaux(plan, c);
  if (!devices.size) return null;
  const notes = [];
  /* noeuds dessinés : tableau, appareils du circuit et boîtes de dérivation ; les autres points traversés
     (passages entre étages, tableau divisionnaire, appareil d'un autre circuit) sont transparents */
  const garde = (id) => id === A.T.id || devices.has(id) || DERIVATIONS.has((A.E.get(id) || {}).type);
  const haut = (id) => { let p = A.parent.get(id); while (p != null && !garde(p)) p = A.parent.get(p); return p; };
  const utile = new Set([A.T.id]);
  for (const id of devices.keys()) { if (!A.parent.has(id)) continue; for (let x = id; x != null && !utile.has(x); x = haut(x)) utile.add(x); }
  const manquants = [...devices.keys()].filter((id) => !A.parent.has(id));
  if (manquants.length) notes.push(`${num} : ${manquants.length} appareil${manquants.length > 1 ? 's' : ''} non raccordé${manquants.length > 1 ? 's' : ''} par les gaines (cheminement chantier) : non dessiné${manquants.length > 1 ? 's' : ''}.`);
  const par = new Map();
  for (const id of utile) if (id !== A.T.id) par.set(id, haut(id));
  const enfants = new Map(); for (const [id, p] of par) { if (!enfants.has(p)) enfants.set(p, []); enfants.get(p).push(id); }
  for (const l of enfants.values()) l.sort((a, b) => (A.E.get(a).y - A.E.get(b).y) || (A.E.get(a).x - A.E.get(b).x));
  const prof = new Map([[A.T.id, 0]]); const pile = [A.T.id];
  while (pile.length) { const u = pile.pop(); for (const v of enfants.get(u) || []) { prof.set(v, prof.get(u) + 1); pile.push(v); } }
  const sousArbre = (id) => { const s = new Set([id]), q = [id]; while (q.length) for (const v of enfants.get(q.pop()) || []) { s.add(v); q.push(v); } return s; };
  const SOUS = new Map(); for (const id of par.keys()) SOUS.set(id, sousArbre(id));
  const vis = (id) => id === ROOT || (devices.has(id) && par.has(id));
  const actifs = nets.map((n) => Object.assign({}, n, { ends: n.ends.filter((x) => vis(x.id)) })).filter((n) => new Set(n.ends.map((x) => x.id)).size >= 2);
  /* bornes de connexion dans les boîtes : réseau dont les extrémités sont de plusieurs côtés de la boîte */
  const boites = [...par.keys()].filter((id) => DERIVATIONS.has(A.E.get(id).type));
  const bornesBoite = new Map(boites.map((b) => [b, []]));
  for (const n of actifs) {
    const ids = n.ends.map((x) => (x.id === ROOT ? A.T.id : x.id));
    for (const b of boites) {
      const cotes = new Set();
      for (const id of ids) { if (id === b) continue; const ch = (enfants.get(b) || []).find((v) => SOUS.get(v).has(id)); cotes.add(ch || 'amont'); }
      if (cotes.size >= 2) bornesBoite.get(b).push(n);
    }
  }
  /* télérupteurs et minuteries du circuit : conducteurs de commande et de retour dessinés depuis le tableau */
  const tls = actifs.filter((n) => n.fn === 'CMD' && n.ret && n.ends.some((x) => x.id === ROOT));
  /* contacteur jour/nuit (chauffe-eau…) : contact du contacteur au tableau, bobine par le contact heures creuses */
  const hcs = actifs.filter((n) => n.key === 'HC' && n.ends.some((x) => x.id === ROOT));
  const telerup = new Set(tls.flatMap((n) => [n.key, n.ret]).concat(hcs.map((n) => n.key)));
  const hauteur = (id) => {
    if (id === A.T.id) return 40;
    if (bornesBoite.has(id)) return Math.max(15, 10 * bornesBoite.get(id).length + 5);
    return 34;
  };
  const ECART = 10;
  const hSous = (id) => { const ch = enfants.get(id) || []; return Math.max(hauteur(id) + ECART, ch.reduce((s, v) => s + hSous(v), 0)); };
  /* groupes de départs du tableau : un folio tant que la hauteur tient, puis « suite » sur un autre folio.
     Un conducteur qui ne part pas du tableau (retour, navette) garde toutes ses extrémités sur le même folio. */
  const departs = enfants.get(A.T.id) || [];
  const chef = new Map(departs.map((v) => [v, v])), trouve = (v) => (chef.get(v) === v ? v : trouve(chef.get(v)));
  const departDe = (id) => departs.find((v) => SOUS.get(v).has(id));
  for (const n of actifs) {
    if (n.ends.some((x) => x.id === ROOT)) continue;
    const ds = [...new Set(n.ends.map((x) => departDe(x.id)).filter(Boolean))];
    for (let i = 1; i < ds.length; i++) chef.set(trouve(ds[i]), trouve(ds[0]));
  }
  const blocs = new Map(); for (const v of departs) { const r = trouve(v); if (!blocs.has(r)) blocs.set(r, []); blocs.get(r).push(v); }
  const groupes = []; let cur = [], hc = 0;
  const items = [];
  for (const bl of blocs.values()) { const h = bl.reduce((s0, v) => s0 + hSous(v), 0); if (h > YMAX - Y0) for (const v of bl) items.push([v]); else items.push(bl); }
  for (const bl of items) {
    const h = bl.reduce((s0, v) => s0 + hSous(v), 0);
    if (cur.length && hc + h > YMAX - Y0) { groupes.push(cur); cur = []; hc = 0; }
    cur.push(...bl); hc += h;
    if (h > YMAX - Y0) notes.push(`${num} : circuit très ramifié derrière une même boîte : le folio déborde, reprenez-le à la main.`);
  }
  if (cur.length) groupes.push(cur);
  const folios = [];
  const rq = R('Q');
  groupes.forEach((grp, gi) => folios.push(dessinerGroupe(grp, gi, groupes.length)));
  return { folios, notes };

  function dessinerGroupe(grp, gi, ng) {
    const dans = new Set([A.T.id]); for (const v of grp) for (const x of SOUS.get(v)) dans.add(x);
    const nets = actifs.map((n) => Object.assign({}, n, { ends: n.ends.filter((x) => x.id === ROOT || dans.has(x.id)) })).filter((n) => n.ends.some((x) => x.id !== ROOT) || (gi === 0 && (n.key === 'L' || n.key === 'N' || telerup.has(n.key)) && n.ends.length));
    const maxP = Math.max(1, ...[...dans].map((id) => prof.get(id)));
    const pos = new Map();
    let yCur = Y0;
    const placer = (id) => {
      const y0 = yCur, ch = id === A.T.id ? grp : (enfants.get(id) || []);
      if (!ch.length) yCur += hauteur(id) + ECART; else for (const v of ch) placer(v);
      pos.set(id, { y: id === A.T.id ? Y0 - 8 : y0, h: hauteur(id) });
      if (yCur < y0 + hauteur(id) + ECART) yCur = y0 + hauteur(id) + ECART;
    };
    placer(A.T.id);
    const dx = Math.max(32, Math.min(70, 360 / maxP));
    const xCol = (p) => (p === 0 ? 30 : 75 + (tls.length || hcs.length ? 40 : 0) + (p - 1) * dx);
    const suite = ng > 1 ? ` (${gi + 1}/${ng})` : '';
    const f = nouveauFolio(court(`Schéma de câblage — ${num} ${c.name || ''}`, 76 - suite.length) + suite, 'cablage'); f.auto = 'cablage';
    const { S, W, TX } = constructeur(f);
    TX(`Conducteurs de chaque gaine (cheminement chantier) ; dans les boîtes de dérivation, connexions sur des bornes. Proposition de Calque, à vérifier.`, 20, 22, { taille: 2.4, align: 'left' });
    const T = new Map(); let yyRoot = 0;
    const acces = (p, dir, k) => ({ x: p.x + (dir === 'd' ? k : dir === 'g' ? -k : 0), y: p.y + (dir === 'b' ? k : dir === 'h' ? -k : 0) });
    /* départ : disjoncteur du circuit (premier folio) ou phase et neutre repris du folio précédent */
    {
      const x = xCol(0), y = Y0 + 2;
      if (gi === 0) {
        S('pot', x, y - 15, { rot: 270, num: 'L' }); S('pot', x + 10, y - 15, { rot: 270, num: 'N' });
        W([x, y - 15], [x, y - 10]); W([x + 10, y - 15], [x + 10, y - 10]);
        S('disj2', x, y, { rep: rq, des: `${num} · ${c.cal || '?'} A · ${c.sec ? String(c.sec).replace('.', ',') + ' mm²' : 'section ?'}` });
        TX('Tableau', x - 8, y - 22, { taille: 2.6, gras: true, align: 'left' });
      } else TX(`Suite du départ ${rq} (${num}) : conducteurs repris par leurs étiquettes`, x - 8, y - 12, { taille: 2.4, align: 'left' });
      if (gi === 0) { T.set(`${A.T.id}|L`, { x, y: y + 10, dir: 'b', rang: 0 }); T.set(`${A.T.id}|N`, { x: x + 10, y: y + 10, dir: 'b', rang: 1 }); }
      let yy = y + 32;
      for (const n of nets) {
        if (n.key === 'L' || n.key === 'N' || telerup.has(n.key) || !n.ends.some((e) => e.id === ROOT)) continue;
        const lib = n.key === 'PE' ? 'PE' : n.fn === 'CMD' ? `${num}·CdeKL` : n.key === 'HC' ? `${num}·KM` : `${num}·RKL`;
        S('pot', x - 4, yy, { rot: 180, num: lib });
        T.set(`${A.T.id}|${n.key}`, { x: x - 4, y: yy, dir: 'd', rang: 0 }); yy += 10;
      }
      /* télérupteur ou minuterie (au tableau, premier folio) : contact L → retour des lampes, bobine commandée par les
         boutons-poussoirs, retour au neutre par étiquette posée sur la borne A2 */
      if (gi === 0) for (const n of tls) {
        const yb = yy + 3, xk = x + 22, xb = x + 45, kl = R(n.app === 'minuterie' ? 'KT' : 'KL');
        W([x, y + 10], [x, yb + 12], [xk, yb + 12], [xk, yb + 14]).fn = 'L';
        S('contact_no', xk, yb + 24, { rep: kl });
        S(n.app === 'minuterie' ? 'minuterie' : 'bobine_tl', xb, yb + 24, { rot: 180, rep: kl, des: n.app === 'minuterie' ? 'Minuterie (au tableau)' : 'Télérupteur (au tableau)' });
        S('pot', xb, yb + 14, { rot: 270, num: 'N' });
        T.set(`${A.T.id}|${n.ret}`, { x: xk, y: yb + 34, dir: 'b', rang: 0 });
        T.set(`${A.T.id}|${n.key}`, { x: xb, y: yb + 34, dir: 'b', rang: 1 });
        yy += 50;
      }
      if (gi === 0) for (const n of hcs) {
        const yb = yy + 3, xk = x + 22, xb = x + 45, km = R('KM');
        W([x, y + 10], [x, yb + 12], [xk, yb + 12], [xk, yb + 14]).fn = 'L';
        S('contact_no', xk, yb + 24, { rep: km });
        S('bobine_km', xb, yb + 24, { rot: 180, rep: km, des: 'Contacteur jour/nuit (au tableau)' });
        S('pot', xb, yb + 14, { rot: 270, num: 'N' });
        W([xb, yb + 34], [xb, yb + 40]);
        S('inter', xb, yb + 50, { rep: R('S'), des: 'Contact heures creuses du compteur' });
        S('pot', xb, yb + 60, { rot: 90, num: 'L' });
        T.set(`${A.T.id}|${n.key}`, { x: xk, y: yb + 34, dir: 'b', rang: 0 });
        yy += 78;
      }
      yyRoot = yy;
    }
    /* appareils et boîtes */
    for (const id of dans) {
      if (id === A.T.id) continue;
      const p = pos.get(id), x = xCol(prof.get(id)), e = A.E.get(id);
      if (bornesBoite.has(id)) {
        const ns = bornesBoite.get(id).filter((n) => nets.some((m) => m.key === n.key)), rep = R('X');
        ns.forEach((n, i) => {
          const yb = p.y + 5 + 10 * i;
          S('borne', x, yb, { rot: 90, rep, num: ['NAV', 'R', 'CMD', 'M'].includes(n.fn) ? n.key : n.fn, des: i === 0 ? court(`Boîte de dérivation${piece(e) ? ' — ' + piece(e) : ''}`, 40) : undefined });
          T.set(`${id}|${n.key}`, { x: x - 5, y: yb, dir: 'g', rang: 0, aval: { x: x + 5, y: yb, dir: 'd', rang: 0 } });
        });
        if (!ns.length) TX(court(`Boîte${piece(e) ? ' — ' + piece(e) : ''} (aucun raccordement)`, 40), x, p.y + 5, { taille: 2.2 });
        continue;
      }
      const d = devices.get(id); if (!d) continue;
      d.syms.forEach((sy, k) => {
        const xs = x + 18 * k, ys = p.y + 17;
        const s = S(sy.t, xs, ys, { rot: sy.rot || 0, rep: R(SYM_BY.get(sy.t).pre || 'E'), des: court((/notice/.test(sy.des || '') ? [sy.des, piece(e)] : [piece(e), sy.des || nomType(e.type)]).filter(Boolean).join(' · '), /notice/.test(sy.des || '') ? 60 : 40) });
        const pts = SYM_BY.get(sy.t).bornes.map((b) => versMonde(s, b.x, b.y));
        const dirs = pts.map((q) => (q.y < ys ? 'h' : 'b'));
        const xmax = Math.max(...pts.map((q) => q.x));
        for (const t of d.terms.filter((t) => t.sym === k)) {
          const q = pts[t.borne], dir = dirs[t.borne];
          const memes = pts.map((r, i) => ({ r, i })).filter((o) => dirs[o.i] === dir).sort((a, b) => a.r.x - b.r.x);
          T.set(`${id}|${t.key}`, { x: q.x, y: q.y, dir, rang: memes.findIndex((o) => o.i === t.borne), xmax });
        }
      });
    }
    /* fils : chaque point de raccordement (appareil, borne de boîte) vers le plus proche en amont sur le même conducteur ;
       points sans amont commun (pas de boîte entre eux) : reliés l'un à l'autre ; conducteur partagé avec un autre folio :
       étiquette « C2·R1 » (les étiquettes de même nom sont reliées) */
    let k0 = 0;
    const fil = (u, id, n, decal) => {
      const a0 = T.get(`${u}|${n.key}`), b0 = T.get(`${id}|${n.key}`);
      if (!a0 || !b0) return;
      const a = a0.aval || a0;
      const pa = acces(a, a.dir, ACC * (a.rang + 1)), pb = acces(b0, b0.dir, ACC * (b0.rang + 1));
      const xc = xCol(Math.min(prof.get(id), u === A.T.id ? 99 : prof.get(u) + 1)) - 14 - decal;
      const w = W([a.x, a.y], [pa.x, pa.y], [xc, pa.y], [xc, pb.y], [pb.x, pb.y], [b0.x, b0.y]);
      if (FN_DESSIN.has(n.fn)) w.fn = n.fn;
    };
    for (const n of nets) {
      const ici = (id) => id === ROOT ? T.has(`${A.T.id}|${n.key}`) : dans.has(id);
      const pointsDe = new Set(n.ends.filter((x) => ici(x.id)).map((x) => (x.id === ROOT ? A.T.id : x.id)));
      for (const b of boites) if (dans.has(b) && bornesBoite.get(b).some((m) => m.key === n.key)) pointsDe.add(b);
      /* étiquette de suite seulement pour la phase et le neutre après le disjoncteur et les conducteurs sans départ au tableau
         (terre, commande et retour du télérupteur ont leur étiquette de départ sur chaque folio) */
      const parTableau = n.key !== 'L' && n.key !== 'N' && !telerup.has(n.key) && n.ends.some((x) => x.id === ROOT);
      const ailleurs = !parTableau && (actifs.find((m) => m.key === n.key) || n).ends.some((x) => !ici(x.id));
      const decal = 3 + 2.2 * (k0++ % 8);
      const orph = [];
      for (const id of [...pointsDe].sort((a, b) => pos.get(a).y - pos.get(b).y)) {
        if (id === A.T.id) continue;
        let u = par.get(id); while (u != null && !pointsDe.has(u)) u = par.get(u);
        if (u == null) { if (orph.length) fil(orph[orph.length - 1], id, n, decal); orph.push(id); continue; }
        fil(u, id, n, decal);
      }
      if (ailleurs) {
        const an = orph[0] || [...pointsDe].find((id) => id !== A.T.id) || (pointsDe.has(A.T.id) ? A.T.id : null);
        const b0 = an && T.get(`${an}|${n.key}`);
        if (b0) {
          const lib = `${num}·${n.key}`;
          let w;
          if (an === A.T.id) { /* au départ : étiquette sous les autres, à gauche du disjoncteur */
            const xp = xCol(0) - 4; S('pot', xp, yyRoot, { rot: 180, num: lib });
            w = W([b0.x, b0.y], [b0.x, yyRoot], [xp, yyRoot]); yyRoot += 10;
          } else if (b0.aval) { const q = b0.aval; S('pot', q.x + 6, q.y, { rot: 0, num: lib }); w = W([q.x, q.y], [q.x + 6, q.y]); }
          else { /* sur un appareil : à droite de toutes ses bornes (jamais sur le fil d'une autre borne) */
            const pb = acces(b0, b0.dir, ACC * (b0.rang + 1)), xp = b0.xmax + 8;
            S('pot', xp, pb.y, { rot: 0, num: lib }); w = W([b0.x, b0.y], [pb.x, pb.y], [xp, pb.y]);
          }
          if (FN_DESSIN.has(n.fn)) w.fn = n.fn;
        }
      }
    }
    const vus = [...new Set(nets.map((n) => n.fn))];
    TX('Conducteurs : ' + vus.map((x) => `${x} ${LEG[x] || ''}`.trim()).join(' · ') + '. Neutre bleu clair et terre vert/jaune : couleurs obligatoires ; les autres sont usuelles.', 20, 250, { taille: 2.4, align: 'left' });
    return f;
  }
}
const FN_DESSIN = new Set(['L', 'N', 'PE', 'R', 'NAV', 'CMD', 'M']);
const LEG = { L: 'phase', N: 'neutre', PE: 'terre', R: 'retour de lampe', NAV: 'navette', CMD: 'commande télérupteur', M: 'montée / descente' };

/* Schéma de câblage de tous les circuits : un folio par circuit raccordé (cheminement chantier).
   Renvoie { folios, notes, circuits } ; sch n'est pas modifié. */
function schemaCablage(sch, plan0, libelles = {}) {
  const plan = planEnVersion(plan0, 'chantier');
  const nums = libelles.reperes || new Map((plan.circuits || []).map((c, i) => [c.id, 'C' + (i + 1)]));
  const piece = libelles.piece || (() => '');
  const R = compteurs(sch, 'cablage');
  let nc = 0;
  const folios = [], notes = [];
  if (!tableauDu(plan)) return { folios, notes: ['Posez d’abord le tableau électrique sur le plan.'], circuits: 0 };
  for (const c of (plan.circuits || []).filter((x) => !libelles.seulement || libelles.seulement.has(x.id))) {
    const r = schemaCablageCircuit(sch, plan, c, nums.get(c.id) || '', piece, R);
    if (!r) continue;
    folios.push(...r.folios); notes.push(...r.notes); if (r.folios.length) nc++;
  }
  if (!folios.length) notes.push('Aucun circuit raccordé par les gaines : utilisez « Raccorder » (onglet Cheminements) avant le schéma de câblage.');
  return { folios, notes, circuits: nc };
}

export { arbreGaines, reseaux, schemaCablage };
