/* Calque — module « schemabiblio » : bibliothèque UNIQUE des symboles de schéma (onglet « Schémas »).
   Sans écran (testable avec Node). Range dans les mêmes familles les symboles dessinés par Calque (schemasymboles.js) et
   ceux de la collection QElectroTech (schemaqet.js) : l'utilisateur ne choisit pas une source, il choisit une famille.
   Aucun symbole n'est copié ni modifié ; ce module ne fait que classer et chercher. */
import { SYMBOLES } from './schemasymboles.js';
import { QET, QET_CAT_BY, nomSousCategorie, plier } from './schemaqet.js';

const FAMILLES = [
  { id: 'protection', n: 'Protection et coupure' },
  { id: 'commande', n: 'Commande : boutons, interrupteurs' },
  { id: 'relais', n: 'Relais, contacteurs et contacts' },
  { id: 'signalisation', n: 'Signalisation : voyants, sonneries' },
  { id: 'recepteurs', n: 'Moteurs et récepteurs' },
  { id: 'capteurs', n: 'Capteurs et détecteurs' },
  { id: 'mesure', n: 'Mesure et comptage' },
  { id: 'sources', n: 'Sources, transformateurs, alimentations' },
  { id: 'convertisseurs', n: 'Variateurs et convertisseurs' },
  { id: 'automate', n: 'Automates et électronique' },
  { id: 'batiment', n: 'Installation du bâtiment' },
  { id: 'liaisons', n: 'Bornes, connecteurs, câbles et renvois' },
  { id: 'ht', n: 'Haute tension' },
  { id: 'general', n: 'Symboles généraux' },
];
const FAM_BY = new Map(FAMILLES.map((f) => [f.id, f]));

/* symboles de Calque : famille d'après le type */
const CALQUE = {
  protection: ['disj1', 'disj2', 'disj3', 'disj4', 'disjmot', 'id2', 'id4', 'sect3', 'sectfus3', 'fusible', 'relth3', 'parafoudre'],
  relais: ['bobine_km', 'bobine_ka', 'bobine_kt', 'bobine_tl', 'minuterie', 'contact_no', 'contact_nf', 'contact_tno', 'contact_tnf', 'contact_th', 'km3', 'km2'],
  commande: ['bp_no', 'bp_nf', 'au', 'inter', 'vv', 'permut', 'fdc'],
  capteurs: ['detecteur'], signalisation: ['voyant', 'sonnerie'], recepteurs: ['moteur3', 'moteur1', 'lampe', 'chauffage', 'prise', 'prise_t'],
  sources: ['transfo', 'alim'], convertisseurs: ['variateur'], mesure: ['compteur'], automate: ['api_e4', 'api_s4'], liaisons: ['borne', 'pot', 'renvoi', 'terre'],
};
const FAM_CALQUE = new Map(); for (const [f, ts] of Object.entries(CALQUE)) for (const t of ts) FAM_CALQUE.set(t, f);

/* symboles QElectroTech : famille d'après la catégorie et la sous-catégorie de la collection (et le nom pour la CEI 60617) */
const PAR_CAT = { a100: 'liaisons', a110: 'sources', a114: 'liaisons', a120: 'liaisons', a130: 'liaisons', a140: 'liaisons', a200: 'protection', a310: 'relais',
  a330: 'sources', a340: 'convertisseurs', a391: 'recepteurs', a392: 'sources', a395: 'automate', a450: 'ht', a500: 'batiment',
  u140: 'liaisons', u200: 'protection', u330: 'sources', u340: 'convertisseurs', u392: 'sources', u395: 'automate', u500: 'batiment',
  i02: 'general', i03: 'liaisons', i04: 'automate', i05: 'automate', i11: 'batiment' };
function familleQet(d) {
  const c = d.qcat, s = d.sous || '', n = plier(d.n);
  if (PAR_CAT[c]) return PAR_CAT[c];
  if (c === 'a380') return /optical|acoustic/.test(s) ? 'signalisation' : /human_machine/.test(s) ? 'automate' : 'commande';
  if (c === 'a390') return /meters|measur/.test(s) ? 'mesure' : /timers/.test(s) ? 'relais' : 'capteurs';
  if (c === 'i06') return /moteur|machine|generatrice/.test(n) && !/transfo/.test(n) ? 'recepteurs' : 'sources';
  if (c === 'i08') return /_10$/.test(s) ? 'signalisation' : 'mesure';
  if (c === 'i07') {
    if (/_(13|21|22)$/.test(s)) return /^(interrupteur|contacteur|rupteur)\b(?![- ]sectionneur)/.test(n) ? 'relais' : 'protection';
    if (/_(07|08|09)$/.test(s)) return 'commande';
    if (/_(19|20)$/.test(s)) return 'capteurs';
    return 'relais';
  }
  return 'general';
}
const familleDe = (d) => (d.qet ? familleQet(d) : FAM_CALQUE.get(d.t) || 'general');
/* sous-famille affichée (filtre) : nom de la sous-catégorie de la collection ; null pour les symboles de Calque */
function sousFamilleDe(d) {
  if (!d.qet) return null;
  const n = String(nomSousCategorie(d.qcat, d.sous) || (QET_CAT_BY.get(d.qcat) || {}).n || '').replace(/^\d+\s*-\s*/, '').trim();
  return n ? n[0].toUpperCase() + n.slice(1) : null;
}

/* toutes les entrées : symboles de Calque d'abord, puis ceux de la collection, dans l'ordre du catalogue */
let ENTREES = null;
function entrees() {
  if (!ENTREES) ENTREES = [...SYMBOLES, ...QET].map((d) => ({ d, fam: familleDe(d), sous: sousFamilleDe(d), cle: plier(`${d.n} ${d.pre || ''} ${sousFamilleDe(d) || ''} ${d.t}`) }));
  return ENTREES;
}
const symbolesFamille = (fam, sous) => entrees().filter((e) => e.fam === fam && (sous == null || e.sous === sous)).map((e) => e.d);
const compteFamille = (fam) => entrees().filter((e) => e.fam === fam).length;
/* sous-familles d'une famille, les plus fournies d'abord */
function sousFamilles(fam) {
  const m = new Map(); for (const e of entrees()) if (e.fam === fam && e.sous) m.set(e.sous, (m.get(e.sous) || 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'fr')).map(([n, k]) => ({ n, k }));
}
/* recherche dans toute la bibliothèque (mots dans n'importe quel ordre, sans accents ni majuscules) */
function chercher(q, max) {
  const mots = plier(q).split(/\s+/).filter(Boolean); if (!mots.length) return [];
  const out = []; for (const e of entrees()) { if (mots.every((m) => e.cle.includes(m))) { out.push(e.d); if (out.length >= (max || 400)) break; } }
  return out;
}
/* mention courte d'un symbole sous sa vignette */
const mention = (d) => [d.pre ? d.pre + '…' : '', d.qcat && d.qcat[0] === 'u' ? 'unifilaire' : ''].filter(Boolean).join(' · ');

export { FAMILLES, FAM_BY, chercher, compteFamille, familleDe, mention, sousFamilleDe, sousFamilles, symbolesFamille };
