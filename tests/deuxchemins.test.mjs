// Demande du 11 décembre 2026 : deux cheminements, « lisible » (tracé droit, facile à lire) et « chantier » (au plus court,
// par les plafonds et les cloisons, prises repiquées) ; on voit l'un ou l'autre, jamais les deux ; câbles commandés sur
// « chantier ». Format des plans v22.
// Lancer :  node --test tests/deuxchemins.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { raccorderChantier, droiteLibre } from '../js/raccchantier.js';
import { raccorderEnBoites } from '../js/boites.js';
import { cheminCircuit, planEnVersion, versionCalcul, dansVersion } from '../js/cheminement.js';
import { fresh, boot, wait, seedPlan } from './outils.mjs';

const SALLE = [{ x: 10, y: 10 }, { x: 590, y: 10 }, { x: 590, y: 390 }, { x: 10, y: 390 }];
function plan() {
  const nodes = [], walls = [];
  for (const lv of ['L0', 'L1']) {
    const n = [[0, 0], [600, 0], [600, 400], [0, 400]].map(([x, y], i) => ({ id: lv + 'n' + i, lv, x, y })); nodes.push(...n);
    for (let i = 0; i < 4; i++) walls.push({ id: lv + 'w' + i, lv, a: n[i].id, b: n[(i + 1) % 4].id, th: 20, kind: 'mur' });
  }
  const e = (id, lv, type, x, y, cid, o) => Object.assign({ id, lv, type, x, y, rot: 0, h: 30, cid: cid || null }, o || {});
  return {
    v: 21, id: 'pD', name: 'Deux chemins', levels: [{ id: 'L0', name: 'RDC', elev: 0, h: 250, slab: 20 }, { id: 'L1', name: 'Étage', elev: 270, h: 250, slab: 20 }],
    nodes, walls, openings: [], items: [], rooms: [], dims: [], texts: [], links: [], ducts: [], zones: [], comps: [],
    elec: [e('T', 'L0', 'tableau', 50, 200, null, { h: 130 }), e('p1', 'L0', 'pc', 150, 20, 'c1'), e('p2', 'L0', 'pc', 450, 20, 'c1'), e('p3', 'L0', 'pc', 550, 350, 'c1'),
      e('q1', 'L1', 'pc', 300, 20, 'c1'), e('q2', 'L1', 'pc', 500, 380, 'c1', { rot: 180 }),
      e('l1', 'L0', 'pl', 200, 200, 'c3', { h: null }), e('l2', 'L0', 'pl', 400, 200, 'c3', { h: null }),
      e('tr0', 'L0', 'traversee', 100, 350, null, { to: 'tr1' }), e('tr1', 'L1', 'traversee', 100, 350, null, { to: 'tr0' })],
    circuits: [{ id: 'c1', kind: 'prises', name: 'Prises', cal: 20, sec: 2.5, rcd: 'r1' }, { id: 'c3', kind: 'eclairage', name: 'Éclairage', cal: 16, sec: 1.5, rcd: 'r1' }],
    rcds: [{ id: 'r1', type: 'A', cal: 40 }], install: { kva: 9 },
  };
}
const pieces = () => [{ nom: 'Salle', poly: SALLE }];
const somme = (gs) => gs.reduce((s, g) => s + g.len, 0);

test('chantier (sans écran) : prises repiquées, un seul départ du tableau, étage par le passage, plus court que « lisible »', () => {
  const p = plan();
  const r = raccorderChantier(planEnVersion(p, 'chantier'), 'c1', { pieces });
  assert.equal(r.mode, 'repiquage'); assert.deepEqual(r.echecs, []);
  assert.equal(r.gaines.filter((g) => g.a === 'T').length, 1, 'un seul départ du tableau');
  assert.ok(r.gaines.some((g) => g.a.startsWith('p') && g.b.startsWith('p')), 'repiquage de prise en prise');
  assert.ok(r.gaines.some((g) => g.b === 'tr0') && r.gaines.some((g) => g.a === 'tr1'), 'étage par le passage entre étages');
  assert.equal(r.boites.length, 0, 'pas de boîte pour les prises');
  const L = raccorderEnBoites(planEnVersion(p, 'lisible'), 'c1', { pieces });
  assert.ok(somme(r.gaines) < somme(L.gaines), `chantier ${Math.round(somme(r.gaines))} cm < lisible ${Math.round(somme(L.gaines))} cm`);
  assert.equal(p.ducts.length, 0, 'plan non modifié');
  /* éclairage : une boîte au plafond, chaque point en descend */
  const e = raccorderChantier(planEnVersion(p, 'chantier'), 'c3', { pieces });
  assert.equal(e.mode, 'boites'); assert.equal(e.boites.length, 1);
  assert.ok(['l1', 'l2'].every((id) => e.gaines.some((g) => g.a === e.boites[0].id && g.b === id)));
  assert.ok(e.gaines.every((g) => g.pose === 'plafond'));
});

test('chantier (sans écran) : deux prises du même mur avec une couche de passage → la gaine suit l’intérieur du mur', () => {
  const p = plan();
  p.walls.find((w) => w.id === 'L0w0').couches = [{ m: 'plaque', e: 1.3 }, { m: 'laine_verre', e: 10 }, { m: 'brique', e: 8.7 }];
  p.elec.find((e) => e.id === 'p1').y = 10; p.elec.find((e) => e.id === 'p2').y = 10;
  const r = raccorderChantier(planEnVersion(p, 'chantier'), 'c1', { pieces });
  const g = r.gaines.find((x) => (x.a === 'p1' && x.b === 'p2') || (x.a === 'p2' && x.b === 'p1'));
  assert.ok(g, 'p1 et p2 repiquées'); assert.equal(g.pose, 'cloison'); assert.equal(g.z, 30);
  /* une porte entre les deux : par le plafond */
  p.openings.push({ id: 'o1', lv: 'L0', wall: 'L0w0', t: 300, w: 90, kind: 'porte' });
  const r2 = raccorderChantier(planEnVersion(p, 'chantier'), 'c1', { pieces });
  assert.ok(!r2.gaines.some((x) => x.pose === 'cloison' && [x.a, x.b].includes('p1') && [x.a, x.b].includes('p2')), 'pas à travers la porte');
});

test('chantier (sans écran) : une zone interdite est contournée par ses angles', () => {
  const z = [{ x: 200, y: 100 }, { x: 300, y: 100 }, { x: 300, y: 300 }, { x: 200, y: 300 }];
  const pts = droiteLibre({ x: 100, y: 200 }, { x: 400, y: 200 }, [{ pts: z }]);
  assert.ok(pts.length >= 4, 'contournement'); assert.ok(pts.every((q) => !(q.x > 200 && q.x < 300 && q.y > 100 && q.y < 300)));
  assert.deepEqual(droiteLibre({ x: 0, y: 0 }, { x: 100, y: 0 }, [{ pts: z }]), [{ x: 0, y: 0 }, { x: 100, y: 0 }], 'ligne droite sinon');
});

test('versions (sans écran) : chaque version ne voit que ses gaines ; les calculs suivent « chantier » ; gaines communes', () => {
  const p = plan();
  const L = raccorderEnBoites(planEnVersion(p, 'lisible'), 'c3', { pieces });
  for (const b of L.boites) p.elec.push(Object.assign({}, b, { id: 'BL', ver: 'lisible' }));
  for (const g of L.gaines) p.ducts.push(Object.assign({}, g, { id: 'gl' + p.ducts.length, ver: 'lisible', a: g.a.startsWith('~') ? 'BL' : g.a, b: g.b.startsWith('~') ? 'BL' : g.b }));
  assert.equal(versionCalcul(p), 'chantier');
  assert.equal(cheminCircuit(p, 'c3').complet, false, 'calculs sur « chantier » : rien encore');
  assert.equal(cheminCircuit(planEnVersion(p, 'lisible'), 'c3').complet, true, 'version « lisible » complète');
  assert.equal(planEnVersion(p, 'lisible'), planEnVersion(p, 'lisible'), 'plan de travail mémorisé');
  const C = raccorderChantier(planEnVersion(p, 'chantier'), 'c3', { pieces });
  assert.equal(C.boites.length, 1, 'la boîte « lisible » n’est pas reprise par « chantier »');
  for (const b of C.boites) p.elec.push(Object.assign({}, b, { id: 'BC', ver: 'chantier' }));
  for (const g of C.gaines) p.ducts.push(Object.assign({}, g, { id: 'gc' + p.ducts.length, ver: 'chantier', a: g.a.startsWith('~') ? 'BC' : g.a, b: g.b.startsWith('~') ? 'BC' : g.b }));
  assert.equal(cheminCircuit(p, 'c3').complet, true);
  assert.ok(dansVersion({}, 'lisible') && dansVersion({ ver: 'chantier' }, 'chantier') && !dansVersion({ ver: 'chantier' }, 'lisible'));
});

test('écran : « Raccorder » propose les deux cheminements, on voit l’un ou l’autre, migration v22 avec copie de sécurité', async () => {
  const { ctx, page, errors } = await fresh();
  const p = plan(); p.ducts.push({ id: 'old', lv: 'L1', sys: 'elec', pts: [{ x: 0, y: 0 }, { x: 10, y: 0 }], ver: 'bidon', auto: 3 });
  p.rooms = [{ id: 'rS', lv: 'L0', name: 'Salle', x: 300, y: 200 }];
  await seedPlan(ctx, p); await boot(page);
  const m = await page.evaluate(async () => { const N = await import('./js/noyau.js'); const d = N.P.ducts.find((x) => x.id === 'old'); return { v: N.P.v, ver: d && d.ver, auto: d && d.auto }; });
  assert.deepEqual(m, { v: 22, ver: undefined, auto: undefined }, 'migration v22 : valeurs invalides retirées, gaine gardée');
  const vers = await page.evaluate(() => new Promise((res) => { const q = indexedDB.open('calque'); q.onsuccess = () => { const t = q.result.transaction('versions').objectStore('versions').getAll(); t.onsuccess = () => res(t.result.map((x) => x.why)); }; }));
  assert.ok(vers.some((w) => /v21/.test(w || '')), 'copie de sécurité avant mise à jour : ' + vers.join(' | '));
  await page.click('.vtab[data-view="elec"]'); await wait(page, 300);
  await page.locator('#evBar button', { hasText: 'Cheminements' }).click(); await wait(page, 300);
  await page.click('#autoTous'); await page.waitForSelector('#propValider', { timeout: 30000 }); await wait(page, 200);
  const prop = await page.evaluate(async () => { const N = await import('./js/noyau.js'); const p = N.ui.propRacc; return { L: p.gaines.filter((g) => g.ver === 'lisible').length, C: p.gaines.filter((g) => g.ver === 'chantier').length, len: p.len, lenC: p.lenC }; });
  assert.ok(prop.L > 0 && prop.C > 0, 'deux versions proposées'); assert.ok(prop.lenC < prop.len, 'chantier plus court');
  assert.match(await page.textContent('#hint'), /Cheminement « lisible »/);
  await page.locator('#propVue button', { hasText: 'Chantier' }).click(); await wait(page, 200);
  assert.match(await page.textContent('#hint'), /Cheminement « chantier ».*prises repiquées/s);
  await page.click('#propValider'); await wait(page, 500);
  const r = await page.evaluate(async () => {
    const N = await import('./js/noyau.js'), R = await import('./js/reseaux.js'), C = await import('./js/cheminement.js');
    const vis = (ver) => { N.S.vueGaines = ver; return { d: N.P.ducts.filter((d) => d.ver && R.ductVisible(d)).map((d) => d.ver), b: N.P.elec.filter((e) => e.ver && R.elecVisible(e)).map((e) => e.ver) }; };
    const a = vis('lisible'), b = vis('chantier');
    return { a, b, complets: N.P.circuits.map((c) => C.cheminCircuit(N.P, c.id).complet), toast: document.getElementById('toast').textContent, auto: N.P.ducts.filter((d) => d.ver).every((d) => d.auto) };
  });
  assert.ok(r.a.d.length && r.a.d.every((v) => v === 'lisible'), 'Lisible : seulement les gaines lisibles');
  assert.ok(r.b.d.length && r.b.d.every((v) => v === 'chantier'), 'Chantier : seulement les gaines chantier');
  assert.ok(r.a.b.every((v) => v === 'lisible') && r.b.b.every((v) => v === 'chantier'), 'boîtes de leur version');
  assert.deepEqual(r.complets, [true, true], 'circuits complets sur « chantier » (câbles commandés)');
  assert.ok(r.auto); assert.match(r.toast, /« lisible ».*« chantier »/s);
  /* choix dans les calques, puis une gaine tracée à la main appartient à la version affichée */
  await page.click('.vtab[data-view="plan"]'); await wait(page, 300);
  await page.evaluate(async () => { document.getElementById('btnVue').click(); });
  await wait(page, 200);
  await page.locator('#vueGaines button[data-vue-gaines="lisible"]').click(); await wait(page, 200);
  const v = await page.evaluate(async () => { const N = await import('./js/noyau.js'), R = await import('./js/reseaux.js'); const d = R.creerGaineElec({ lv: 'L0', pts: [{ x: 0, y: 0 }, { x: 50, y: 0 }] }); return { s: JSON.parse(localStorage.getItem('calque.settings')).vueGaines, ver: d.ver }; });
  assert.deepEqual(v, { s: 'lisible', ver: 'lisible' });
  assert.deepEqual(errors, []);
  await ctx.close();
});
