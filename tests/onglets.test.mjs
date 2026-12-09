// Onglets du haut et types de documents (9 décembre 2026) : Plan, 3D, Tableau, Schémas en haut ; mode chantier en réglage ;
// calculs dans le Menu ; « Créer un schéma » sans plan du bâtiment ; correction du plantage au survol d'un onglet Schémas vide.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boot, fresh, wait } from './outils.mjs';

const onglets = (page) => page.$$eval('.vtab', (bs) => bs.filter((b) => !b.hidden).map((b) => b.dataset.view));
const etat = (page) => page.evaluate(async () => { const N = await import('./js/noyau.js'); return { vue: N.ui.view, seul: !!N.P.seulSchemas, folios: N.P.schemas.folios.length, nom: N.P.name }; });
const incidents = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('calque.incidents') || '[]').filter((i) => !i.essai).map((i) => i.msg));

test('onglet Schémas d’un nouveau plan (aucun folio) : survoler et toucher la feuille ne plante plus', async () => {
  const { ctx, page, errors } = await fresh();
  await boot(page);
  await page.evaluate(async () => { const S = await import('./js/stockage.js'); await S.newPlan(); }); await wait(page, 300);
  await page.click('.vtab[data-view="schema"]'); await wait(page, 400);
  const b = await page.$eval('#schCv', (e) => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await page.mouse.move(b.x, b.y); await page.mouse.move(b.x + 30, b.y + 20); await page.mouse.click(b.x, b.y); await wait(page, 200);
  assert.deepEqual(errors, []); assert.deepEqual(await incidents(page), []);
  await ctx.close();
});

test('onglets du haut : Plan, 3D, Tableau, Schémas ; mode chantier marche/arrêt dans le Menu ; calculs par le Menu avec Retour', async () => {
  const { ctx, page, errors } = await fresh();
  await boot(page);
  assert.deepEqual(await onglets(page), ['plan', '3d', 'elec', 'schema']);
  /* mode chantier : allumé → onglet visible et ouvert ; éteint → onglet masqué, retour au plan ; réglage gardé */
  await page.click('#btnMenu'); await page.click('#menuPop [role=switch]:has-text("Mode chantier")'); await wait(page, 400);
  assert.deepEqual(await onglets(page), ['plan', '3d', 'elec', 'schema', 'chantier']);
  assert.equal((await etat(page)).vue, 'chantier');
  assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem('calque.settings'))).chantier, true);
  await page.click('#btnMenu');
  assert.equal(await page.getAttribute('#menuPop [role=switch]:has-text("Mode chantier")', 'aria-checked'), 'true');
  await page.click('#menuPop [role=switch]:has-text("Mode chantier")'); await wait(page, 400);
  assert.deepEqual(await onglets(page), ['plan', '3d', 'elec', 'schema']);
  assert.equal((await etat(page)).vue, 'plan');
  /* calculs : depuis la 3D, puis Retour à la 3D */
  await page.click('.vtab[data-view="3d"]'); await wait(page, 300);
  await page.click('#btnMenu'); await page.click('#menuPop button:has-text("Comprendre les calculs")'); await wait(page, 300);
  assert.equal((await etat(page)).vue, 'calculs'); assert.equal(await page.locator('#calculsView').isVisible(), true);
  await page.click('#calculsView button:has-text("Retour")'); await wait(page, 300);
  assert.equal((await etat(page)).vue, '3d');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('« Créer un schéma » : document sans plan du bâtiment, seul l’onglet Schémas, gardé après rechargement, puis plan ajouté', async () => {
  const { ctx, page, errors } = await fresh();
  await boot(page);
  await page.click('#btnMenu'); await page.click('#menuPop button:has-text("Créer un schéma")'); await wait(page, 800);
  assert.deepEqual(await etat(page), { vue: 'schema', seul: true, folios: 1, nom: 'Nouveau schéma' });
  assert.deepEqual(await onglets(page), ['schema']);
  /* pas d'import « Depuis le tableau » sans plan */
  assert.equal(await page.locator('#schemaView button:has-text("Depuis le tableau")').count(), 0);
  /* une autre vue demandée reste sur les schémas */
  await page.evaluate(async () => (await import('./js/tableau.js')).setView('3d')); await wait(page, 200);
  assert.equal((await etat(page)).vue, 'schema');
  /* enregistré : rouvert tel quel */
  await page.evaluate(async () => (await import('./js/stockage.js')).saveNow());
  await boot(page);
  assert.deepEqual(await etat(page), { vue: 'schema', seul: true, folios: 1, nom: 'Nouveau schéma' });
  assert.deepEqual(await onglets(page), ['schema']);
  /* il figure dans Mes plans, qui propose aussi « Créer un schéma » */
  await page.click('#btnMenu'); await page.click('#menuPop button:has-text("Mes plans")'); await wait(page, 300);
  assert.match(await page.locator('#modal').innerText(), /Nouveau schéma/);
  assert.equal(await page.locator('#modal button:has-text("Créer un schéma")').count(), 1);
  await page.keyboard.press('Escape'); await page.evaluate(async () => (await import('./js/interface.js')).closeModal()); await wait(page, 200);
  /* ajouter un plan du bâtiment : tous les onglets, schémas gardés */
  await page.click('#btnMenu'); await page.click('#menuPop button:has-text("Ajouter un plan du bâtiment")'); await wait(page, 400);
  assert.deepEqual(await etat(page), { vue: 'plan', seul: false, folios: 1, nom: 'Nouveau schéma' });
  assert.deepEqual(await onglets(page), ['plan', '3d', 'elec', 'schema']);
  /* ouvrir un plan ordinaire après un schéma seul : retour aux onglets du plan */
  await page.evaluate(async () => { const O = await import('./js/onglets.js'); await O.creerSchema(); }); await wait(page, 400);
  await page.evaluate(async () => (await import('./js/stockage.js')).openSample()); await wait(page, 400);
  assert.equal((await etat(page)).vue, 'plan'); assert.deepEqual(await onglets(page), ['plan', '3d', 'elec', 'schema']);
  assert.deepEqual(errors, []); assert.deepEqual(await incidents(page), []);
  await ctx.close();
});
