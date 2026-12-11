// Plan d'exemple : il doit montrer chaque fonction de Calque (règle du projet, voir CLAUDE.md).
// À compléter à chaque nouvelle fonctionnalité. Lancer :  node --test tests/exemple.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fresh, boot, wait } from './outils.mjs';

test('plan d’exemple : toutes les fonctions y sont (phases 1 à 7, DXF, quantitatif), l’atelier est entièrement raccordé', async () => {
  const { ctx, page, errors } = await fresh();
  await boot(page);
  const r = await page.evaluate(async () => {
    const N = await import('./js/noyau.js'), CH = await import('./js/cheminement.js'), U = await import('./js/reglesui.js'), M = await import('./js/materiel.js');
    const D = await import('./js/documents.js'), Ui = await import('./js/dossierui.js'), I = await import('./js/itineraire.js');
    const P = N.P;
    const non = [];
    for (const c of P.circuits) for (const id of CH.cheminCircuit(P, c.id).nonAtteints) { const e = P.elec.find((q) => q.id === id); if (e.x > 1100) non.push(e.type); }
    const o = Ui.optionsDossier({ chap: D.CHAPITRES.map((c) => c.id), fmt: 'A4', fmtSch: 'A4' });
    const dos = await D.dossierPDF(P, o);
    const rap = U.rapportDuPlan();
    return {
      name: P.name, v: P.v, levels: P.levels.length,
      rooms: P.rooms.map((x) => x.name), opening: [...new Set(P.openings.map((x) => x.kind))],
      comps: P.comps.length, compUsed: P.items.filter((x) => x.comp).length, art: P.elec.filter((e) => e.art).length,
      types: [...new Set(P.elec.map((e) => e.type))], links: P.links.length,
      circuits: P.circuits.length, rcds: P.rcds.length, calc: P.circuits.filter((c) => c.calc).length, tri: P.circuits.filter((c) => c.calc && c.calc.phase === 'tri').length,
      install: P.install,
      kinds: [...new Set(P.ducts.filter((d) => d.sys === 'elec').map((d) => d.kind))], poses: [...new Set(P.ducts.filter((d) => d.sys === 'elec').map((d) => d.pose))],
      vmc: P.ducts.filter((d) => d.sys === 'vmc').length, twins: P.elec.filter((e) => e.type === 'traversee' && e.to).length, zones: P.zones.length,
      conflits: I.conflitsPlan(P).length, materiel: M.listeMateriel(P).lignes.length,
      etudes: P.etudes.filter((e) => e.E && e.lums.length).length, lum: P.elec.filter((e) => e.lum).length,
      doc: P.doc, non, pages: dos.pages, chap: dos.chapitres.length,
      rap: { total: rap.synthese.total, global: rap.global, cq: rap.resultats.filter((x) => x.id.startsWith('cq_')).length },
      chiff: P.chiffrage, qt: await (async () => { const Q = await import('./js/quantitatif.js'), QU = await import('./js/quantitatifui.js'); const q = QU.quantitatifDuPlan(), c = Q.chiffrer(q, P.chiffrage); return { n: q.lignes.length, cats: [...new Set(q.lignes.map((l) => l.cat))], pieces: q.parPiece.map((g) => g.piece), circ: q.parCircuit.length, chiffrees: c.chiffrees, complet: c.complet, ht: c.totalHT, ttc: c.totalTTC, mo: c.mainOeuvre }; })(),
      dxf: (await import('./js/export.js')).composeDXF({ lv: 'all', dims: true, names: true, areas: true, furn: true, elec: true, unit: 'cm' }).bilan,
      groupe: (await import('./js/multi.js')).dansRect({ a: { x: -1e6, y: -1e6 }, b: { x: 1e6, y: 1e6 } }).reduce((m, r) => { m[r.t] = (m[r.t] || 0) + 1; return m; }, {}),
      relu: await (async () => { const E = await import('./js/export.js'), I = await import('./js/dxfimport.js'); const R = I.lireDxf(E.composeDXF({ lv: 'all', dims: true, names: true, areas: true, furn: true, elec: true, unit: 'cm' }).texte); const em = I.empriseDxf(R, null); return { unite: R.unite, traits: R.traits.length, textes: R.textes.length, larg: em.x1 - em.x0 }; })(),
      auto: await (async () => { const It = await import('./js/itineraire.js'); const q = JSON.parse(JSON.stringify(P)); q.ducts = q.ducts.filter((d) => d.sys !== 'elec'); const c = q.circuits.find((x) => q.elec.filter((e) => e.cid === x.id && e.lv === 'L0').length >= 4); const r = It.raccorderCircuit(q, c.id, {}); return { gaines: r.gaines.length, echecs: r.echecs.length, points: q.elec.filter((e) => e.cid === c.id).length }; })(),
      assistant: await (async () => { const a = (await import('./js/assistantui.js')).avancementDuPlan(); return { n: a.etapes.length, faites: a.faites, suivante: a.suivante, etats: Object.fromEntries(a.etapes.map((e) => [e.id, e.etat])) }; })(),
      equip: await (async () => { const G = await import('./js/geometrie.js'), E = await import('./js/equipement.js'); const m = []; for (const L of P.levels) for (const r of G.geo(L.id).rooms) if (r.label) { const q = E.equiperPiece(P, { lv: L.id, nom: r.label.name, poly: r.poly, loop: r.loop, aire: r.area / 1e4, ext: N.horsHabitation(r.label) }); if (q.poses.length) m.push(r.label.name + (q.poses.some((x) => x.pour) ? ' : ' + q.poses.map((x) => x.type).join(',') : '')); } return m; })(),
      v15: { escQ: P.items.some((x) => x.type === 'esc_quart'), balcon: P.rooms.some((x) => x.ext === 'balcon' && x.lv === 'L1'), vide: P.rooms.some((x) => x.sol === 'vide'),
        colonne: P.elec.filter((x) => x.type === 'traversee' && x.col && x.tab).map((x) => x.lv).sort(), parColonne: P.ducts.filter((d) => d.sys === 'elec' && P.elec.some((x) => x.col && (x.id === d.a || x.id === d.b))).length,
        conds: P.ducts.filter((d) => d.conds).map((d) => Object.values(d.conds)[0].t).sort(), gc: P.walls.filter((w) => w.lv === 'L1' && w.h === 100).length },
      chapQt: dos.chapitres.some((c) => c.id === 'quantitatif'),
      ch: P.chantier, chap7: dos.chapitres.some((c) => c.id === 'chantier'),
      va: P.variantes && { n: P.variantes.liste.length, gammes: P.variantes.liste.map((e) => e.gamme), principale: P.variantes.principale === P.variantes.active, data: P.variantes.liste.filter((e) => e.data).length }, chapVar: dos.chapitres.some((c) => c.id === 'variantes'),
    };
  });
  assert.equal(r.name, 'Exemple : maison et atelier');
  assert.equal(r.v, 22);
  // dessin (phase 1-2) : 2 niveaux, pièces nommées, portes, fenêtres, ouvertures
  assert.equal(r.levels, 2);
  for (const n of ['Séjour', 'Atelier', 'Local technique', 'Bureau d’atelier', 'Open space', 'Salle de réunion']) assert.ok(r.rooms.includes(n), n);
  for (const k of ['door', 'window', 'gap']) assert.ok(r.opening.includes(k), k);
  // bibliothèque (phase 2) : composants personnalisés posés, articles de la bibliothèque technique
  assert.ok(r.comps >= 3 && r.compUsed >= 6); assert.ok(r.art >= 5);
  // électricité (phase 3) : triphasé, ks, réserve, données de calcul, liaisons
  for (const t of ['tableau', 'tab_div', 'pc_tri', 'reglette', 'dalle_led', 'borne_ve', 'baes', 'arret_urg', 'traversee']) assert.ok(r.types.includes(t), t);
  assert.equal(r.install.reseau, 'tri'); assert.equal(r.install.ks.st, 'saisie'); assert.equal(r.install.reserve.st, 'saisie');
  assert.ok(r.circuits >= 30 && r.rcds >= 4 && r.calc >= 5 && r.tri >= 3 && r.links >= 20);
  // cheminements (phase 4) : tous les types et toutes les poses, passage entre étages, zone interdite, conflits, matériel
  for (const k of ['icta', 'irl', 'goulotte', 'cdc']) assert.ok(r.kinds.includes(k), k);
  for (const p of ['sol', 'plafond', 'hauteur']) assert.ok(r.poses.includes(p), p);
  assert.ok(r.vmc >= 4); assert.equal(r.twins, 4, 'passage de la mezzanine + passage du local technique (goulotte puis laine de verre)'); assert.ok(r.zones >= 1); assert.ok(r.conflits >= 1); assert.ok(r.materiel >= 4);
  assert.deepEqual(r.non, [], 'chaque symbole de l’atelier est raccordé au tableau par les gaines');
  // éclairage (phase 5) : études avec éclairement visé et luminaires dont le flux est saisi
  assert.ok(r.etudes >= 3 && r.lum >= 20);
  // documents et règles (phase 6) : cartouche, indice A, dossier complet, rapport
  assert.equal(r.doc.revisions[0].i, 'A'); assert.ok(r.doc.client && r.doc.affaire);
  assert.equal(r.chap, 14); assert.ok(r.pages >= 25, `${r.pages} pages`);
  assert.ok(r.rap.total > 300 && r.rap.cq > 50); assert.notEqual(r.rap.global, 'conforme');
  // chantier (phase 7) : cases « posé » (appareils et circuits), réserves aux trois statuts avec échéance, photos à prendre
  // (aucune photo inventée), annotations, historique ; chapitre « Suivi de chantier » du dossier
  assert.ok(Object.keys(r.ch.poses.app).length >= 20 && Object.keys(r.ch.poses.circ).length >= 3);
  for (const st of ['ouverte', 'en_cours', 'levee']) assert.ok(r.ch.reserves.some((x) => x.statut === st), st);
  assert.ok(r.ch.reserves.some((x) => x.echeance) && r.ch.reserves.every((x) => /^Exemple/.test(x.titre)));
  assert.ok(r.ch.photos.length >= 2 && r.ch.photos.every((f) => f.aFaire), 'photos à prendre seulement');
  assert.ok(r.ch.notes.length >= 2 && r.ch.journal.length >= 5); assert.ok(r.chap7);
  // variantes (phase 7) : standard (principale, affichée), économique, haut de gamme ; chapitre de comparaison
  assert.equal(r.va.n, 3); assert.deepEqual(r.va.gammes, ['std', 'eco', 'haut']); assert.ok(r.va.principale); assert.equal(r.va.data, 2); assert.ok(r.chapVar);
  // outil « Groupe » : tous les types d'objets sélectionnables sont présents sur le niveau affiché
  for (const t of ['elec', 'item', 'duct', 'wall']) assert.ok(r.groupe[t] > 3, 'groupe ' + t);
  // export DXF : chaque calque du fichier est rempli par le plan d'exemple
  for (const n of ['PIECES', 'ESCALIERS', 'MOBILIER', 'MURS', 'OUVERTURES', 'ELEC_CHEMINEMENTS', 'ELEC_LIAISONS', 'ELEC_APPAREILS', 'COTES', 'TEXTES']) assert.ok(r.dxf.calques[n] > 0, 'DXF ' + n);
  // raccordement automatique : sur une copie de l'exemple sans ses gaines, un circuit est entièrement raccordé par des gaines proposées
  assert.ok(r.auto.gaines >= r.auto.points && r.auto.echecs === 0, JSON.stringify(r.auto));
  // assistant : le plan d'exemple montre des étapes faites, à faire et à surveiller (réserves ouvertes, chiffrage partiel)
  assert.ok(r.assistant.n >= 9 && r.assistant.faites >= 4 && r.assistant.suivante); assert.equal(r.assistant.etats.chiffrage, 'afaire'); assert.equal(r.assistant.etats.chantier, 'attention');
  // équipement minimal : deux pièces de l'exemple montrent ce qui manque, à poser depuis leur inspecteur : le local technique,
  // et la cuisine, où le four intégré sous la plaque attend sa prise spécialisée (demande du 15 novembre 2026) ;
  // demande du 16 novembre 2026 : la hotte de la cuisine et le sèche-serviettes de la salle de bain attendent leur raccordement
  assert.deepEqual(r.equip, ['Cuisine : pc_hotte,pc_four', 'Salle de bain : sortie_rad', 'Local technique']);
  // demandes du 13 novembre 2026 (v15) : escalier en L, balcon de l'étage seul, vide sur entrée, colonne du tableau utilisée, conducteurs choisis
  assert.ok(r.v15.escQ && r.v15.balcon && r.v15.vide, JSON.stringify(r.v15));
  assert.deepEqual(r.v15.colonne, ['L0', 'L1']); assert.ok(r.v15.parColonne >= 1, 'gaines de l’étage raccordées à la colonne');
  assert.deepEqual(r.v15.conds, ['h07vu', 'r2v']); assert.ok(r.v15.gc >= 7, 'garde-corps du balcon et du vide');
  // import DXF : le fichier exporté du plan d'exemple se relit (unité centimètres, même emprise à quelques cm près)
  assert.equal(r.relu.unite, 5); assert.ok(r.relu.traits > 1000 && r.relu.textes > 100 && r.relu.larg > 7000 && r.relu.larg < 8500, JSON.stringify(r.relu));
  // quantitatif et chiffrage : toutes les catégories, par pièce et par circuit ; prix d'exemple fictifs « saisie » avec origine,
  // total partiel (des lignes restent non chiffrées) ; disjoncteur d'abonné triphasé
  for (const c of ['Appareillage', 'Protections', 'Cheminements', 'Conducteurs', 'Boîtes']) assert.ok(r.qt.cats.includes(c), c);
  assert.ok(r.qt.pieces.includes('Atelier') && r.qt.pieces.includes('Séjour') && r.qt.circ === r.circuits);
  assert.ok(Object.values(r.chiff.prix).every((x) => x.st === 'saisie' && /fictive/.test(x.src)));
  assert.ok(r.qt.chiffrees === Object.keys(r.chiff.prix).length && r.qt.chiffrees >= 10 && r.qt.complet === false && r.qt.ht > 0 && r.qt.ttc > r.qt.ht && r.qt.mo > 0); assert.ok(r.chapQt);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('plan d’exemple : module « Plans électriques » (calques, vue enregistrée, circuits v12, câblage, nomenclature, exports)', async () => {
  const { ctx, page, errors } = await fresh();
  await boot(page);
  await page.evaluate(async () => { const S = await import('./js/stockage.js'); await S.openSample(); });
  await wait(page, 800);
  const r = await page.evaluate(async () => {
    const N = await import('./js/noyau.js'), C = await import('./js/cablage.js'), K = await import('./js/calques.js'), E = await import('./js/export.js');
    const El = await import('./js/electricite.js'), No = await import('./js/nomenclature.js'), U = await import('./js/reglesui.js');
    const P = N.P, R = C.cablagePlan(P), cabs = [...R.circuits.values()];
    const fns = new Set(); for (const c of cabs) for (const f of Object.keys(c.longueurs)) fns.add(f);
    const des = new Set(); for (const c of cabs) for (const t of c.troncons) des.add(t.des);
    const svg = K.avecVue('cablage', () => E.composeSVG({ lv: 'all', dims: true, names: true, areas: true, furn: true, elec: true, vue: 'cablage' }));
    const rap = U.rapportDuPlan();
    return { vmc: P.ducts.filter((d) => K.calqueDeGaine(d) === 'vmc').length, v: P.v, calques: P.calques, vues: P.vues.map((v) => ({ nom: v.nom, circs: (v.circs || []).length })),
      col: P.circuits.filter((c) => c.col).length, courbes: [...new Set(P.circuits.map((c) => c.courbe))], conds: [...new Set(P.circuits.map((c) => c.cond).filter(Boolean))],
      tele: P.circuits.some((c) => c.ctrl === 'telerupteur'), sc: P.elec.filter((e) => e.sc).length, fns: [...fns], des: [...des],
      nom: No.nomenclatureTableau(P, El.circNumbers(), El.rcdNumbers(), El.panelLayout()).lignes.length, svg: svg.n,
      cablageRegles: rap.resultats.filter((x) => x.id.startsWith('cb_')).length, global: rap.global, vueOk: K.appliquerVue('vu-ex-atelier'),
      demandes: await (async () => { const CH = await import('./js/cheminement.js'); const g = P.ducts.find((d) => d.pose === 'cloison'), sr = P.elec.find((e) => e.type === 'sortie_rad');
        return { cloison: !!g && g.z === 20, mur: P.elec.some((e) => e.type === 'derivation_mur'), sortie: !!sr && sr.p > 0 && !!sr.cid, raccordee: !!sr && CH.cheminCircuit(P, sr.cid).points.find((x) => x.id === sr.id).dist != null }; })() };
  });
  assert.equal(r.v, 22);
  assert.deepEqual(Object.keys(r.calques).sort(), ['cotations', 'faibles', 'mobilier']);
  assert.ok(r.vmc >= 3, 'gaines de VMC dans leur calque');
  assert.equal(r.vues.length, 1); assert.ok(r.vues[0].circs >= 1); assert.equal(r.vueOk, true);
  assert.ok(r.col >= 1); assert.deepEqual(r.courbes.sort(), ['C', 'D']); assert.deepEqual(r.conds.sort(), ['h07vu', 'r2v']);
  assert.ok(r.tele); assert.ok(r.sc >= 2);
  /* moteur de câblage : phase, neutre, terre, retours, navettes, commande du télérupteur, fil pilote, triphasé */
  for (const f of ['L', 'N', 'PE', 'R', 'NAV', 'CMD', 'FP', 'L1', 'L2', 'L3']) assert.ok(r.fns.includes(f), 'conducteur ' + f);
  for (const d of ['3G1,5', '3G2,5', '5G2,5']) assert.ok(r.des.includes(d), d);
  assert.ok(r.nom >= 8); assert.ok(r.svg > 500);
  assert.ok(r.cablageRegles >= 1, 'contrôles de câblage dans le rapport');
  /* demandes du 13 novembre : gaine dans la cloison, boîte de dérivation murale, sortie de câble radiateur raccordée */
  assert.deepEqual(r.demandes, { cloison: true, mur: true, sortie: true, raccordee: true });
  /* demande du 14 novembre (format v16) : murs, cloisons, plancher et plafonds composés ; gaine logée dans la laine de verre */
  const cp = await page.evaluate(async () => { const N = await import('./js/noyau.js'), K = await import('./js/compositions.js'); const P = N.P;
    const g = P.ducts.find((d) => d.pose === 'cloison');
    return { murs: P.walls.filter((w) => w.kind === 'mur' && w.couches).length, cloisons: P.walls.filter((w) => w.kind === 'cloison' && w.couches).length,
      mats: [...new Set(P.walls.flatMap((w) => (w.couches || []).map((c) => c.m)))].sort(), epOk: P.walls.every((w) => !w.couches || Math.abs(K.epaisseur(w.couches) - w.th) < 0.01),
      sol: !!K.compoNiveau(P.levels[0], 'sol'), plafonds: P.levels.filter((l) => K.compoNiveau(l, 'plafond')).length, exemple: P.walls.filter((w) => w.couches).every((w) => /exemple/.test(w.cn)),
      loge: K.logementGaine(P, g).map((x) => x.statut),
      /* plaque hydrofuge côté salle de bain, tronçon par tronçon : un tronçon voisin aligné garde la plaque ordinaire */
      hydro: P.walls.filter((w) => (w.couches || []).some((c) => c.m === 'plaque_h')).map((w) => K.tronconsDuMur(P, w, false).some((x) => x.couches && !x.couches.some((c) => c.m === 'plaque_h'))) }; });
  assert.ok(cp.murs >= 10 && cp.cloisons >= 8, JSON.stringify(cp));
  for (const m of ['plaque', 'laine_verre', 'brique', 'parpaing', 'vide_tech', 'brique_platriere']) assert.ok(cp.mats.includes(m), m);
  assert.ok(cp.epOk, 'épaisseur des murs = somme des couches'); assert.ok(cp.exemple, 'compositions marquées « exemple »');
  assert.ok(cp.sol); assert.equal(cp.plafonds, 2);
  assert.deepEqual(cp.loge, ['ok'], 'gaine du local technique logée dans la laine de verre');
  assert.ok(cp.hydro.length >= 1, 'cloisons de la salle de bain en plaque hydrofuge');
  assert.ok(cp.hydro.some((x) => x), 'un tronçon voisin aligné garde sa composition (composition par tronçon)');
  /* suite du 14 novembre (format v17) : gaine dans la laine du faux plafond, déperditions des pièces de la maison */
  const th = await page.evaluate(async () => { const N = await import('./js/noyau.js'), K = await import('./js/compositions.js'), T = await import('./js/thermique.js'), G = await import('./js/geometrie.js');
    const P = N.P, gp = P.ducts.find((d) => d.couche);
    const toutes = new Map(P.levels.map((l) => [l.id, G.geo(l.id).rooms]));
    const ch = toutes.get('L0').find((r) => r.label && r.label.name === 'Chambre');
    const D = T.deperditionsPiece(P, ch, { toutes, pieces: toutes.get('L0') });
    const B = T.bilanThermique(P, 'L0', { toutes, te: T.tExt(P) });
    return { couche: gp && gp.couche, loge: gp && K.logementGaine(P, gp)[0].msg, te: P.install.text.v, uw: P.openings.filter((o) => o.uw).length,
      sdb: (P.rooms.find((r) => r.name === 'Salle de bain') || {}).ti, nc: P.rooms.some((r) => r.nc), total: D.total, pose: T.chauffagePose(P, ch).p, n: B.lignes.length };
  });
  assert.equal(th.couche, 'laine_verre'); assert.match(th.loge, /Laine de verre/);
  assert.equal(th.te, -7); assert.ok(th.uw >= 3); assert.equal(th.sdb, 22); assert.ok(th.nc);
  assert.ok(th.total > 300 && th.total < 5000, 'déperdition de la chambre : ' + th.total); assert.equal(th.pose, 1000); assert.ok(th.n >= 6);
  /* électroménager intégré (format v18, 15 novembre 2026) : four sous la plaque, micro-ondes dans la colonne, lave-vaisselle
     sous un plan de travail ; radiateur du séjour raccordé par une sortie de câble de la puissance conseillée */
  const ig = await page.evaluate(async () => { const N = await import('./js/noyau.js'), G = await import('./js/geometrie.js'), T = await import('./js/thermique.js'), E = await import('./js/equipement.js');
    const P = N.P, by = new Map(P.items.map((x) => [x.id, x]));
    const integ = P.items.filter((x) => x.dans).map((x) => `${x.type}>${by.get(x.dans).type}`).sort();
    const rad = P.items.find((x) => x.type === 'radiateur'), toutes = new Map(P.levels.map((l) => [l.id, G.geo(l.id).rooms]));
    const r = toutes.get('L0').find((q) => q.label && N.inPoly(rad, q.loop));
    const sr = P.elec.find((e) => e.type === 'sortie_rad' && Math.hypot(e.x - rad.x, e.y - rad.y) < 60);
    const c = T.puissanceConseillee(P, r, { toutes, te: T.tExt(P), pieces: toutes.get('L0') }, sr);
    return { integ, piece: r.label.name, sr: sr && sr.p, conseil: c.conseil, cid: !!(sr && sr.cid), raccord: E.appareilsARaccorder(P, { lv: 'L0', loop: r.loop, poly: r.poly }, P.elec).filter((x) => x.pour === rad.id).length };
  });
  assert.deepEqual(ig.integ, ['four>plaque', 'lave_vaisselle>plan_travail', 'micro_ondes>colonne']);
  assert.equal(ig.piece, 'Séjour'); assert.ok(ig.conseil > 0); assert.equal(ig.sr, ig.conseil, 'sortie de câble de la puissance conseillée'); assert.ok(ig.cid);
  assert.equal(ig.raccord, 0, 'radiateur raccordé');
  /* passage entre étages : goulotte contre le mur brut du local technique, laine de verre du doublage à l'étage ; local chauffé au-dessus */
  const pa = await page.evaluate(async () => { const N = await import('./js/noyau.js'), K = await import('./js/compositions.js');
    return { modes: N.P.elec.filter((e) => e.type === 'traversee' && !e.col).map((e) => K.logementPassage(N.P, e).mode).sort(), dessus: N.P.levels[0].dessus }; });
  assert.deepEqual(pa.modes, ['couche', 'goulotte', 'libre', 'libre']); assert.equal(pa.dessus, 'chauffe');
  /* onglet « Schémas » : modèles et distribution importée du tableau, sans erreur de schéma */
  const sc = await page.evaluate(async () => { const N = await import('./js/noyau.js'), S = await import('./js/schema.js'), V = await import('./js/elecverif.js'); const s = N.P.schemas;
    return { n: s.folios.length, types: [...new Set(s.folios.map((f) => f.type))].sort(), err: S.controlesSchema(s).filter((x) => x.niveau === 'erreur').length, racc: V.controlesRaccordements(s).map((x) => [x.niveau, s.folios[x.fi] ? s.folios[x.fi].titre : '', x.msg]), sansRegle: V.controlerTout(s).filter((x) => !x.regle).length, nom: S.nomenclature(s).lignes.length, bor: S.borniers(s).map((b) => b.rep), disj: s.folios.filter((f) => f.type === 'distribution').reduce((t, f) => t + f.syms.filter((y) => y.t === 'disj2').length, 0), circ: N.P.circuits.length, qet: s.folios.some((f) => f.syms.some((y) => y.t.startsWith('qet:') && y.rep === 'KA1')), car: S.nomenclature(s).lignes.filter((l) => l.car).map((l) => l.car), autoDev: s.folios.filter((f) => f.auto === 'developpe').length, autoCab: s.folios.filter((f) => f.auto === 'cablage').length, fn: s.folios.some((f) => f.fils.some((w) => w.fn === 'NAV')) }; });
  assert.ok(sc.n >= 6); assert.ok(sc.qet, 'symboles QElectroTech (bobine et contact KA1)'); assert.ok(sc.car.includes('In 2 A · courbe C · 1P+N') && sc.car.includes('Uc 230 V · alternatif (~)'), 'caractéristiques saisies (fiches des composants) : ' + sc.car.join(' / ')); assert.deepEqual(sc.types, ['cablage', 'developpe', 'distribution', 'principe']);
  /* schéma automatique du plan (11 décembre 2026) : développé et câblage de trois circuits (va-et-vient, télérupteur, prises) */
  assert.ok(sc.autoDev >= 1 && sc.autoCab >= 3 && sc.fn, `schéma automatique : ${sc.autoDev} développé, ${sc.autoCab} câblage`);
  /* contrôles des raccordements : seules les erreurs volontaires du folio d'exercice */
  const ex = sc.racc.filter((x) => /^Exercice/.test(x[1]));
  assert.deepEqual(sc.racc.filter((x) => !/^Exercice/.test(x[1]) && x[0] !== 'suggestion'), [], 'aucun constat hors du folio d’exercice');
  assert.equal(ex.filter((x) => x[0] === 'erreur').length, 2, JSON.stringify(ex)); assert.ok(ex.some((x) => /court-circuit/.test(x[2])) && ex.some((x) => /24 V = \(valeur saisie\) mais alimentée en 230 V ~/.test(x[2])) && ex.some((x) => /non raccordée/.test(x[2])));
  assert.equal(sc.sansRegle, 0, 'chaque constat du schéma a sa règle (referentiels.js)');
  assert.equal(sc.err, 0); assert.ok(sc.nom >= 15); assert.ok(sc.bor.includes('X1')); assert.equal(sc.disj, sc.circ); assert.notEqual(r.global, 'conforme', 'jamais de conformité globale');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('plan d’exemple : fiabilisation et ergonomie (meubles d’angle de la cuisine en L, aucun lien cassé, calibres et sections présents, Vérifier le plan et Journal des erreurs au menu)', async () => {
  const { ctx, page, errors } = await fresh();
  await boot(page);
  await page.click('#btnMenu'); await page.click('#menuPop button:has-text("Ouvrir le plan d’exemple")'); await wait(page, 600);
  const r = await page.evaluate(async () => {
    const N = await import('./js/noyau.js'), I = await import('./js/integrite.js');
    return { angle: N.P.items.filter((it) => /^(meuble_angle|meuble_haut_angle)$/.test(it.type)).length, liens: I.controlerPlan(N.P).map((x) => x.msg), sansCal: N.P.circuits.filter((c) => !Number.isFinite(c.cal) || !Number.isFinite(c.sec)).map((c) => c.name) };
  });
  assert.deepEqual(r.liens, []);
  assert.deepEqual(r.sansCal, []);
  assert.equal(r.angle, 2, 'cuisine en L : meuble bas et meuble haut d’angle');
  await page.click('#btnMenu');
  assert.equal(await page.locator('#menuPop button:has-text("Vérifier le plan")').count(), 1);
  assert.equal(await page.locator('#menuPop button:has-text("Journal des erreurs")').count(), 1);
  await page.click('#menuPop button:has-text("Vérifier le plan")'); await wait(page, 300);
  assert.match(await page.textContent('#modal'), /Aucun lien cassé trouvé/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('plan d’exemple : câbles à tirer et raccordement en boîtes de dérivation (demande du 16 novembre 2026)', async () => {
  const { ctx, page, errors } = await fresh();
  await boot(page);
  await page.click('#btnMenu'); await page.click('#menuPop button:has-text("Ouvrir le plan d’exemple")'); await wait(page, 600);
  const r = await page.evaluate(async () => {
    const N = await import('./js/noyau.js'), C = await import('./js/cheminement.js'), E = await import('./js/equipement.js'), G = await import('./js/geometrie.js');
    const P = N.P, bx = P.elec.filter((e) => e.type === 'derivation' && e.lv === 'L0' && e.x < 1000 && e.ver !== 'chantier');
    const parBoite = bx.map((b) => P.ducts.filter((d) => d.a === b.id || d.b === b.id).length);
    const cid = (P.elec.find((e) => e.type === 'pc' && Math.abs(e.x - 563.5) < 1 && Math.abs(e.y - 55) < 1) || {}).cid;
    const ch = C.cheminCircuit(P, cid);
    const cuisine = G.geo('L0').rooms.find((q) => q.label && q.label.name === 'Cuisine');
    return { boites: bx.length, parBoite, complet: ch.complet, points: ch.points.length, poses: [...new Set(P.ducts.filter((d) => d.cid === cid && d.ver === 'lisible').map((d) => d.pose))],
      versions: { lisible: P.ducts.filter((d) => d.cid === cid && d.ver === 'lisible').length, chantier: P.ducts.filter((d) => d.cid === cid && d.ver === 'chantier').length, completL: C.cheminCircuit(C.planEnVersion(P, 'lisible'), cid).complet },
      cables: E.cablesATirer(P, { lv: 'L0', poly: cuisine.poly, loop: cuisine.loop }).length,
      auto: { boites: bx.every((b) => b.auto), gaines: P.ducts.filter((d) => d.cid === cid).every((d) => d.auto), tous: C.cheminementsASupprimer(P).suppr.length } };
  });
  assert.equal(r.boites, 2, 'une boîte au plafond du séjour et une de la chambre');
  assert.ok(r.parBoite.every((n) => n >= 3), 'chaque boîte dessert plusieurs appareils : ' + r.parBoite);
  assert.ok(r.complet && r.points >= 6); assert.deepEqual(r.poses, ['plafond']);
  assert.ok(r.cables > 0, 'la cuisine a des câbles à tirer');
  /* deux cheminements (v22) : lisible (boîtes) et chantier, chacun complet */
  assert.ok(r.versions.lisible > 0 && r.versions.chantier > 0 && r.versions.completL, JSON.stringify(r.versions));
  /* suppression des cheminements (11 décembre 2026) : gaines et boîtes du moteur marquées « auto », supprimables d'un coup */
  assert.ok(r.auto.boites && r.auto.gaines && r.auto.tous > 0, JSON.stringify(r.auto));
  /* descente dans le mur (demande du 16 novembre 2026) : la gaine d'une prise arrive dans la couche de passage du mur, au-dessus d'elle ;
     note de calcul du chauffage : relance d'exemple saisie, comptée dans les pièces */
  const r2 = await page.evaluate(async () => {
    const N = await import('./js/noyau.js'), K = await import('./js/compositions.js'), G = await import('./js/geometrie.js'), C = await import('./js/notechauffage.js');
    const P = N.P, bx = new Set(P.elec.filter((e) => e.type === 'derivation' && e.lv === 'L0' && e.x < 1000).map((e) => e.id));
    const drops = P.ducts.filter((d) => bx.has(d.a) && P.elec.some((e) => e.id === d.b && e.type.startsWith('pc')));
    const dans = drops.map((d) => { const e = P.elec.find((x) => x.id === d.b), L = K.descenteMur(P, e), q = d.pts[d.pts.length - 2]; return !!L && Math.hypot(q.x - L.x, q.y - L.y) < 0.2 ? L.mode : 'non'; });
    const note = C.noteChauffage(P, new Map(P.levels.map((l) => [l.id, G.geo(l.id).rooms])));
    return { dans, frh: P.install.frh && P.install.frh.v, relance: note.niveaux.flatMap((n) => n.pieces).every((p) => p.phiRH > 0), n: note.nPieces };
  });
  assert.ok(r2.dans.length >= 3 && r2.dans.every((m) => m !== 'non'), 'descentes dans le mur : ' + r2.dans);
  assert.equal(r2.frh, 10); assert.ok(r2.relance && r2.n >= 10);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('plan d’exemple : toit et panneaux solaires, terrasses, piscine, abri en A à ossature bois, chauffe-eau, KNX (demandes du 17 novembre 2026)', async () => {
  const { ctx, page, errors } = await fresh();
  await boot(page);
  await page.click('#btnMenu'); await page.click('#menuPop button:has-text("Ouvrir le plan d’exemple")'); await wait(page, 600);
  const r = await page.evaluate(async () => {
    const N = await import('./js/noyau.js'), T = await import('./js/toits.js'), K = await import('./js/knx.js'), Pi = await import('./js/piscine.js'), K2 = await import('./js/compositions.js'), O = await import('./js/ossature.js'), G = await import('./js/geometrie.js');
    const P = N.P, toit = P.surfaces.find((s) => s.kind === 'toit'), cp = T.calepinage(toit);
    const pis = P.items.find((i) => i.type === 'piscine'), A = P.walls.filter((w) => w.incl);
    const wg = A[0] && G.geo(A[0].lv).walls.get(A[0].id), oss = K2.coucheOssature(A[0]);
    return { v: P.v, toit: { forme: toit.forme, pv: cp.n, kwc: cp.kwc && cp.kwc.st, sud: T.orientation(T.pansToit(toit)[cp.pan].sens, 0).nom },
      terrasses: P.surfaces.filter((s) => s.kind === 'terrasse').map((s) => s.name), piscine: !!pis, volumes: pis ? Pi.appareilsDansVolumes(P, pis).map((x) => x.e.type) : [],
      equipPiscine: ['coffret_piscine', 'pac_piscine', 'transfo_piscine', 'electrolyseur'].filter((t) => P.elec.some((e) => e.type === t && e.cid)),
      incl: A.map((w) => w.incl), oss: oss && oss.c.m, montants: wg && oss ? O.montantsDuMur(wg.L, [], A[0].h, { entraxe: oss.oss.entraxe }).n : 0,
      ce: P.elec.filter((e) => e.ce).map((e) => [e.type, e.ce.vol ? e.ce.vol.st : null]), batterie: P.elec.some((e) => e.type === 'batterie'),
      knx: { lignes: K.lignesKNX(P).lignes.length, isoles: K.lignesKNX(P).isoles.length, groupes: (P.knx.groupes || []).length, nc: K.controlesKNX(P).filter((c) => c.st === 'non_conforme').length,
        alim: P.elec.filter((e) => e.type === 'knx_alim' && e.cid).length } };
  });
  assert.equal(r.v, 22);
  assert.equal(r.toit.forme, '2pans'); assert.ok(r.toit.pv >= 10, 'panneaux sur le pan sud : ' + r.toit.pv); assert.equal(r.toit.kwc, 'saisie'); assert.equal(r.toit.sud, 'sud');
  assert.deepEqual(r.terrasses, ['Terrasse', 'Plage de la piscine']);
  assert.ok(r.piscine); assert.deepEqual(r.volumes, ['proj_piscine'], 'seul le projecteur 12 V est dans les volumes');
  assert.equal(r.equipPiscine.length, 4, 'équipements de la piscine sur un circuit');
  assert.equal(r.incl.length, 2); assert.equal(Math.sign(r.incl[0]) * Math.sign(r.incl[1]), 1, 'les deux murs penchent l’un vers l’autre (normales opposées)');
  assert.ok(Math.abs(Math.abs(r.incl[0]) - 33.7) < 0.1);
  assert.equal(r.oss, 'cadre_2x6'); assert.equal(r.montants, 11);
  assert.ok(r.ce.some(([t, st]) => t === 'ce_elec' && st === 'saisie')); assert.ok(r.ce.some(([t]) => t === 'ce_instant'));
  assert.ok(r.batterie);
  assert.equal(r.knx.lignes, 1); assert.equal(r.knx.isoles, 0); assert.ok(r.knx.groupes >= 8); assert.equal(r.knx.nc, 0); assert.equal(r.knx.alim, 1);
  /* 3D sans erreur avec le toit, la terrasse percée par la piscine et les murs inclinés */
  await page.evaluate(async () => { const I = await import('./js/interface.js'); I.switchLevel('L1'); (await import('./js/tableau.js')).setView('3d'); }); await wait(page, 1200);
  assert.deepEqual(errors, []);
  await ctx.close();
});
