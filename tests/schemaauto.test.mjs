// Schéma automatique du plan (11 décembre 2026) : schéma développé (js/schemaauto.js) et schéma de câblage
// (js/schemacablage.js) créés depuis le plan, dans l'onglet « Schémas ». Lancer :  node --test tests/schemaauto.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fresh, boot, wait } from './outils.mjs';

test('moteur : schémas développé et de câblage du plan d’exemple ; conducteurs colorés, aucun court-circuit, « Tester » allume les lampes', async () => {
  const { ctx, page, errors } = await fresh();
  await boot(page);
  const r = await page.evaluate(async () => {
    const N = await import('./js/noyau.js'), C = await import('./js/schemacablage.js'), A = await import('./js/schemaauto.js');
    const V = await import('./js/elecverif.js'), SIM = await import('./js/simulation.js'), S = await import('./js/schema.js');
    const P = N.P, avant = JSON.stringify(P);
    const cab = C.schemaCablage(P.schemas, P, {}), dev = A.schemaDeveloppe(P.schemas, P, {});
    const bilan = (res) => {
      const sch = { folios: res.folios };
      const graves = V.controlerTout(sch).filter((x) => x.regle === 'rac_court_circuit' || x.regle === 'rac_terre_active');
      let e = SIM.etatInitial(); const on0 = SIM.simuler(sch, e).charges.filter((c) => c.on).length;
      for (const f of res.folios) for (const s of f.syms) if (['inter', 'vv', 'permut'].includes(s.t)) e = SIM.actionner(sch, e, s, true) || e;
      const on1 = SIM.simuler(sch, e).charges.filter((c) => c.on).length;
      return { n: res.folios.length, graves: graves.length, on0, on1 };
    };
    const fils = cab.folios.flatMap((f) => f.fils);
    const pots = cab.folios.flatMap((f) => f.syms.filter((s) => s.t === 'pot').map((s) => s.num));
    /* repiquage des prises : une prise relie l'amont et l'aval sur ses bornes ; boîtes de dérivation : bornes X */
    const prises = cab.folios.flatMap((f) => f.syms.filter((s) => s.t === 'prise_t')).length;
    const bornes = cab.folios.flatMap((f) => f.syms.filter((s) => s.t === 'borne')).length;
    /* le schéma reste modifiable : nettoyé (comme à l'ouverture d'un plan), il garde son genre et la couleur des fils */
    const net = S.nettoyerSchemas({ folios: cab.folios.slice(0, 2) });
    return {
      cab: bilan(cab), dev: bilan(dev), circuitsCab: cab.circuits,
      autoCab: cab.folios.every((f) => f.auto === 'cablage' && f.type === 'cablage'), autoDev: dev.folios.every((f) => f.auto === 'developpe'),
      fn: fils.filter((w) => w.fn).length, fnOk: fils.every((w) => !w.fn || S.FONCTIONS_FIL.includes(w.fn)),
      pe: fils.some((w) => w.fn === 'PE'), nav: fils.some((w) => w.fn === 'NAV'), ret: fils.some((w) => w.fn === 'R'),
      /* étiquettes : L, N, PE et celles d'un seul circuit (jamais « Retour KL » commun à deux circuits) */
      potsOk: pots.every((n) => ['L', 'N', 'PE'].includes(n) || /^C\d+·/.test(n)), suites: pots.filter((n) => /^C\d+·(L|N|R|NAV)/.test(n)).length,
      prises, bornes, notice: cab.folios.some((f) => f.syms.some((s) => /selon la notice/.test(s.des || ''))),
      gardeAuto: net.folios[0].auto === 'cablage' && net.folios.some((f) => f.fils.some((w) => w.fn)),
      intact: JSON.stringify(P) === avant,
    };
  });
  assert.ok(r.cab.n >= r.circuitsCab && r.circuitsCab >= 10, `un folio de câblage (au moins) par circuit raccordé : ${r.cab.n} folios, ${r.circuitsCab} circuits`);
  assert.ok(r.dev.n >= 5, 'folios du schéma développé');
  assert.ok(r.autoCab && r.autoDev, 'folios marqués « créés depuis le plan »');
  assert.equal(r.cab.graves, 0, 'aucun court-circuit ni terre sur un actif (câblage)');
  assert.equal(r.dev.graves, 0, 'aucun court-circuit ni terre sur un actif (développé)');
  assert.ok(r.cab.on1 > r.cab.on0, 'Tester : les interrupteurs allument des lampes (câblage)');
  assert.ok(r.dev.on1 > r.dev.on0, 'Tester : les interrupteurs allument des lampes (développé)');
  assert.ok(r.fn > 100 && r.fnOk && r.pe && r.nav && r.ret, 'conducteurs avec leur fonction : terre, navettes, retours');
  assert.ok(r.potsOk, 'étiquettes propres à chaque circuit');
  assert.ok(r.suites > 0, 'circuit sur plusieurs folios : conducteurs repris par étiquette');
  assert.ok(r.prises > 5, 'prises dessinées avec leurs trois bornes');
  assert.ok(r.notice, 'appareil au raccordement inconnu : « raccordement selon la notice »');
  assert.ok(r.gardeAuto, 'genre du folio et fonction des fils conservés au nettoyage');
  assert.ok(r.intact, 'le plan n’est pas modifié');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('écran : « Schéma du plan » crée puis met à jour les folios automatiques sans toucher aux autres ; Tester ; annuler', async () => {
  const { ctx, page, errors } = await fresh();
  await boot(page);
  await page.click('.vtab[data-view=schema]'); await wait(page, 300);
  const avant = await page.evaluate(async () => { const N = await import('./js/noyau.js'); return N.P.schemas.folios.filter((f) => !f.auto).map((f) => f.id); });
  await page.click('#schAuto'); await wait(page, 200);
  await page.click('#autoCablage'); await wait(page, 500);
  const t1 = await page.textContent('#toast');
  const apres1 = await page.evaluate(async () => { const N = await import('./js/noyau.js'); return N.P.schemas.folios.map((f) => ({ id: f.id, auto: f.auto || null })); });
  assert.match(t1, /schéma de câblage/);
  const cab1 = apres1.filter((f) => f.auto === 'cablage');
  assert.ok(cab1.length >= 10, 'folios de câblage créés');
  assert.deepEqual(apres1.filter((f) => !f.auto).map((f) => f.id), avant, 'folios existants intacts et dans le même ordre');
  /* schéma développé, puis mise à jour du câblage : seuls les folios de câblage sont remplacés */
  await page.click('#schAuto'); await wait(page, 200);
  await page.click('#autoDeveloppe'); await wait(page, 500);
  await page.click('#schAuto'); await wait(page, 200);
  assert.match(await page.textContent('#autoCablage'), /Mettre à jour depuis le plan/);
  await page.click('#autoCablage'); await wait(page, 500);
  assert.match(await page.textContent('#toast'), /mis à jour/);
  const apres2 = await page.evaluate(async () => { const N = await import('./js/noyau.js'); return N.P.schemas.folios.map((f) => ({ id: f.id, auto: f.auto || null })); });
  assert.equal(apres2.filter((f) => f.auto === 'cablage').length, cab1.length, 'même nombre de folios de câblage');
  assert.ok(apres2.filter((f) => f.auto === 'cablage').every((f) => !cab1.some((g) => g.id === f.id)), 'folios de câblage recréés');
  assert.ok(apres2.some((f) => f.auto === 'developpe'), 'schéma développé gardé');
  assert.deepEqual(apres2.filter((f) => !f.auto).map((f) => f.id), avant);
  /* le folio de câblage affiché s'essaie en mode Tester */
  await page.click('#schTester'); await wait(page, 200);
  assert.match(await page.textContent('#schTester'), /Tester : actif/);
  await page.click('#schTester'); await wait(page, 200);
  /* annuler : retour aux folios d'avant la mise à jour */
  await page.evaluate(async () => { (await import('./js/interaction.js')).undo(); });
  await wait(page, 300);
  const annule = await page.evaluate(async () => { const N = await import('./js/noyau.js'); return N.P.schemas.folios.filter((f) => f.auto === 'cablage').map((f) => f.id); });
  assert.deepEqual(annule, cab1.map((f) => f.id), 'Annuler remet les folios de câblage précédents');
  assert.deepEqual(errors, []);
  await ctx.close();
});
