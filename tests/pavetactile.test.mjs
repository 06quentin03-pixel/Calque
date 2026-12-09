// Pavé tactile (Mac, Windows) — 9 décembre 2026 : glisser à deux doigts = déplacer la vue (plan, schémas) ou tourner (3D),
// pincer (molette + Ctrl) = zoomer ; la molette d'une souris garde le réglage S.molette. Classement : typeMolette (noyau.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boot, fresh, wait } from './outils.mjs';

/* événement « wheel » fabriqué (comme un pavé : petits pas, de côté ; ou une molette : pas de 100 ; ctrl = pincer) */
const molette = (page, sel, o) => page.evaluate(([sel, o]) => { const el = document.querySelector(sel), r = el.getBoundingClientRect();
  el.dispatchEvent(new WheelEvent('wheel', Object.assign({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true, cancelable: true }, o))); }, [sel, o]);

test('classement molette / pavé / pincement (typeMolette)', async () => {
  const N = await import('../js/noyau.js');
  let t = 0; const T = (e, pas = 1000) => N.typeMolette(e, (t += pas)); // 1 s entre deux essais : pas d'élan
  assert.equal(T({ deltaX: 0, deltaY: 4, deltaMode: 0, wheelDeltaY: -12 }), 'pave'); // Chrome / Safari, pavé (Mac)
  assert.equal(T({ deltaX: 0, deltaY: 120, deltaMode: 0, wheelDeltaY: -360 }), 'pave'); // pavé, geste rapide
  assert.equal(T({ deltaX: 0, deltaY: 100, deltaMode: 0, wheelDeltaY: -120 }), 'souris'); // molette (Windows)
  assert.equal(T({ deltaX: 0, deltaY: 4.000244, deltaMode: 0, wheelDeltaY: -120 }), 'souris'); // molette (Mac, Chrome)
  assert.equal(T({ deltaX: 0, deltaY: 3, deltaMode: 1 }), 'souris'); // Firefox, en lignes
  assert.equal(T({ deltaX: 2.5, deltaY: 7.5, deltaMode: 0 }), 'pave'); // Firefox, pavé
  assert.equal(T({ deltaX: 0, deltaY: 6, deltaMode: 0, ctrlKey: true }), 'pince');
  /* élan du pavé juste après : reste un geste de pavé */
  assert.equal(T({ deltaX: 0, deltaY: 10, deltaMode: 0, wheelDeltaY: -30 }, 50), 'pave');
  assert.equal(T({ deltaX: 0, deltaY: 100, deltaMode: 0 }, 50), 'pave');
});

test('écran : pavé tactile sur le plan, les schémas et la 3D ; molette de souris inchangée', async () => {
  const { ctx, page, errors } = await fresh();
  await boot(page);
  const vuePlan = () => page.evaluate(async () => { const R = await import('./js/rendu2d.js'); return { ...R.V }; });
  /* plan : deux doigts → déplacé, sans zoom ; pincer → zoom ; molette → zoom (réglage par défaut) */
  let v0 = await vuePlan();
  await molette(page, '#cv', { deltaX: 6, deltaY: 9 }); await wait(page, 100);
  let v1 = await vuePlan();
  assert.equal(v1.s, v0.s); assert.ok(Math.abs(v1.ox - (v0.ox - 6)) < 0.01 && Math.abs(v1.oy - (v0.oy - 9)) < 0.01);
  await molette(page, '#cv', { deltaY: -8, ctrlKey: true }); await wait(page, 500);
  assert.ok((await vuePlan()).s > v1.s, 'pincer zoome');
  v1 = await vuePlan(); await molette(page, '#cv', { deltaY: 100 }); await wait(page, 100);
  assert.ok((await vuePlan()).s < v1.s, 'la molette zoome');
  /* schémas : deux doigts (vertical) → feuille déplacée, plus de zoom par erreur */
  await page.click('.vtab[data-view=schema]'); await wait(page, 300);
  const vueSch = () => page.evaluate(async () => ({ ...(await import('./js/schemaui.js')).ETAT_SCHEMA.V }));
  await wait(page, 500);
  let s0 = await vueSch();
  await molette(page, '#schCv', { deltaX: 0, deltaY: 12 }); await wait(page, 100);
  let s1 = await vueSch();
  assert.equal(s1.s, s0.s, 'glisser à deux doigts ne zoome pas'); assert.ok(Math.abs(s1.oy - (s0.oy - 12)) < 0.01);
  await molette(page, '#schCv', { deltaY: -10, ctrlKey: true }); await wait(page, 500);
  assert.ok((await vueSch()).s > s1.s, 'pincer zoome');
  s1 = await vueSch(); await molette(page, '#schCv', { deltaY: 100 }); await wait(page, 100);
  assert.ok((await vueSch()).s < s1.s, 'la molette zoome');
  /* 3D : deux doigts → tourne autour (distance inchangée) ; pincer → s'approche */
  await page.click('.vtab[data-view="3d"]'); await wait(page, 800);
  const cam = () => page.evaluate(async () => { const M = await import('./js/vue3d.js'); return { th: M.CAM.th, ph: M.CAM.ph, D: M.CAM.D }; });
  await wait(page, 500);
  const k0 = await cam();
  await molette(page, '#cv3', { deltaX: -20, deltaY: 0 }); await wait(page, 100);
  const k1 = await cam();
  assert.ok(k1.th > k0.th, 'deux doigts vers la droite : la maquette tourne'); assert.equal(k1.D, k0.D);
  await molette(page, '#cv3', { deltaY: -10, ctrlKey: true }); await wait(page, 100);
  assert.ok((await cam()).D < k1.D, 'pincer : on s’approche');
  assert.deepEqual(errors, []);
  await ctx.close();
});
