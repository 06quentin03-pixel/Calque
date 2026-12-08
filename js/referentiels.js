/* Calque — module « referentiels » : références des normes citées par Calque et règles des contrôles des schémas.
   Sans écran (testable avec Node).
   - NORMES : chaque norme citée quelque part dans Calque (fiches des composants, règles du tableau), avec son STATUT :
       'extrait' : Calque applique des tableaux recopiés d'un extrait autorisé par l'utilisateur (guide Legrand MM224003) ;
       'cite'    : citée pour information ; son texte n'a pas été consulté par Calque : aucune conformité n'en est tirée.
   - CONTROLES_SCHEMA : règles des contrôles de l'onglet « Schémas » (schema.js, elecverif.js), avec source, édition
     et version. Ce sont des contrôles de cohérence du schéma dessiné, propres à Calque : aucun n'est une règle de norme.
   - VERSIONS : versions des jeux de règles, imprimées sur les documents (dossier PDF, listes du schéma).
   Rien n'est inventé : une édition non consultée est écrite « édition non consultée ». */
import { REGLES_VERSION } from './regles.js';
import { ED_2024, SRC_GUIDE } from './normes.js';

const NON_CONSULTE = 'Texte non consulté par Calque (cité pour information)';
const N = (ref, titre, dom) => ({ ref, titre, dom, statut: 'cite', source: NON_CONSULTE, edition: 'édition non consultée' });
const NORMES = [
  { ref: 'NF C 15-100', titre: 'Installations électriques à basse tension', dom: 'Installation', statut: 'extrait', source: SRC_GUIDE, edition: ED_2024 },
  N('NF C 61-314', 'Prises de courant pour usages domestiques (système français)', 'Bâtiment'),
  N('NF EN 60884', 'Prises de courant pour usages domestiques et analogues', 'Bâtiment'),
  N('NF EN 60669-1', 'Interrupteurs pour installations électriques fixes domestiques', 'Bâtiment'),
  N('NF EN 60669-2-2', 'Interrupteurs à commande électromagnétique (télérupteurs)', 'Bâtiment'),
  N('NF EN 60669-2-3', 'Interrupteurs temporisés (minuteries)', 'Bâtiment'),
  N('NF EN 60598', 'Luminaires', 'Bâtiment'),
  N('NF EN 60898-1', 'Disjoncteurs pour installations domestiques', 'Protection'),
  N('NF EN 61008-1', 'Interrupteurs automatiques à courant différentiel résiduel (interrupteurs différentiels)', 'Protection'),
  N('NF EN 61009-1', 'Disjoncteurs différentiels', 'Protection'),
  N('NF EN 60269', 'Fusibles basse tension', 'Protection'),
  N('NF EN 61643-11', 'Parafoudres basse tension', 'Protection'),
  N('NF EN 60947-2', 'Appareillage à basse tension : disjoncteurs', 'Industrie'),
  N('NF EN 60947-3', 'Appareillage à basse tension : interrupteurs, sectionneurs, combinés à fusibles', 'Industrie'),
  N('NF EN 60947-4-1', 'Appareillage à basse tension : contacteurs et démarreurs de moteurs', 'Industrie'),
  N('NF EN 60947-5-1', 'Appareillage à basse tension : appareils et éléments de commutation pour circuits de commande', 'Industrie'),
  N('NF EN 60947-5-2', 'Appareillage à basse tension : détecteurs de proximité', 'Industrie'),
  N('NF EN 60947-5-5', 'Appareillage à basse tension : appareils d’arrêt d’urgence électriques', 'Industrie'),
  N('NF EN 60947-7-1', 'Appareillage à basse tension : blocs de jonction', 'Industrie'),
  N('NF EN 61810-1', 'Relais électromécaniques élémentaires', 'Industrie'),
  N('NF EN 61812-1', 'Relais à temps spécifié', 'Industrie'),
  N('NF EN 60204-1', 'Sécurité des machines : équipement électrique des machines', 'Machines'),
  N('NF EN ISO 13850', 'Sécurité des machines : fonction d’arrêt d’urgence', 'Machines'),
  N('NF EN 60034', 'Machines électriques tournantes', 'Machines'),
  N('NF EN 61800', 'Entraînements électriques de puissance à vitesse variable', 'Machines'),
  N('NF EN 61131', 'Automates programmables', 'Automatisme'),
  N('NF EN 61204', 'Alimentations basse tension à sortie continue', 'Sources'),
  N('NF EN 61558', 'Sécurité des transformateurs et blocs d’alimentation', 'Sources'),
  N('NF EN 62053', 'Équipement de comptage de l’électricité', 'Mesure'),
  N('NF EN 50470', 'Équipement de comptage de l’électricité (compteurs d’énergie active)', 'Mesure'),
  N('NF EN 60617', 'Symboles graphiques pour schémas', 'Schémas'),
  N('CEI 60617', 'Symboles graphiques pour schémas (version internationale)', 'Schémas'),
];
const NORME_BY = new Map(NORMES.map((x) => [x.ref, x]));
/* références (codes) trouvées dans un texte : « NF EN 60947-4-1 (contacteurs…) » → ['NF EN 60947-4-1'] */
const RE_REF = /\b(NF EN ISO \d+(?:-\d+)*|NF EN \d+(?:-\d+)*|NF C \d+-\d+|CEI \d+(?:-\d+)*)\b/g;
const referencesDans = (txt) => [...new Set(String(txt || '').match(RE_REF) || [])];
/* statut lisible d'une norme citée */
function statutNorme(ref) {
  const n = NORME_BY.get(ref);
  if (!n) return 'non répertoriée';
  return n.statut === 'extrait' ? 'tableaux recopiés de l’extrait Legrand fourni (règles vérifiées dans l’onglet Tableau)' : 'citée pour information : texte non consulté';
}

/* ---------------- règles des contrôles des schémas ---------------- */
const SCHEMA_VERSION = 'Calque-contrôles-schémas 2026.12 (1)';
const SRC_CALQUE = 'Contrôle de Calque sur le schéma dessiné (cohérence des repères et des raccordements) : ce n’est pas une règle de norme';
const R = (id, nom, groupe, detail) => ({ id, v: 1, nom, groupe, detail, nature: 'calque', source: SRC_CALQUE, edition: '—' });
const G_REP = 'Repères et renvois', G_RAC = 'Raccordements', G_TEN = 'Tensions';
const CONTROLES_SCHEMA = [
  R('sch_contact_sans_bobine', 'Contact sans bobine ni appareil', G_REP, 'Un contact porte un repère qu’aucune bobine ni aucun appareil dessiné ne porte.'),
  R('sch_bobines_double', 'Repère de bobine en double', G_REP, 'Deux bobines portent le même repère.'),
  R('sch_symbole_isole', 'Symbole relié à aucun fil', G_REP, 'Aucune borne du symbole n’est raccordée.'),
  R('sch_borne_double', 'Numéro de borne en double', G_REP, 'Deux bornes d’un même bornier portent le même numéro.'),
  R('sch_renvoi_seul', 'Renvoi sans correspondant', G_REP, 'Un renvoi n’a pas de renvoi de même nom sur un autre folio.'),
  R('rac_court_circuit', 'Court-circuit direct', G_RAC, 'Deux potentiels différents (phases, neutre, + et 0 V) sont sur un même fil.'),
  R('rac_terre_active', 'Terre reliée à un conducteur actif', G_RAC, 'Le conducteur de protection (PE) ou la borne de terre d’un appareil est relié à une phase, au neutre ou à un potentiel continu.'),
  R('rac_terre_oubliee', 'Borne de terre non raccordée', G_RAC, 'Appareil raccordé dont la borne de terre est libre.'),
  R('rac_borne_oubliee', 'Borne non raccordée', G_RAC, 'Appareil raccordé en partie : au moins une borne est libre.'),
  R('rac_phase_manquante', 'Phase manquante d’un moteur triphasé', G_TEN, 'Les trois bornes du moteur ne peuvent pas recevoir les trois phases (contacts supposés fermés).'),
  R('rac_sans_source', 'Récepteur jamais alimenté', G_TEN, 'Une borne du récepteur ne rejoint aucune source, ou ses deux bornes reçoivent le même potentiel.'),
  R('rac_tension', 'Tension du récepteur', G_TEN, 'La tension saisie (fiche du composant) diffère de celle que le récepteur peut recevoir, ou sa nature (~ / =) diffère. Réseau 230/400 V supposé entre phase et neutre.'),
];
const CTL_BY = new Map(CONTROLES_SCHEMA.map((r) => [r.id, r]));
const regleSchema = (id) => CTL_BY.get(id) || null;

/* ---------------- versions imprimées sur les documents ---------------- */
const FICHES_VERSION = 'Calque-fiches 2026.12 (1)';
const VERSIONS = { regles: REGLES_VERSION, schemas: SCHEMA_VERSION, fiches: FICHES_VERSION };
const texteVersions = () => `Règles du tableau : ${VERSIONS.regles} · contrôles des schémas : ${VERSIONS.schemas} · fiches des composants : ${VERSIONS.fiches}`;

export { CONTROLES_SCHEMA, NORMES, NORME_BY, SCHEMA_VERSION, VERSIONS, referencesDans, regleSchema, statutNorme, texteVersions };
