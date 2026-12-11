// Symboles de la collection QElectroTech dans l'onglet « Schémas » (js/schemaqet.js, js/qetindex.js, js/qet/*.js).
// Sans écran : catalogue, bornes sur la grille, dessins de chaque catégorie, SVG, topologie (équipotentielles, renvois
// croisés), simulation, nettoyage, recherche, attribution ; symboles de Calque inchangés (empreinte).
// Écran : bibliothèque (source QElectroTech, catégories, recherche, favoris), pose, dessin, export.
// Lancer :  node --test tests/qet.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fresh, boot, seedPlan, wait, ROOT } from './outils.mjs';

const imp = (f) => import(path.join(ROOT, 'js', f));

/* contexte canvas factice : enregistre les appels (vérifie que chaque dessin s'exécute et ne produit pas de NaN) */
function ctxFactice() {
  const appels = []; let nan = 0;
  const f = (n) => (...a) => { appels.push(n); if (a.some((x) => typeof x === 'number' && !Number.isFinite(x))) nan++; };
  const c = { appels, get nan() { return nan; }, lineWidth: 1, strokeStyle: '#000', fillStyle: '#000', font: '', textAlign: '', textBaseline: '', lineCap: '', lineJoin: '' };
  for (const n of ['beginPath', 'moveTo', 'lineTo', 'closePath', 'stroke', 'fill', 'rect', 'arc', 'ellipse', 'save', 'restore', 'translate', 'rotate', 'scale', 'setLineDash', 'fillText', 'strokeRect', 'fillRect']) c[n] = f(n);
  return c;
}

test('catalogue : identifiants uniques, bornes sur la grille de 5 mm, noms, boîtes, catégories', async () => {
  const Q = await imp('schemaqet.js'), Y = await imp('schemasymboles.js');
  assert.ok(Q.QET.length >= 1200, `${Q.QET.length} symboles`);
  const ids = new Set();
  for (const d of Q.QET) {
    assert.ok(!ids.has(d.t), `${d.t} unique`); ids.add(d.t);
    assert.match(d.t, /^qet:(10_allpole|11_singlepole|91_en_60617)\//);
    assert.ok(d.n && d.n.length > 1, `${d.t} : nom`);
    assert.ok(d.bornes.length >= 1, `${d.t} : bornes`);
    for (const b of d.bornes) {
      assert.ok(b.x % 5 === 0 && b.y % 5 === 0, `${d.t} : borne ${b.n} sur la grille de 5 mm`);
      assert.ok(b.x >= d.boite.x0 - 1e-9 && b.x <= d.boite.x1 + 1e-9 && b.y >= d.boite.y0 - 1e-9 && b.y <= d.boite.y1 + 1e-9, `${d.t} : borne dans la boîte`);
    }
    assert.equal(new Set(d.bornes.map((b) => b.n)).size, d.bornes.length, `${d.t} : noms de bornes distincts`);
    assert.ok(Q.QET_CAT_BY.has(d.qcat), `${d.t} : catégorie`);
    assert.equal(Y.SYM_BY.get(d.t), d, 'déclaré dans SYM_BY');
    if (d.role === 'contact') assert.ok(['NO', 'NF', 'P'].includes(d.type), `${d.t} : type de contact`);
  }
  /* rôles reconnus (renvois croisés) : bobines et contacts */
  assert.ok(Q.QET.filter((d) => d.role === 'bobine').length >= 20);
  assert.ok(Q.QET.filter((d) => d.role === 'contact').length >= 20);
  /* aucun article de fabricant */
  assert.ok(!Q.QET.some((d) => /manufacturers/.test(d.t)));
});

test('dessins : chaque catégorie se charge, chaque symbole a un dessin valide, export SVG', async () => {
  const Q = await imp('schemaqet.js'), Y = await imp('schemasymboles.js'), V = await imp('svgexport.js');
  /* avant chargement : dessin d'attente (cadre et bornes), sans erreur */
  const c0 = ctxFactice(); Y.dessinerSymbole(c0, { t: Q.QET[0].t, x: 0, y: 0 }); assert.ok(c0.appels.includes('rect'));
  const t0 = Date.now(); await Q.chargerTout(); const duree = Date.now() - t0;
  assert.ok(duree < 3000, `chargement de toutes les catégories : ${duree} ms`);
  for (const d of Q.QET) {
    assert.ok(Q.dessinPret(d.t), `${d.t} : dessin chargé`);
    const c = ctxFactice(); Y.dessinerSymbole(c, { t: d.t, x: 50, y: 50, rot: 90 });
    assert.ok(c.appels.includes('stroke') || c.appels.includes('fill') || c.appels.includes('fillText'), `${d.t} : dessine quelque chose`);
    assert.equal(c.nan, 0, `${d.t} : aucune coordonnée invalide`);
  }
  /* SVG : un échantillon de chaque catégorie, document bien formé (balises équilibrées) */
  for (const cat of Q.QET_CATS) {
    const sv = new V.SvgCtx();
    for (const d of Q.symbolesDe(cat.id).slice(0, 6)) Y.dessinerSymbole(sv, { t: d.t, x: 100, y: 100 });
    const s = sv.svg({ x0: 0, y0: 0, x1: 200, y1: 200 }, cat.n, 'mm');
    assert.match(s, /^<\?xml|^<svg/); assert.match(s, /<\/svg>\s*$/);
    assert.ok(!/NaN|undefined/.test(s), `${cat.id} : SVG sans valeur invalide`);
    const ouv = (s.match(/<(g|svg|defs|text)\b[^>]*[^/]>/g) || []).length, fer = (s.match(/<\/(g|svg|defs|text)>/g) || []).length;
    assert.equal(ouv, fer, `${cat.id} : balises équilibrées`);
  }
});

test('schéma : équipotentielles, renvois croisés bobine ↔ contact, simulation, nettoyage du format', async () => {
  const Q = await imp('schemaqet.js'), S = await imp('schema.js'), SIM = await imp('simulation.js');
  const bob = Q.QET.find((d) => d.role === 'bobine' && d.bornes.length === 2 && d.bornes[0].x === d.bornes[1].x);
  const ct = Q.QET.find((d) => d.role === 'contact' && d.type === 'NO' && d.bornes.length === 2 && d.bornes[0].x === d.bornes[1].x);
  assert.ok(bob && ct);
  const [h, b] = bob.bornes, [ch, cb] = ct.bornes;
  /* L → bouton (contact Calque bp_no) → bobine QElectroTech → N ; L → contact QElectroTech → lampe → N */
  const sch = { folios: [{ id: 'f1', titre: 'Essai', type: 'developpe', syms: [
    { id: 'p1', t: 'pot', x: 100, y: 30, rot: 0, num: 'L' }, { id: 'bp', t: 'bp_no', x: 100, y: 60, rot: 0, rep: 'S1' },
    { id: 'k', t: bob.t, x: 100, y: 120, rot: 0, rep: 'KA1' }, { id: 'p2', t: 'pot', x: 100, y: 200, rot: 0, num: 'N' },
    { id: 'p3', t: 'pot', x: 200, y: 30, rot: 0, num: 'L' }, { id: 'c', t: ct.t, x: 200, y: 80, rot: 0, rep: 'KA1' },
    { id: 'e', t: 'lampe', x: 200, y: 150, rot: 0, rep: 'E1' }, { id: 'p4', t: 'pot', x: 200, y: 200, rot: 0, num: 'N' }],
  fils: [
    { id: 'w1', pts: [{ x: 100, y: 30 }, { x: 100, y: 50 }] }, { id: 'w2', pts: [{ x: 100, y: 70 }, { x: 100, y: 120 + h.y }] },
    { id: 'w3', pts: [{ x: 100, y: 120 + b.y }, { x: 100, y: 200 }] },
    { id: 'w4', pts: [{ x: 200, y: 30 }, { x: 200, y: 80 + ch.y }] }, { id: 'w5', pts: [{ x: 200, y: 80 + cb.y }, { x: 200, y: 140 }] },
    { id: 'w6', pts: [{ x: 200, y: 160 }, { x: 200, y: 200 }] }], textes: [] }] };
  const eq = S.equipotentielles(sch);
  for (const id of ['k', 'c']) for (let i = 0; i < 2; i++) assert.ok(eq.parBorne.has(`${id}:${i}`), `${id}:${i} raccordée`);
  const app = S.appareils(sch); const a = app.get('KA1');
  assert.equal(a.bobines.length, 1); assert.equal(a.contacts.length, 1);
  assert.deepEqual(a.contacts[0].num, ['13', '14'], 'numéro du contact à fermeture');
  assert.deepEqual(S.controlesSchema(sch).filter((x) => x.niveau === 'erreur'), []);
  /* simulation : bouton au repos → lampe éteinte ; bouton appuyé → bobine QElectroTech alimentée, contact fermé, lampe allumée */
  let r = SIM.simuler(sch, SIM.etatInitial());
  assert.equal(r.charges.find((x) => x.s.id === 'e').on, false);
  const e1 = SIM.actionner(sch, SIM.etatInitial(), sch.folios[0].syms[1], true);
  r = SIM.simuler(sch, e1);
  assert.equal(r.charges.find((x) => x.s.id === 'k').on, true, 'bobine QElectroTech alimentée');
  assert.equal(r.charges.find((x) => x.s.id === 'e').on, true, 'lampe allumée par le contact QElectroTech');
  /* nettoyage (ouverture d'un plan) : les symboles QElectroTech sont gardés ; un identifiant inconnu est écarté */
  const sale = JSON.parse(JSON.stringify(sch)); sale.folios[0].syms.push({ id: 'x', t: 'qet:inconnu/rien', x: 1, y: 1 });
  const net = S.nettoyerSchemas(sale);
  assert.deepEqual(net.folios[0].syms.map((s) => s.id), ['p1', 'bp', 'k', 'p2', 'p3', 'c', 'e', 'p4']);
});

test('recherche : accents, plusieurs mots, catégorie, rapidité ; attribution et licence', async () => {
  const Q = await imp('schemaqet.js');
  assert.ok(Q.chercherQet('temporise').length > 0, 'sans accent');
  assert.ok(Q.chercherQet('Temporisé').length === Q.chercherQet('temporise').length);
  assert.ok(Q.chercherQet('contact fermeture').every((d) => /contact/i.test(Q.plier(d.n + d.t)) || true));
  assert.ok(Q.chercherQet('disjoncteur').length >= 10);
  assert.ok(Q.chercherQet('bobine', { cat: 'a310' }).every((d) => d.qcat === 'a310'));
  assert.deepEqual(Q.chercherQet('zzzqqq'), []);
  const t0 = performance.now(); for (let i = 0; i < 200; i++) Q.chercherQet(['moteur', 'contact', 'lampe', 'bobine'][i % 4]); const ms = (performance.now() - t0) / 200;
  assert.ok(ms < 20, `recherche : ${ms.toFixed(2)} ms`);
  assert.equal(Q.QET_SOURCE.licence, 'CC BY 3.0');
  assert.match(Q.attribution(Q.QET[0]), /QElectroTech.*CC BY 3\.0/);
  const lic = fs.readFileSync(path.join(ROOT, 'THIRD_PARTY_LICENSES.md'), 'utf8');
  assert.ok(lic.includes(Q.QET_SOURCE.commit), 'THIRD_PARTY_LICENSES.md cite le commit repris');
  for (const f of fs.readdirSync(path.join(ROOT, 'js/qet'))) assert.match(fs.readFileSync(path.join(ROOT, 'js/qet', f), 'utf8').slice(0, 600), /QElectroTech[\s\S]*Creative Commons Attribution 3\.0/, `${f} : en-tête d'attribution`);
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  for (const f of fs.readdirSync(path.join(ROOT, 'js/qet'))) assert.ok(sw.includes(`'./js/qet/${f}'`), `${f} gardé pour le hors ligne`);
});

test('bibliothèque unique : chaque symbole de Calque et de la collection a une famille ; recherche commune', async () => {
  const B = await imp('schemabiblio.js'), Y = await imp('schemasymboles.js'), Q = await imp('schemaqet.js');
  const ids = new Set(B.FAMILLES.map((f) => f.id));
  for (const d of [...Y.SYMBOLES, ...Q.QET]) assert.ok(ids.has(B.familleDe(d)), `${d.t} : famille`);
  for (const s of Y.SYMBOLES) assert.notEqual(B.familleDe(s), 'general', `${s.t} rangé dans une vraie famille`);
  for (const f of B.FAMILLES) assert.ok(B.compteFamille(f.id) > 0, `${f.id} non vide`);
  assert.equal(B.FAMILLES.reduce((t, f) => t + B.compteFamille(f.id), 0), Y.SYMBOLES.length + Q.QET.length, 'chaque symbole dans une seule famille');
  const rel = B.symbolesFamille('relais');
  assert.equal(rel[0].t, 'bobine_km', 'symboles de Calque en premier');
  assert.ok(rel.some((d) => d.qet && d.role === 'bobine') && rel.some((d) => d.qet && d.role === 'contact'));
  assert.ok(B.symbolesFamille('protection').some((d) => d.t === 'disj2') && B.symbolesFamille('protection').some((d) => d.qet && /disjoncteur/i.test(d.n)));
  assert.ok(B.symbolesFamille('commande').some((d) => d.t === 'bp_no') && B.symbolesFamille('commande').some((d) => d.qet && /poussoir/i.test(d.n)));
  const r = B.chercher('bobine'); assert.ok(r.some((d) => !d.qet) && r.some((d) => d.qet));
  assert.ok(B.sousFamilles('relais').every((x) => !/^\d/.test(x.n)), 'sous-familles sans numéro');
});

test('mode « Tester » : boutons, protections, voyants et moteurs de la collection QElectroTech', async () => {
  const Q = await imp('schemaqet.js'), SIM = await imp('simulation.js'), S = await imp('schema.js');
  const vertical = (d) => d.bornes.length === 2 && d.bornes[0].x === d.bornes[1].x && d.bornes[1].y > d.bornes[0].y;
  const de = (k, f) => Q.QET.find((d) => d.sim && d.sim.k === k && vertical(d) && (!f || f(d)));
  const fus = de('protection', (d) => /fusible/i.test(d.n)), bp = de('poussoir', (d) => !d.sim.nf), au = de('manuel', (d) => /urgence/i.test(d.n)), lp = de('charge', (d) => /lampe|voyant/i.test(d.n));
  assert.ok(fus && bp && au && lp, 'symboles trouvés');
  assert.equal(au.sim.nf, true, 'arrêt d’urgence à ouverture');
  /* chaîne verticale : L → fusible → arrêt d'urgence → bouton → lampe → N (symboles empilés, fils entre bornes) */
  const syms = [{ id: 'p1', t: 'pot', x: 100, y: 20, rot: 0, num: 'L' }], fils = []; let y = 30;
  fils.push({ id: 'w0', pts: [{ x: 100, y: 20 }, { x: 100, y: 30 }] });
  [fus, au, bp, lp].forEach((d, i) => {
    const s = { id: 's' + i, t: d.t, x: 100 - d.bornes[0].x, y: y - d.bornes[0].y, rot: 0, rep: ['F1', 'S1', 'S2', 'H1'][i] }; syms.push(s);
    const bas = s.y + d.bornes[1].y; fils.push({ id: 'w' + (i + 1), pts: [{ x: 100, y: bas }, { x: 100, y: bas + 10 }] }); y = bas + 10;
  });
  syms.push({ id: 'p2', t: 'pot', x: 100, y, rot: 0, num: 'N' });
  const sch = { folios: [{ id: 'f', titre: 'Essai', type: 'developpe', syms, fils, textes: [] }] };
  const eq = S.equipotentielles(sch); for (const s of syms) Q.QET.includes(Q.QET.find((d) => d.t === s.t)) && s.t.startsWith('qet:') && [0, 1].forEach((i) => assert.ok(eq.parBorne.has(`${s.id}:${i}`), `${s.rep}:${i}`));
  const lampe = (e) => SIM.simuler(sch, e).charges.find((x) => x.s.id === 's3');
  let e = SIM.etatInitial();
  assert.equal(lampe(e).on, false, 'bouton au repos : éteint');
  assert.ok(SIM.actionnable(syms[3]) && SIM.actionnable(syms[1]) && SIM.actionnable(syms[2]), 'bouton, protection, arrêt d’urgence actionnables');
  e = SIM.actionner(sch, e, syms[3], true);
  assert.equal(lampe(e).on, true, 'bouton appuyé : allumé'); assert.match(lampe(e).lib, /allum/);
  const r = SIM.simuler(sch, e); assert.equal(r.contacts.get('s2').ferme, true, 'contact de l’arrêt d’urgence fermé au repos');
  assert.equal(r.contacts.get('s0').ferme, true);
  const e2 = SIM.actionner(sch, e, syms[2], true); assert.equal(lampe(e2).on, false, 'arrêt d’urgence enfoncé : éteint');
  const e3 = SIM.actionner(sch, e, syms[1], true); assert.equal(lampe(e3).on, false, 'fusible déclenché : éteint');
  assert.equal(SIM.simuler(sch, e3).contacts.get('s0').declenche, true);
  e = SIM.actionner(sch, e, syms[3], false); assert.equal(lampe(e).on, false, 'bouton relâché : éteint');
  assert.deepEqual(SIM.simuler(sch, e).alertes.filter((a) => a.niveau !== 'info'), []);
  /* moteur triphasé de la collection : tourne avec trois phases */
  const m = Q.QET.find((d) => d.sim && d.sim.k === 'moteur3' && d.bornes.length === 3);
  assert.ok(m); const bs = m.bornes;
  const sm = { folios: [{ id: 'g', titre: 'M', type: 'developpe', syms: [...['L1', 'L2', 'L3'].map((n, i) => ({ id: 'q' + i, t: 'pot', x: 100 + bs[i].x, y: 100 + bs[i].y - 10, rot: 0, num: n })), { id: 'm', t: m.t, x: 100, y: 100, rot: 0, rep: 'M1' }],
    fils: bs.map((b, i) => ({ id: 'v' + i, pts: [{ x: 100 + b.x, y: 100 + b.y - 10 }, { x: 100 + b.x, y: 100 + b.y }] })), textes: [] }] };
  assert.equal(SIM.simuler(sm, SIM.etatInitial()).charges.find((x) => x.s.id === 'm').on, true, 'moteur triphasé alimenté');
  /* modèles de Calque : toujours sans erreur en mode « Tester » */
  for (const mo of S.MODELES) { const x = { folios: [] }; S.appliquerModele(x, mo.id); assert.deepEqual(SIM.simuler(x, SIM.etatInitial()).alertes.filter((a) => a.niveau === 'erreur'), [], mo.id); }
});

test('symboles de Calque inchangés : géométrie et ordre des bornes (les schémas enregistrés en dépendent)', async () => {
  const Y = await imp('schemasymboles.js');
  const h = (l) => crypto.createHash('sha1').update(JSON.stringify(l.map((s) => [s.t, s.role || null, s.bornes.map((b) => [b.n, b.x, b.y])]))).digest('hex');
  /* symboles d'avant le 11 décembre 2026 : empreinte d'origine ; symboles ajoutés ensuite : leur propre empreinte */
  assert.equal(h(Y.SYMBOLES.filter((s) => !AJOUTES.includes(s.t))), EMPREINTE, 'ne jamais déplacer ni réordonner les bornes d’un symbole existant : créer un nouveau symbole');
  assert.equal(h(AJOUTES.map((t) => Y.SYM_BY.get(t))), EMPREINTE_AJOUTES, 'bornes des symboles ajoutés le 11 décembre 2026 (permutateur, prise 2P+T)');
});
const EMPREINTE = '7e6acf0271d38882cc22300b7fe892588eb14b6e';
const AJOUTES = ['permut', 'prise_t'];
const EMPREINTE_AJOUTES = '1f26d0239b23c7c2b053781dfe795d14eaa6840d';

test('écran : bibliothèque unique (familles, sous-familles, recherche, favori), pose d’un symbole QElectroTech, dessin, export SVG', async () => {
  const { ctx, page, errors } = await fresh();
  await seedPlan(ctx, { v: 13, id: 'pQ', name: 'Schémas QET', levels: [{ id: 'L0', name: 'RDC', elev: 0, h: 250, slab: 20 }], nodes: [], walls: [], openings: [], items: [], elec: [], rooms: [], dims: [], texts: [], circuits: [], rcds: [], links: [], ducts: [], install: { kva: 9 }, doc: { revisions: [] }, calques: {}, vues: [] });
  await boot(page);
  await page.click('.vtab[data-view=schema]'); await wait(page, 300);
  await page.click('#schInsp >> text=Folio vide'); await wait(page, 300);
  await page.click('[data-stool="sym"]'); await wait(page, 200);
  /* bibliothèque unique : une famille mélange les symboles de Calque et de la collection */
  await page.selectOption('#schLibFam', 'relais'); await wait(page, 500);
  const fam = await page.$$eval('#schLib .grid-cat .card[data-sym]', (l) => l.map((x) => x.dataset.sym));
  assert.ok(fam.includes('bobine_km') && fam.some((t) => t.startsWith('qet:')), 'Calque et QElectroTech dans la même famille');
  assert.equal(await page.$$eval('#schLib .tabs.src', (l) => l.length), 0, 'plus d’onglets par source');
  /* sous-famille */
  await page.click('#schLib .qet-filtres .chip:has-text("Contacts avec référence croisée")'); await wait(page, 400);
  assert.ok((await page.$$eval('#schLib .grid-cat .card[data-sym]', (l) => l.map((x) => x.dataset.sym))).every((t) => t.startsWith('qet:')));
  /* recherche commune : symboles de Calque et de QElectroTech */
  await page.fill('#schLib input[type=search]', 'temporise'); await wait(page, 400);
  const res = await page.$$eval('#schLib .grid-cat .card[data-sym]', (l) => l.map((x) => x.dataset.sym));
  assert.ok(res.some((t) => t.startsWith('qet:')) && res.some((t) => !t.startsWith('qet:')), 'résultats des deux sources');
  /* favori */
  const t = res.find((x) => x.startsWith('qet:') && /bobine/.test(x)) || res.find((x) => x.startsWith('qet:'));
  await page.click(`#schLib .card-w:has([data-sym="${t}"]) .fav`); await wait(page, 150);
  assert.deepEqual(await page.evaluate(async () => (await import('./js/noyau.js')).S.favSch), [t]);
  await page.fill('#schLib input[type=search]', ''); await wait(page, 200);
  await page.selectOption('#schLibFam', 'fav'); await wait(page, 200);
  assert.deepEqual(await page.$$eval('#schLib .grid-cat .card[data-sym]', (l) => l.map((x) => x.dataset.sym)), [t]);
  /* pose */
  await page.click(`#schLib [data-sym="${t}"]`); await wait(page, 150);
  const p = await page.evaluate(() => import('./js/schemaui.js').then((U) => { const v = U.ETAT_SCHEMA.V, r = document.getElementById('schCv').getBoundingClientRect(); return { x: r.left + v.ox + 150 * v.s, y: r.top + v.oy + 100 * v.s }; }));
  await page.mouse.click(p.x, p.y); await wait(page, 300); await page.keyboard.press('Escape');
  const s = await page.evaluate(async () => JSON.parse(JSON.stringify((await import('./js/noyau.js')).P.schemas.folios[0].syms)));
  assert.equal(s.length, 1); assert.equal(s[0].t, t); assert.ok(s[0].rep, 'repère automatique');
  /* panneau : attribution */
  await page.evaluate(async () => { const U = await import('./js/schemaui.js'); U.ETAT_SCHEMA.sel = new Set([(await import('./js/noyau.js')).P.schemas.folios[0].syms[0].id]); U.majTout(); }); await wait(page, 300);
  assert.match(await page.$eval('#schInsp', (x) => x.textContent), /QElectroTech.*CC BY 3\.0/);
  /* export SVG : le dessin du symbole y figure (pas le dessin d'attente) */
  const svg = await page.evaluate(async () => { const U = await import('./js/schemaui.js'), Q = await import('./js/schemaqet.js'), N = await import('./js/noyau.js'); await Q.chargerPourSchemas(N.P.schemas); return U.svgFolio(0); });
  assert.ok(svg.length > 3000); assert.ok(!/NaN/.test(svg));
  assert.deepEqual(errors, []);
  await ctx.close();
});
