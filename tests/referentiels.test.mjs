/* Références des normes (js/referentiels.js) : normes citées et leur statut, règles des contrôles des schémas,
   versions imprimées ; écran (Listes › Normes, règle de chaque constat, fiche), dossier PDF des schémas. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fresh, boot, wait, ROOT } from './outils.mjs';
import * as R from '../js/referentiels.js';
import { FICHES } from '../js/bibelecfiches.js';
import * as V from '../js/elecverif.js';
import * as S from '../js/schema.js';

test('normes citées : toutes répertoriées, seule la NF C 15-100 est appliquée (extrait Legrand)', () => {
  assert.equal(new Set(R.NORMES.map((n) => n.ref)).size, R.NORMES.length);
  for (const [id, f] of Object.entries(FICHES)) for (const x of f.normes) {
    const refs = R.referencesDans(x); assert.ok(refs.length, `${id} : « ${x} » sans référence reconnue`);
    for (const r of refs) assert.ok(R.NORME_BY.has(r), `${id} : ${r} non répertoriée dans referentiels.js`);
  }
  assert.deepEqual(R.NORMES.filter((n) => n.statut === 'extrait').map((n) => n.ref), ['NF C 15-100']);
  for (const n of R.NORMES) {
    assert.ok(n.source && n.edition && n.titre, n.ref);
    if (n.statut === 'cite') { assert.match(n.source, /non consulté/); assert.equal(n.edition, 'édition non consultée'); }
  }
  assert.match(R.NORME_BY.get('NF C 15-100').source, /MM224003/); assert.match(R.NORME_BY.get('NF C 15-100').edition, /23 août 2024/);
  assert.deepEqual(R.referencesDans('NF EN 60947-2 et NF EN 60947-4-1 (appareils)'), ['NF EN 60947-2', 'NF EN 60947-4-1']);
  assert.match(R.statutNorme('NF EN 60898-1'), /texte non consulté/);
});

test('contrôles des schémas : chaque constat a sa règle (source, édition, version) ; chaque règle est utilisée', () => {
  const ids = R.CONTROLES_SCHEMA.map((r) => r.id); assert.equal(new Set(ids).size, ids.length);
  for (const r of R.CONTROLES_SCHEMA) { assert.ok(r.v >= 1 && r.nom && r.detail && r.source && r.edition, r.id); assert.match(r.source, /pas une règle de norme/); }
  const src = ['schema.js', 'elecverif.js'].map((f) => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')).join('\n');
  for (const id of ids) assert.ok(src.includes(`'${id}'`), `règle ${id} jamais produite`);
  /* constats d'un schéma volontairement faux : tous rattachés à une règle connue */
  const sch = { folios: [] }; S.appliquerModele(sch, 'relais_qet'); S.appliquerModele(sch, 'demarrage');
  const f = sch.folios[0], l = f.syms.find((s) => s.t === 'pot' && s.num === 'L');
  f.syms.push({ id: 'zN', t: 'pot', x: l.x, y: l.y, rot: l.rot, num: 'N' }); f.fils.pop(); f.syms.push({ id: 'rv', t: 'renvoi', x: 300, y: 100, rot: 0, num: 'R9' });
  const c = V.controlerTout(sch); assert.ok(c.length >= 3);
  for (const x of c) assert.ok(R.regleSchema(x.regle), `constat sans règle : ${x.msg}`);
  assert.match(R.texteVersions(), /Calque-règles .* Calque-contrôles-schémas .* Calque-fiches/);
});

test('écran : Listes › Normes, règle de chaque constat, références de la fiche, dossier PDF des schémas', async () => {
  const { ctx, page, errors } = await fresh();
  await boot(page);
  await page.click('.vtab[data-view=schema]'); await wait(page, 300);
  await page.evaluate(async () => (await import('./js/schemaui.js')).ouvrirListes('ref')); await wait(page, 300);
  assert.equal(await page.locator('#modal tr[data-norme="NF C 15-100"]').count(), 1);
  assert.equal(await page.locator('#modal tr[data-norme]').count(), R.NORMES.length);
  assert.match(await page.$eval('#modal', (x) => x.textContent), /Calque-contrôles-schémas/);
  /* contrôles : le folio d'exercice du plan d'exemple donne des constats avec leur règle */
  await page.click('#modal .seg button:has-text("Contrôles")'); await wait(page, 300);
  assert.ok(await page.locator('#modal .ev-chk[data-regle="rac_court_circuit"]').count() >= 1);
  await page.click('#modal .ev-chk[data-regle="rac_tension"] summary'); await wait(page, 150);
  assert.match(await page.$eval('#modal .ev-chk[data-regle="rac_tension"]', (x) => x.textContent), /Tension du récepteur — rac_tension, version 1.*pas une règle de norme/);
  await page.evaluate(async () => (await import('./js/interface.js')).closeModal());
  /* fiche détaillée : statut de chaque norme citée */
  await page.evaluate(async () => { const N = await import('./js/noyau.js'), U = await import('./js/schemaui.js'); N.S.ficheNiveau = 'detail';
    const fs = N.P.schemas.folios; const i = fs.findIndex((f) => f.syms.some((s) => s.t === 'disj2')); U.ETAT_SCHEMA.fi = i; U.ETAT_SCHEMA.sel = new Set([fs[i].syms.find((s) => s.t === 'disj2').id]); U.majTout(); });
  await wait(page, 300);
  await page.click('#schInsp button:has-text("ⓘ")'); await wait(page, 400);
  const fiche = await page.$eval('#modal', (x) => x.textContent);
  assert.match(fiche, /NF EN 60898-1 : citée pour information : texte non consulté/); assert.match(fiche, /NF C 15-100 : tableaux recopiés de l’extrait Legrand/);
  await page.evaluate(async () => (await import('./js/interface.js')).closeModal());
  /* dossier PDF : une page de plus pour les contrôles */
  const n = await page.evaluate(async () => { const U = await import('./js/schemaui.js'), N = await import('./js/noyau.js'); const r = await U.dossierPdf(); return { pages: r.pages, folios: N.P.schemas.folios.length }; });
  assert.ok(n.pages >= n.folios + 3, JSON.stringify(n));
  /* onglet Tableau › contrôle : la liste des normes y est aussi */
  const t = await page.evaluate(async () => { const U = await import('./js/reglesui.js'); return U.referencesView().textContent; });
  assert.match(t, /Normes citées dans Calque/);
  assert.deepEqual(errors, []);
  await ctx.close();
});
