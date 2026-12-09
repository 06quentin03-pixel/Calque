// Mode « Tester » des schémas (9 décembre 2026) : automaintien (S2 marche, KM1 en parallèle), à la souris et au doigt
// avec le réglage Apple Pencil.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boot, fresh, wait } from './outils.mjs';

async function circuit(page, pencil) {
  await page.evaluate(async (pencil) => {
    const O = await import('./js/onglets.js'); await O.creerSchema();
    const N = await import('./js/noyau.js'), I = await import('./js/interaction.js');
    if (pencil) { N.S.pencil = true; N.S.pencilSeen = true; }
    const P = (id, x, y, num) => ({ id, t: 'pot', x, y, rot: 0, num });
    const f = N.P.schemas.folios[0];
    f.syms.push(P('p1', 50, 20, '24V'), { id: 's1', t: 'bp_nf', x: 50, y: 50, rot: 0, rep: 'S1' }, { id: 's2', t: 'bp_no', x: 50, y: 90, rot: 0, rep: 'S2' },
      { id: 'k', t: 'contact_no', x: 80, y: 90, rot: 0, rep: 'KM1' }, { id: 'b', t: 'bobine_km', x: 50, y: 140, rot: 0, rep: 'KM1' }, P('p2', 50, 170, '0V'));
    f.fils.push({ id: 'a', pts: [{ x: 50, y: 20 }, { x: 50, y: 40 }] }, { id: 'c', pts: [{ x: 50, y: 60 }, { x: 50, y: 80 }] }, { id: 'c2', pts: [{ x: 50, y: 70 }, { x: 80, y: 70 }, { x: 80, y: 80 }] },
      { id: 'd', pts: [{ x: 50, y: 100 }, { x: 50, y: 130 }] }, { id: 'd2', pts: [{ x: 80, y: 100 }, { x: 80, y: 115 }, { x: 50, y: 115 }] }, { id: 'e', pts: [{ x: 50, y: 150 }, { x: 50, y: 170 }] });
    I.commit(); (await import('./js/schemaui.js')).majTout();
  }, pencil);
  await wait(page, 300);
  await page.click('#schTester'); await wait(page, 300);
}
const ecran = (page, x, y) => page.evaluate(([x, y]) => import('./js/schemaui.js').then((U) => { const v = U.ETAT_SCHEMA.V, r = document.getElementById('schCv').getBoundingClientRect(); return { x: r.left + v.ox + x * v.s, y: r.top + v.oy + y * v.s }; }), [x, y]);
const km1 = (page) => page.evaluate(() => import('./js/schemaui.js').then((U) => U.ETAT_SCHEMA.simR.charges.find((c) => c.rep === 'KM1').on));

test('automaintien à la souris : S2 appuyé puis lâché, KM1 reste enclenché ; S1 l’arrête', async () => {
  const { ctx, page, errors } = await fresh();
  await boot(page); await circuit(page, false);
  const q = await ecran(page, 50, 90);
  await page.mouse.move(q.x, q.y); await page.mouse.down(); await wait(page, 150);
  assert.equal(await km1(page), true);
  await page.mouse.up(); await wait(page, 150);
  assert.equal(await km1(page), true, 'automaintien');
  const r = await ecran(page, 50, 50);
  await page.mouse.move(r.x, r.y); await page.mouse.down(); await wait(page, 100); await page.mouse.up(); await wait(page, 150);
  assert.equal(await km1(page), false, 'S1 arrête');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('automaintien au doigt avec le réglage Apple Pencil : le doigt appuie sur S2 en mode Tester', async () => {
  const { ctx, page, errors } = await fresh({ touch: true });
  await boot(page); await circuit(page, true);
  const q = await ecran(page, 50, 90);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: q.x, y: q.y }] }); await wait(page, 150);
  assert.equal(await km1(page), true, 'le doigt appuie sur S2');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(page, 150);
  assert.equal(await km1(page), true, 'automaintien');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('étiquette de potentiel posée directement sur une borne : reliée ; numéros des fils inchangés', async () => {
  const SIM = await import('../js/simulation.js'), SC = await import('../js/schema.js');
  const f = { id: 'f', titre: 'F', type: 'developpe', textes: [], syms: [{ id: 'g', t: 'alim', x: 100, y: 100, rot: 0, rep: 'G1' }],
    fils: [{ id: 'w1', pts: [{ x: 95, y: 115 }, { x: 95, y: 140 }] }, { id: 'w2', pts: [{ x: 105, y: 115 }, { x: 105, y: 140 }] }] };
  const sch = { folios: [f] };
  const avant = SC.listeFils(sch).map((x) => x.nom);
  assert.equal(SIM.simuler(sch).charges.find((c) => c.rep === 'G1').on, false);
  f.syms.push({ id: 'p1', t: 'pot', x: 95, y: 85, rot: 270, num: 'L' }, { id: 'p2', t: 'pot', x: 105, y: 85, rot: 270, num: 'N' });
  const r = SIM.simuler(sch);
  assert.equal(r.charges.find((c) => c.rep === 'G1').on, true, 'G1 alimentée par les étiquettes posées sur ses bornes');
  assert.deepEqual(r.alertes, []);
  assert.deepEqual(SC.listeFils(sch).map((x) => x.nom), avant, 'la liste des fils ne change pas');
  const eq = SC.equipotentielles(sch);
  assert.equal(eq.parBorne.get('g:0').nom, 'L'); assert.equal(eq.parBorne.get('g:1').nom, 'N');
  /* plus de « borne non raccordée » pour L et N */
  assert.ok(!SC.controlesSchema(sch).some((x) => x.sym === 'g' && /L|N/.test(x.msg) && /raccord/.test(x.msg)));
});

test('bouton « Brancher sur le secteur (L et N) » d’une alimentation, puis Tester', async () => {
  const { ctx, page, errors } = await fresh();
  await boot(page);
  await page.evaluate(async () => {
    const O = await import('./js/onglets.js'); await O.creerSchema();
    const N = await import('./js/noyau.js'), I = await import('./js/interaction.js');
    N.P.schemas.folios[0].syms.push({ id: 'g', t: 'alim', x: 100, y: 100, rot: 0, rep: 'G1' });
    I.commit(); const U = await import('./js/schemaui.js'); U.allerFolio(0, 'g');
  });
  await wait(page, 300);
  await page.click('#schInsp button:has-text("Brancher sur le secteur")'); await wait(page, 200);
  const pots = await page.evaluate(async () => (await import('./js/noyau.js')).P.schemas.folios[0].syms.filter((s) => s.t === 'pot').map((s) => [s.num, s.x, s.y, s.rot]));
  assert.deepEqual(pots, [['L', 95, 85, 270], ['N', 105, 85, 270]]);
  assert.equal(await page.locator('#schInsp button:has-text("Brancher sur le secteur")').count(), 0, 'le bouton disparaît une fois branchée');
  await page.click('#schTester'); await wait(page, 300);
  assert.equal(await page.evaluate(() => import('./js/schemaui.js').then((U) => U.ETAT_SCHEMA.simR.charges.find((c) => c.rep === 'G1').on)), true);
  assert.deepEqual(errors, []);
  await ctx.close();
});
