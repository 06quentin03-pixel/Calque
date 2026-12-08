/* Contrôles des raccordements (js/elecverif.js) : courts-circuits, terre, tension des bobines et récepteurs, moteur à qui
   il manque une phase, bornes oubliées ; écran (panneau du symbole, contrôles du folio). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fresh, boot, wait } from './outils.mjs';
import * as V from '../js/elecverif.js';
import * as S from '../js/schema.js';

const modele = (...ids) => { const sch = { folios: [] }; for (const m of ids) S.appliquerModele(sch, m); return sch; };
const constats = (sch, niv) => V.controlesRaccordements(sch).filter((x) => !niv || x.niveau === niv);
const pot = (f, num, x) => f.syms.find((s) => s.t === 'pot' && s.num === num && (x == null || s.x === x));
const bobine = (f) => f.syms.find((s) => /bobine3$/.test(s.t));

test('potentiels : jetons et tensions entre eux', () => {
  assert.equal(V.jeton('L'), 'L1'); assert.equal(V.jeton('l3'), 'L3'); assert.equal(V.jeton('24V'), 'DC+:24'); assert.equal(V.jeton('+48 V'), 'DC+:48'); assert.equal(V.jeton('0V'), 'DC-'); assert.equal(V.jeton('X12'), null);
  assert.deepEqual(V.entre('L1', 'N'), { u: 230, nat: '~', txt: 'L1 – N' });
  assert.equal(V.entre('L1', 'L3').u, 400); assert.equal(V.entre('DC+:24', 'DC-').u, 24); assert.equal(V.entre('DC+:24', 'DC-').nat, '=');
  assert.equal(V.entre('L1', 'L1'), null); assert.equal(V.entre('L1', 'PE'), null); assert.equal(V.entre('N', 'DC-'), null);
});

test('modèles de Calque : aucun constat de raccordement', () => {
  for (const m of S.MODELES) assert.deepEqual(constats(modele(m.id)).filter((x) => x.niveau !== 'suggestion'), [], m.id);
});

test('tension d’une bobine : saisie comparée à celle qu’elle peut recevoir (alternatif et continu)', () => {
  let sch = modele('relais_qet'), f = sch.folios[0];
  assert.deepEqual(V.alimentationDe(sch, bobine(f)), ['230 V ~ (L1 – N, réseau 230/400 V supposé)']);
  bobine(f).car = { uc: { v: 230, st: 'saisie' }, nat: { v: 'alternatif (~)', st: 'saisie' } }; assert.deepEqual(constats(sch), [], 'bobine 230 V ~ : rien');
  bobine(f).car = { uc: { v: 240, st: 'saisie' } }; assert.deepEqual(constats(sch), [], '240 V : écart de moins de 10 %');
  bobine(f).car = { uc: { v: 24, st: 'saisie' }, nat: { v: 'continu (=)', st: 'saisie' } };
  const e = constats(sch, 'erreur'); assert.equal(e.length, 1); assert.match(e[0].msg, /KA1 .*24 V = \(valeur saisie\) mais alimentée en 230 V ~/); assert.equal(e[0].sym, bobine(f).id); assert.equal(e[0].fi, 0);
  /* commande en 24 V continu */
  sch = modele('relais_qet'); f = sch.folios[0];
  pot(f, 'L', 60).num = '24V'; pot(f, 'N', 60).num = '0V';
  assert.deepEqual(V.alimentationDe(sch, bobine(f)), ['24 V = (24 V – 0 V)']);
  bobine(f).car = { uc: { v: 24, st: 'saisie' }, nat: { v: 'continu (=)', st: 'saisie' } }; assert.deepEqual(constats(sch, 'erreur'), []);
  bobine(f).car = { uc: { v: 24, st: 'saisie' }, nat: { v: 'alternatif (~)', st: 'saisie' } }; assert.match(constats(sch, 'erreur')[0].msg, /24 V ~ .*alimentée en 24 V =/, 'nature différente');
});

test('courts-circuits directs, terre reliée à un conducteur actif', () => {
  const sch = modele('relais_qet'), f = sch.folios[0], l = pot(f, 'L', 60);
  f.syms.push({ id: 'zN', t: 'pot', x: l.x, y: l.y, rot: l.rot, num: 'N' });
  const e = constats(sch, 'erreur'); assert.equal(e.length, 1); assert.match(e[0].msg, /L1 et N sont reliés directement : court-circuit/); assert.equal(e[0].sym, 'zN');
  f.syms.pop(); f.syms.push({ id: 'zP', t: 'pot', x: l.x, y: l.y, rot: l.rot, num: 'PE' });
  assert.match(constats(sch, 'erreur')[0].msg, /la terre \(PE\) est reliée à un conducteur actif/);
  /* deux étiquettes de même potentiel : rien */
  f.syms.pop(); f.syms.push({ id: 'zL', t: 'pot', x: l.x, y: l.y, rot: l.rot, num: 'L1' }); assert.deepEqual(constats(sch), []);
});

test('moteur triphasé sans une phase, bobine jamais alimentée, bornes oubliées', () => {
  let sch = modele('demarrage'), f = sch.folios[0];
  f.syms.splice(f.syms.indexOf(pot(f, 'L3')), 1);
  const m = constats(sch).find((x) => /moteur triphasé/.test(x.msg)); assert.ok(m, JSON.stringify(constats(sch))); assert.match(m.msg, /il manque L3/); assert.equal(m.niveau, 'avertissement');
  /* neutre retiré : la bobine ne rejoint aucune source par A2 */
  sch = modele('relais_qet'); f = sch.folios[0];
  f.syms.splice(f.syms.indexOf(pot(f, 'N', 60)), 1);
  assert.ok(constats(sch, 'avertissement').some((x) => /KA1 .*ne rejoint aucune source : la bobine ne peut jamais être alimentée/.test(x.msg)), JSON.stringify(constats(sch)));
  /* fil du retour de la lampe effacé : borne oubliée */
  sch = modele('relais_qet'); f = sch.folios[0];
  f.fils = f.fils.filter((w) => !(w.pts[0].x === 120 && w.pts[0].y === 120));
  const b = constats(sch).filter((x) => /non raccordée/.test(x.msg)); assert.equal(b.length, 1); assert.equal(b[0].niveau, 'avertissement'); assert.match(b[0].msg, /^H1 /);
  /* contrôles réunis */
  assert.ok(V.controlerTout(sch).some((x) => x.type === 'raccordement'));
});

test('écran : constats dans le panneau du symbole et du folio, folio d’exercice du plan d’exemple', async () => {
  const { ctx, page, errors } = await fresh();
  await boot(page);
  await page.click('.vtab[data-view=schema]'); await wait(page, 300);
  const fi = await page.evaluate(async () => { const N = await import('./js/noyau.js'), U = await import('./js/schemaui.js'); const fs = N.P.schemas.folios; const i = fs.findIndex((f) => /^Exercice/.test(f.titre)); U.ETAT_SCHEMA.fi = i; U.ETAT_SCHEMA.sel = new Set(); U.majTout(); return i; });
  assert.ok(fi >= 0); await wait(page, 300);
  const t = await page.$eval('#schInsp', (x) => x.textContent);
  assert.match(t, /court-circuit/); assert.match(t, /24 V = \(valeur saisie\)/);
  /* symbole : tension qu'il peut recevoir et constat */
  await page.evaluate(async () => { const N = await import('./js/noyau.js'), U = await import('./js/schemaui.js'); const f = N.P.schemas.folios[U.ETAT_SCHEMA.fi]; U.ETAT_SCHEMA.sel = new Set([f.syms.find((s) => /bobine3$/.test(s.t)).id]); U.majTout(); }); await wait(page, 300);
  const s = await page.$eval('#schInsp', (x) => x.textContent);
  assert.match(s, /Peut recevoir.*230 V ~/); assert.match(s, /mais alimentée en 230 V ~/);
  /* Listes › Contrôles */
  await page.evaluate(async () => { const U = await import('./js/schemaui.js'); U.ETAT_SCHEMA.sel = new Set(); U.majTout(); }); await wait(page, 200);
  await page.click('#schBar button:has-text("Listes"), button:has-text("Listes")'); await wait(page, 300);
  await page.click('#modal .seg button:has-text("Contrôles")'); await wait(page, 300);
  assert.match(await page.$eval('#modal', (x) => x.textContent), /court-circuit/);
  assert.deepEqual(errors, []);
  await ctx.close();
});
