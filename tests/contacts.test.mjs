// Onglet Schémas (9 décembre 2026) : un contact se pose simplement et s'associe à sa bobine en touchant la bobine ;
// raccourcis : « Ajouter un contact » sous une bobine, inverser NO ↔ NF, touches A, I, D, M.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boot, fresh, wait } from './outils.mjs';

const versEcran = (page, x, y) => page.evaluate(([x, y]) => import('./js/schemaui.js').then((U) => { const v = U.ETAT_SCHEMA.V, r = document.getElementById('schCv').getBoundingClientRect(); return { x: r.left + v.ox + x * v.s, y: r.top + v.oy + y * v.s }; }), [x, y]);
const syms = (page) => page.evaluate(async () => (await import('./js/noyau.js')).P.schemas.folios.map((f) => f.syms.map((s) => [s.t, s.rep || '', s.x, s.y])));
const toucherA = async (page, x, y) => { const p = await versEcran(page, x, y); await page.mouse.click(p.x, p.y); await wait(page, 200); };
async function poserSym(page, t, x, y, fam) {
  await page.click('[data-stool="sym"]'); await wait(page, 150);
  if (fam) { await page.selectOption('#schLibFam', fam); await wait(page, 100); }
  await page.click(`#schLib [data-sym="${t}"]`); await wait(page, 150);
  await toucherA(page, x, y);
}
async function schemaVide(page) {
  await page.evaluate(async () => { const O = await import('./js/onglets.js'); await O.creerSchema(); }); await wait(page, 500);
}

test('contact posé sans question, associé en touchant sa bobine (plusieurs bobines, autre folio, Plus tard, A)', async () => {
  const { ctx, page, errors } = await fresh();
  await boot(page); await schemaVide(page);
  await poserSym(page, 'bobine_km', 100, 100, 'relais');
  await poserSym(page, 'bobine_ka', 200, 100, 'relais');
  await page.keyboard.press('Escape'); await wait(page, 100);
  /* contact posé : pas de repère deviné, bobines possibles encadrées, bandeau « Associer » */
  await poserSym(page, 'contact_no', 150, 60);
  let s = await syms(page);
  assert.deepEqual(s[0].map((x) => x.slice(0, 2)), [['bobine_km', 'KM1'], ['bobine_ka', 'KA1'], ['contact_no', '']]);
  assert.match(await page.locator('#schHint').innerText(), /Touchez la bobine/);
  /* toucher la bobine KA1 : associé, l'outil de pose reste actif */
  await toucherA(page, 200, 100);
  s = await syms(page);
  assert.equal(s[0][2][1], 'KA1'); assert.equal(s[0].length, 3, 'toucher la bobine ne pose pas un nouveau contact');
  assert.match(await page.locator('#schHint').innerText(), /Contact auxiliaire/);
  /* deuxième contact : « Plus tard », puis A (clavier) et bobine choisie par son bouton dans le bandeau */
  await toucherA(page, 250, 60);
  await page.click('#schHint button:has-text("Plus tard")'); await wait(page, 100);
  assert.equal((await syms(page))[0][3][1], '');
  await page.keyboard.press('Escape'); await wait(page, 100);
  await toucherA(page, 250, 60); // sélection du contact
  assert.match(await page.locator('#schInsp').innerText(), /Associer à une bobine/);
  await page.keyboard.press('a'); await wait(page, 100);
  await page.click('#schHint button:text-is("KM1")'); await wait(page, 200);
  assert.equal((await syms(page))[0][3][1], 'KM1');
  /* bobine sur un autre folio : on change de folio pendant l'attente et on la touche */
  await page.click('#schNouveau'); await wait(page, 200);
  await poserSym(page, 'contact_nf', 100, 60);
  await page.click('.sch-folios .chip >> nth=0'); await wait(page, 200);
  assert.match(await page.locator('#schHint').innerText(), /Touchez la bobine/);
  await toucherA(page, 100, 100);
  assert.equal((await syms(page))[1][0][1], 'KM1');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('raccourcis : une seule bobine → associé tout de suite ; « Ajouter un contact » sous la bobine ; inverser NO ↔ NF ; D et M', async () => {
  const { ctx, page, errors } = await fresh();
  await boot(page); await schemaVide(page);
  await poserSym(page, 'bobine_km', 100, 100, 'relais');
  await poserSym(page, 'contact_no', 150, 60);
  assert.equal((await syms(page))[0][1][1], 'KM1');
  assert.doesNotMatch(await page.locator('#schHint').innerText(), /Touchez la bobine/);
  await page.keyboard.press('Escape'); await wait(page, 100);
  /* deuxième bobine, puis « Ajouter un contact » depuis son panneau : le contact lui appartient directement */
  await poserSym(page, 'bobine_ka', 200, 100, 'relais');
  await page.keyboard.press('Escape'); await wait(page, 100);
  await toucherA(page, 200, 100);
  await page.click('#schInsp button:has-text("Contact NF")'); await wait(page, 150);
  assert.match(await page.locator('#schHint').innerText(), /de KA1/);
  await toucherA(page, 250, 60);
  let s = await syms(page);
  assert.deepEqual(s[0][3].slice(0, 2), ['contact_nf', 'KA1']);
  assert.doesNotMatch(await page.locator('#schHint').innerText(), /Touchez la bobine/);
  await page.keyboard.press('Escape'); await wait(page, 100);
  /* inverser NO ↔ NF (bouton puis touche I) */
  await toucherA(page, 250, 60);
  await page.click('#schInsp button:has-text("Inverser en NO")'); await wait(page, 150);
  assert.equal((await syms(page))[0][3][0], 'contact_no');
  await page.keyboard.press('i'); await wait(page, 150);
  assert.equal((await syms(page))[0][3][0], 'contact_nf');
  /* D : dupliquer (même bobine), M : miroir */
  await page.keyboard.press('d'); await wait(page, 150);
  s = await syms(page);
  assert.deepEqual(s[0][4].slice(0, 3), ['contact_nf', 'KA1', 270]);
  await page.keyboard.press('m'); await wait(page, 150);
  assert.equal(await page.evaluate(async () => (await import('./js/noyau.js')).P.schemas.folios[0].syms[4].mir), true);
  assert.deepEqual(errors, []);
  await ctx.close();
});
