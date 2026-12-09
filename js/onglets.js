/* Calque — module « onglets » : onglets du haut de l'écran et types de documents (9 décembre 2026).
   - En haut : Plan, 3D, Tableau électrique et Schémas (les schémas de chaque plan).
   - Mode chantier : réglage marche/arrêt (S.chantier, Menu › Mode chantier). Allumé, l'onglet « Chantier » apparaît et s'ouvre.
   - Calculs : ce sont des explications qui n'utilisent pas le plan ; elles s'ouvrent depuis le Menu (« Comprendre les calculs »)
     et se referment par « Retour ».
   - Schéma seul : un document sans plan du bâtiment (`P.seulSchemas = true`, champ facultatif : un plan qui ne l'a pas est un
     plan ordinaire, aucune migration nécessaire). Seul l'onglet « Schémas » est montré ; « Ajouter un plan du bâtiment » retire le champ. */
import { $$, EXT, P, S, blankPlan, saveSettings, ui, uid } from './noyau.js';
import { nouveauFolio } from './schema.js';

const estSeulSchemas = (p = P) => !!(p && p.seulSchemas);
/* vue autorisée pour le document ouvert et les réglages (appelée par setView avant d'afficher la vue) */
function vueAutorisee(v) {
  if (estSeulSchemas() && v !== 'schema' && v !== 'calculs') return 'schema';
  return v;
}
/* onglets visibles : Chantier seulement en mode chantier ; un schéma seul n'a que l'onglet Schémas */
function majOnglets() {
  const seul = estSeulSchemas();
  for (const b of $$('.vtab')) {
    const v = b.dataset.view;
    b.hidden = seul ? v !== 'schema' : v === 'chantier' ? !S.chantier : false;
  }
  document.body.classList.toggle('seul-schemas', seul);
}
/* mode chantier marche / arrêt */
async function activerChantier(on) {
  S.chantier = !!on; saveSettings(); majOnglets();
  const { setView } = await import('./tableau.js');
  if (on) { if (estSeulSchemas()) return; setView('chantier'); }
  else if (ui.view === 'chantier') setView('plan');
}
/* calculs expliqués : ouverts depuis le menu, « Retour » ramène à la vue d'avant */
let vueAvant = 'plan';
async function ouvrirCalculs() {
  if (ui.view !== 'calculs') vueAvant = ui.view || 'plan';
  const { setView } = await import('./tableau.js');
  setView('calculs');
}
async function fermerCalculs() { const { setView } = await import('./tableau.js'); setView(vueAvant === 'calculs' ? 'plan' : vueAvant); }

/* nouveau document « schéma seul » (sans plan du bâtiment), avec un premier folio vide */
function nouveauSchemaSeul(nom) {
  const p = blankPlan(nom || 'Nouveau schéma');
  p.seulSchemas = true;
  p.schemas.folios.push(nouveauFolio('Folio 1', 'developpe'));
  return p;
}
async function creerSchema() {
  const st = await import('./stockage.js'), { setView } = await import('./tableau.js'), { toast } = await import('./interface.js');
  await st.saveNow();
  st.openPlan(nouveauSchemaSeul(), uid('p'));
  setView('schema');
  st.scheduleSave();
  toast('Schéma créé (sans plan du bâtiment). Il est dans Mes plans ; Menu › Ajouter un plan du bâtiment pour en dessiner un.');
}
/* un schéma seul devient un plan complet : les schémas restent dans l'onglet Schémas */
async function ajouterPlanBatiment() {
  if (!estSeulSchemas()) return;
  const { commit } = await import('./interaction.js'), { setView } = await import('./tableau.js'), { setTool, toast } = await import('./interface.js');
  delete P.seulSchemas;
  commit(); majOnglets();
  setView('plan'); setTool('room');
  toast('Plan du bâtiment ajouté : dessinez une première pièce. Vos schémas restent dans l’onglet Schémas.');
}

/* à chaque changement de vue et à l'ouverture d'un document */
EXT.view.push(() => majOnglets());
let seulAvant = false;
import('./evenements.js').then(({ EV, on }) => on(EV.PLAN_OUVERT, () => {
  majOnglets();
  const seul = estSeulSchemas();
  if (seul && ui.view !== 'schema') import('./tableau.js').then((t) => t.setView('schema'));
  else if (!seul && seulAvant && ui.view === 'schema') import('./tableau.js').then((t) => t.setView('plan'));
  seulAvant = seul;
}));

export { activerChantier, ajouterPlanBatiment, creerSchema, estSeulSchemas, fermerCalculs, majOnglets, nouveauSchemaSeul, ouvrirCalculs, vueAutorisee };
