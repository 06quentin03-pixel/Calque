// Demande du 11 décembre 2026 : supprimer d'un coup les cheminements posés par « Raccorder » (tous les circuits, ou un seul).
// Lancer :  node --test tests/suppression.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appliquerSuppression, cheminementsASupprimer } from '../js/cheminement.js';
import { fresh, boot, wait } from './outils.mjs';

/* tableau, deux circuits, une boîte automatique, une boîte posée à la main, un câble RJ45, un conduit de VMC */
function plan() {
  const e = (id, type, x, y, cid, o) => Object.assign({ id, lv: 'L0', type, x, y, rot: 0, h: 30, cid: cid || null }, o || {});
  const g = (id, a, b, o) => Object.assign({ id, lv: 'L0', sys: 'elec', a, b, pts: [{ x: 0, y: 0 }, { x: 100, y: 0 }] }, o || {});
  return {
    elec: [e('T', 'tableau', 0, 0), e('bx', 'derivation', 100, 0, null, { auto: true, h: null }), e('bm', 'derivation', 300, 0, null, { h: null }),
      e('p1', 'pc', 100, 100, 'c1'), e('p2', 'pc', 200, 100, 'c1'), e('l1', 'pl', 300, 100, 'c2'), e('com', 'com', 0, 50), e('rj', 'rj45', 50, 50)],
    ducts: [
      g('a1', 'T', 'bx', { cid: 'c1', cids: ['c2'], auto: true }), // gaine partagée par deux circuits
      g('a2', 'bx', 'p1', { cid: 'c1', auto: true }), g('a3', 'bx', 'p2', { cid: 'c1', auto: true }),
      g('a4', 'bx', 'bm', { cid: 'c2', auto: true }), g('m1', 'bm', 'l1', { cid: 'c2' }), // m1 : tracée à la main
      g('rj1', 'com', 'rj'), { id: 'v1', lv: 'L0', sys: 'vmc', pts: [{ x: 0, y: 0 }, { x: 0, y: 99 }] }],
    circuits: [{ id: 'c1' }, { id: 'c2' }],
  };
}

test('suppression (sans écran) : un circuit, gaine partagée gardée, boîte automatique retirée quand elle ne sert plus', () => {
  const p = plan();
  const r1 = cheminementsASupprimer(p, { cid: 'c1' });
  assert.deepEqual(r1.suppr.sort(), ['a2', 'a3'], 'les gaines du seul circuit c1');
  assert.deepEqual([...r1.retirer], [['a1', ['c2']]], 'la gaine partagée garde c2');
  assert.deepEqual(r1.boites, [], 'la boîte sert encore à c2');
  assert.equal(p.ducts.length, 7, 'plan non modifié par le calcul');
  appliquerSuppression(p, r1);
  const a1 = p.ducts.find((d) => d.id === 'a1');
  assert.equal(a1.cid, 'c2'); assert.equal(a1.cids, undefined);
  /* puis c2 : a1 et a4 supprimées (automatiques) ; m1, tracée à la main, reste ; la boîte automatique n'a plus de gaine */
  const r2 = cheminementsASupprimer(p, { cid: 'c2' });
  assert.deepEqual(r2.suppr.sort(), ['a1', 'a4']); assert.equal(r2.manuelles, 1, 'une gaine sans marque signalée');
  assert.deepEqual(r2.boites, ['bx']);
  appliquerSuppression(p, r2);
  assert.deepEqual(p.ducts.map((d) => d.id).sort(), ['m1', 'rj1', 'v1']);
  assert.ok(p.elec.some((e) => e.id === 'bm') && !p.elec.some((e) => e.id === 'bx'), 'boîte posée à la main gardée');
});

test('suppression (sans écran) : tous les circuits, avec ou sans les gaines tracées à la main ; RJ45 et VMC jamais touchés', () => {
  const p = plan();
  const r = cheminementsASupprimer(p);
  assert.deepEqual(r.suppr.sort(), ['a1', 'a2', 'a3', 'a4']); assert.equal(r.auto, 4); assert.equal(r.manuelles, 1);
  assert.deepEqual(r.boites, ['bx'], 'boîte automatique sans gaine retirée ; la boîte posée à la main (bm) reste');
  const p2 = plan(), rm = cheminementsASupprimer(p2, { manuelles: true });
  assert.deepEqual(rm.suppr.sort(), ['a1', 'a2', 'a3', 'a4', 'm1']);
  assert.deepEqual(rm.boites.sort(), ['bm', 'bx']);
  appliquerSuppression(p2, rm);
  assert.deepEqual(p2.ducts.map((d) => d.id).sort(), ['rj1', 'v1'], 'câble RJ45 et VMC gardés');
});

test('écran : Cheminements › « Supprimer » d’un circuit puis « Supprimer tous les cheminements », confirmation et Annuler (plan d’exemple)', async () => {
  const { ctx, page, errors } = await fresh();
  await boot(page);
  await page.evaluate(async () => { const S = await import('./js/stockage.js'); await S.openSample(); });
  await wait(page, 600);
  const etat = () => page.evaluate(async () => {
    const N = await import('./js/noyau.js'), C = await import('./js/cheminement.js');
    return { auto: N.P.ducts.filter((d) => d.auto).length, total: N.P.ducts.length, boites: N.P.elec.filter((e) => e.auto).length, tous: C.cheminementsASupprimer(N.P) };
  });
  const avant = await etat();
  assert.ok(avant.auto > 0 && avant.boites > 0, 'le plan d’exemple a des gaines et des boîtes posées par le moteur');
  await page.click('.vtab[data-view="elec"]'); await wait(page, 300);
  await page.locator('#evBar button', { hasText: 'Cheminements' }).click(); await wait(page, 300);
  /* un circuit : le premier bouton « Supprimer » d'une ligne */
  const ligne = page.locator('tr[data-cid]', { has: page.locator('button', { hasText: /^Supprimer$/ }) }).first();
  const cid = await ligne.getAttribute('data-cid');
  const n1 = await page.evaluate(async (c) => { const N = await import('./js/noyau.js'), C = await import('./js/cheminement.js'); const r = C.cheminementsASupprimer(N.P, { cid: c }); return r.suppr.length; }, cid);
  await ligne.locator('button', { hasText: /^Supprimer$/ }).click(); await wait(page, 200);
  assert.match(await page.textContent('#modal'), /Supprimer le cheminement du circuit/);
  assert.equal((await etat()).total, avant.total, 'rien avant la confirmation');
  await page.click('#supprOk'); await wait(page, 400);
  const apres1 = await etat();
  assert.equal(apres1.total, avant.total - n1);
  assert.match(await page.textContent('#toast'), /supprimée.*Annuler/s);
  await page.click('#btnUndo'); await wait(page, 300);
  assert.equal((await etat()).total, avant.total, 'Annuler remet les gaines');
  /* gestionnaire de circuits (panneau du circuit) : bouton « Supprimer le cheminement » */
  await page.click('.vtab[data-view="plan"]'); await wait(page, 300);
  await page.evaluate(async (c) => { const N = await import('./js/noyau.js'); N.ui.sel = { t: 'circuit', id: c }; N.ui.inspOpen = true; (await import('./js/interface.js')).renderInspector(); }, cid);
  await page.locator('#insp button', { hasText: 'Supprimer le cheminement' }).click(); await wait(page, 300);
  assert.match(await page.textContent('#modal'), /Supprimer le cheminement du circuit/);
  await page.click('#supprOk'); await wait(page, 400);
  assert.equal((await etat()).total, avant.total - n1, 'même suppression depuis le panneau du circuit');
  await page.click('#btnUndo'); await wait(page, 300);
  await page.click('.vtab[data-view="elec"]'); await wait(page, 300);
  await page.locator('#evBar button', { hasText: 'Cheminements' }).click(); await wait(page, 300);
  /* tous les circuits, gaines tracées à la main gardées */
  await page.click('#supprTous'); await wait(page, 200);
  assert.match(await page.textContent('#modal'), /Supprimer tous les cheminements/);
  await page.click('#supprOk'); await wait(page, 400);
  const fin = await etat();
  assert.equal(fin.auto, 0, 'plus aucune gaine automatique'); assert.equal(fin.boites, 0, 'ni boîte automatique');
  assert.equal(fin.total, avant.total - avant.tous.suppr.length, 'gaines tracées à la main, RJ45, KNX et VMC gardées');
  assert.deepEqual(errors, []);
  await ctx.close();
});
