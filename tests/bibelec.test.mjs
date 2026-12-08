/* Fiches des composants (js/bibelec.js, js/bibelecfiches.js) : composants, rattachement des symboles de Calque et de
   QElectroTech, caractéristiques saisies (format v21), nomenclature, écran (fiche simple / détaillée, saisie). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fresh, boot, seedPlan, wait } from './outils.mjs';
import * as B from '../js/bibelec.js';
import { FICHES } from '../js/bibelecfiches.js';
import { SYMBOLES, SYM_BY } from '../js/schemasymboles.js';
import { QET } from '../js/schemaqet.js';
import * as SC from '../js/schema.js';

test('composants : identifiants uniques, chaque fiche complète, caractéristiques bien formées, aucune valeur proposée', () => {
  const ids = B.COMPOSANTS.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const c of B.COMPOSANTS) {
    const f = FICHES[c.id]; assert.ok(f, 'fiche ' + c.id);
    for (const k of ['but', 'marche', 'principe', 'raccord']) assert.ok(typeof f[k] === 'string' && f[k].length > 30, `${c.id}.${k}`);
    assert.ok(Array.isArray(f.vig) && f.vig.length, c.id + '.vig'); assert.ok(Array.isArray(f.normes), c.id + '.normes');
    const ks = c.car.map((x) => x.k); assert.equal(new Set(ks).size, ks.length, 'clés uniques ' + c.id);
    for (const x of c.car) {
      assert.match(x.k, /^[a-z][a-z0-9_]{0,15}$/i); assert.ok(['n', 'c', 't'].includes(x.type));
      assert.ok(!('v' in x) && !('defaut' in x), 'aucune valeur fournie par Calque');
      if (x.type === 'c') assert.ok(x.choix.length >= 2);
    }
  }
  assert.deepEqual(Object.keys(FICHES).sort(), ids.slice().sort(), 'pas de fiche orpheline');
});

test('rattachement : tous les symboles de Calque, symboles QElectroTech reconnus d’après leur nom et leur rôle', () => {
  for (const d of SYMBOLES) assert.ok(B.composantDe(d), 'symbole de Calque sans fiche : ' + d.t);
  const de = (re) => { const d = QET.find((x) => re.test(x.n)); assert.ok(d, String(re)); const c = B.composantDe(d); return c && c.id; };
  assert.equal(de(/^Disjoncteur différentiel$/), 'differentiel');
  assert.equal(de(/^Disjoncteur Magnéto-thermique GV$/), 'disjoncteur_moteur');
  assert.equal(de(/^Relais thermique tripolaire|^Relais thermique mono/), 'relais_thermique');
  assert.equal(de(/^Arr[eê]t d'urgence \(NF\)/), 'arret_urgence');
  assert.equal(de(/^Capteur inductif NO/), 'detecteur');
  assert.equal(de(/^Télérupteur$/), 'telerupteur');
  assert.equal(de(/^Bobine tempo travail/), 'relais_temporise');
  assert.equal(de(/^Interrupteur rotatif 1-0-2/), 'commutateur');
  assert.equal(de(/^Moteur triphasé$/), 'moteur_tri');
  assert.equal(de(/^Prise 16 A/), 'prise');
  /* haute tension : pas de fiche (les fiches décrivent des appareils basse tension) */
  for (const d of QET.filter((x) => x.qcat === 'a450')) assert.equal(B.composantDe(d), null, d.n);
  /* environ 600 symboles de la collection ont une fiche */
  assert.ok(QET.filter((d) => B.composantDe(d)).length > 500);
});

test('caractéristiques saisies : lecture, nettoyage du format v21, texte court, nomenclature', () => {
  const c = B.COMP_BY.get('disjoncteur'), In = c.car.find((x) => x.k === 'in'), courbe = c.car.find((x) => x.k === 'courbe');
  assert.equal(B.lireValeur(In, '16'), 16); assert.equal(B.lireValeur(In, '0,5'), 0.5); assert.equal(B.lireValeur(In, ''), null); assert.equal(B.lireValeur(In, 'seize'), undefined); assert.equal(B.lireValeur(In, '-3'), undefined);
  assert.equal(B.lireValeur(courbe, 'C'), 'C'); assert.equal(B.lireValeur(courbe, 'Z'), undefined);
  assert.deepEqual(B.nettoyerCar({ in: { v: 16, st: 'saisie' }, 'mauvaise clé': { v: 1 }, vide: { v: '' }, nan: { v: NaN }, ver: { v: 'x', st: 'verifiee' }, src: { v: 2, st: 'verifiee', src: 'plaque' } }),
    { in: { v: 16, st: 'saisie' }, ver: { v: 'x', st: 'saisie' }, src: { v: 2, st: 'verifiee', src: 'plaque' } });
  assert.equal(B.nettoyerCar({}), null); assert.equal(B.nettoyerCar([1]), null);
  assert.equal(B.texteCar(SYM_BY.get('disj2'), { courbe: { v: 'C', st: 'saisie' }, in: { v: 16, st: 'saisie' } }), 'In 16 A · courbe C');
  /* nettoyerSchemas garde les caractéristiques valides */
  const sch = SC.nettoyerSchemas({ folios: [{ id: 'f1', titre: 'T', type: 'developpe', syms: [{ id: 's1', t: 'disj2', x: 50, y: 50, rep: 'Q1', car: { in: { v: 10, st: 'saisie' }, x: 'abc' } }], fils: [], textes: [] }] });
  assert.deepEqual(sch.folios[0].syms[0].car, { in: { v: 10, st: 'saisie' } });
  const n = SC.nomenclature(sch); assert.equal(n.lignes[0].car, 'In 10 A');
});

test('écran : fiche depuis la bibliothèque et depuis le symbole posé (simple, détaillée), saisie des caractéristiques, nomenclature, migration v20 → v21', async () => {
  const { ctx, page, errors } = await fresh();
  /* plan v20 avec un schéma : migré en v21 sans perte */
  await seedPlan(ctx, { v: 20, id: 'pF', name: 'Fiches', levels: [{ id: 'L0', name: 'RDC', elev: 0, h: 250, slab: 20 }], nodes: [], walls: [], openings: [], items: [], elec: [], rooms: [], dims: [], texts: [], circuits: [], rcds: [], links: [], ducts: [], install: { kva: 9 }, doc: { revisions: [] }, calques: {}, vues: [],
    schemas: { folios: [{ id: 'f1', titre: 'Commande', type: 'developpe', syms: [{ id: 's1', t: 'disj2', x: 60, y: 60, rep: 'Q1' }], fils: [], textes: [] }] } });
  await boot(page);
  const v = await page.evaluate(async () => { const N = await import('./js/noyau.js'); return { v: N.P.v, n: N.P.schemas.folios[0].syms.length }; });
  assert.deepEqual(v, { v: 21, n: 1 });
  /* MIGRATIONS[20] : seules les caractéristiques sont nettoyées ; un symbole de type inconnu n'est jamais retiré */
  const m = await page.evaluate(async () => { const St = await import('./js/stockage.js');
    const p = { schemas: { folios: [{ id: 'f', syms: [{ id: 'a', t: 'type_inconnu', x: 0, y: 0, car: { in: { v: 'x' }, '?': { v: 1 } } }, { id: 'b', t: 'disj2', x: 0, y: 0, car: { vide: { v: '' } } }] }] } };
    return St.MIGRATIONS[20](p).schemas.folios[0].syms; });
  assert.deepEqual(m, [{ id: 'a', t: 'type_inconnu', x: 0, y: 0, car: { in: { v: 'x', st: 'saisie' } } }, { id: 'b', t: 'disj2', x: 0, y: 0 }]);
  await page.click('.vtab[data-view=schema]'); await wait(page, 300);
  /* bibliothèque : bouton ⓘ → fiche simple, puis détaillée, puis « Poser ce symbole » */
  await page.click('[data-stool="sym"]'); await wait(page, 200);
  await page.selectOption('#schLibFam', 'protection'); await wait(page, 300);
  await page.click('#schLib .card-w:has([data-sym="disjmot"]) .fiche'); await wait(page, 300);
  let txt = await page.$eval('#modal', (x) => x.textContent);
  assert.match(txt, /Disjoncteur moteur/); assert.match(txt, /À quoi ça sert/); assert.match(txt, /En mode « Tester »/); assert.doesNotMatch(txt, /Points de vigilance/);
  await page.click('#modal .seg button:has-text("Détaillée")'); await wait(page, 300);
  txt = await page.$eval('#modal', (x) => x.textContent);
  assert.match(txt, /Points de vigilance/); assert.match(txt, /Références/); assert.match(txt, /texte n’a pas été consulté/);
  assert.equal(await page.evaluate(async () => (await import('./js/noyau.js')).S.ficheNiveau), 'detail');
  await page.click('#modal button:has-text("Poser ce symbole")'); await wait(page, 200);
  assert.equal(await page.evaluate(async () => (await import('./js/schemaui.js')).ETAT_SCHEMA.place), 'disjmot');
  await page.keyboard.press('Escape'); await wait(page, 100);
  /* symbole posé : saisie des caractéristiques */
  await page.evaluate(async () => { const U = await import('./js/schemaui.js'); U.ETAT_SCHEMA.tool = 'select'; U.ETAT_SCHEMA.place = null; U.ETAT_SCHEMA.sel = new Set(['s1']); U.majTout(); }); await wait(page, 300);
  assert.match(await page.$eval('#schInsp', (x) => x.textContent), /Fiche du composant/);
  await page.fill('#sch-car-in', '16'); await page.press('#sch-car-in', 'Enter'); await wait(page, 200);
  await page.click('#schInsp .carac .chip:text-is("C")'); await wait(page, 200);
  await page.fill('#sch-car-icn', 'beaucoup'); await page.press('#sch-car-icn', 'Enter'); await wait(page, 200);
  const car = await page.evaluate(async () => JSON.parse(JSON.stringify((await import('./js/noyau.js')).P.schemas.folios[0].syms[0].car)));
  assert.deepEqual(car, { in: { v: 16, st: 'saisie' }, courbe: { v: 'C', st: 'saisie' } }, 'valeur invalide refusée');
  /* la fiche de l'appareil posé reprend les valeurs saisies */
  await page.click('#schInsp button:has-text("ⓘ")'); await wait(page, 300);
  assert.match(await page.$eval('#modal', (x) => x.textContent), /In 16 A · courbe C/);
  await page.evaluate(async () => (await import('./js/interface.js')).closeModal());
  /* nomenclature */
  const nom = await page.evaluate(async () => { const S = await import('./js/schema.js'), N = await import('./js/noyau.js'); return S.nomenclature(N.P.schemas).lignes[0].car; });
  assert.equal(nom, 'In 16 A · courbe C');
  /* effacer une valeur */
  await page.fill('#sch-car-in', ''); await page.press('#sch-car-in', 'Enter'); await wait(page, 200);
  assert.deepEqual(await page.evaluate(async () => JSON.parse(JSON.stringify((await import('./js/noyau.js')).P.schemas.folios[0].syms[0].car))), { courbe: { v: 'C', st: 'saisie' } });
  assert.deepEqual(errors, []);
  await ctx.close();
});
