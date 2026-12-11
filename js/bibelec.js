/* Calque — module « bibelec » : composants électriques de la bibliothèque (fiches des composants).
   Sans écran (testable avec Node).
   - COMPOSANTS : un composant générique par sorte d'appareil (disjoncteur, contacteur, bouton-poussoir…), avec la liste des
     caractéristiques qu'on peut relever sur l'appareil posé (calibre, tension de bobine…). Calque ne fournit AUCUNE valeur :
     les caractéristiques sont saisies par l'utilisateur sur le symbole du schéma (`s.car`, statut « saisie »).
   - composantDe(d) : composant d'un symbole de schéma (symboles de Calque par leur type, symboles QElectroTech d'après leur
     rôle et leur nom) ; null si aucune fiche ne correspond (jamais deviné au hasard).
   - Les textes des fiches (deux niveaux de lecture) sont dans bibelecfiches.js, chargé à la demande (chargerFiches).
   Les références de normes citées dans les fiches le sont pour information : leur texte n'a pas été consulté par Calque. */
import { plier } from './schemaqet.js';

/* caractéristique : { k (clé enregistrée), n (nom), a (abréviation pour les listes), u (unité), type 'n' nombre | 'c' choix | 't' texte, choix } */
const N = (k, n, u, a) => ({ k, n, u, a: a || k, type: 'n' });
const C = (k, n, choix, a) => ({ k, n, choix, a: a || '', type: 'c' });
const T = (k, n, a) => ({ k, n, a: a || '', type: 't' });
const POLES = C('poles', 'Nombre de pôles', ['1P', '1P+N', '2P', '3P', '3P+N', '4P']);
const UC = N('uc', 'Tension de la bobine', 'V', 'Uc');
const NAT = C('nat', 'Nature de la tension de commande', ['alternatif (~)', 'continu (=)']);
const UE = N('ue', 'Tension d’emploi', 'V', 'Ue');

const COMPOSANTS = [
  /* protection et coupure */
  { id: 'disjoncteur', n: 'Disjoncteur', fam: 'protection', car: [N('in', 'Courant assigné', 'A', 'In'), C('courbe', 'Courbe de déclenchement', ['B', 'C', 'D'], 'courbe'), POLES, N('icn', 'Pouvoir de coupure', 'kA', 'Icn'), UE] },
  { id: 'disjoncteur_moteur', n: 'Disjoncteur moteur', fam: 'protection', car: [T('plage', 'Plage de réglage (ex. 4 – 6,3 A)', 'plage'), N('ir', 'Courant réglé', 'A', 'Ir'), N('icu', 'Pouvoir de coupure', 'kA', 'Icu'), UE] },
  { id: 'differentiel', n: 'Dispositif différentiel (interrupteur ou disjoncteur)', fam: 'protection', car: [C('app', 'Appareil', ['interrupteur différentiel', 'disjoncteur différentiel']), N('in', 'Courant assigné', 'A', 'In'), N('idn', 'Sensibilité', 'mA', 'IΔn'), C('type', 'Type', ['AC', 'A', 'F', 'B'], 'type'), POLES] },
  { id: 'fusible', n: 'Fusible', fam: 'protection', car: [N('in', 'Courant assigné', 'A', 'In'), C('classe', 'Classe', ['gG', 'aM', 'autre'], ''), T('taille', 'Taille (ex. 10×38)', ''), UE] },
  { id: 'sectionneur', n: 'Sectionneur et interrupteur-sectionneur', fam: 'protection', car: [C('app', 'Appareil', ['sectionneur', 'interrupteur-sectionneur', 'sectionneur porte-fusibles']), N('in', 'Courant assigné', 'A', 'In'), POLES, UE] },
  { id: 'relais_thermique', n: 'Relais thermique (protection du moteur)', fam: 'protection', car: [T('plage', 'Plage de réglage (ex. 2,5 – 4 A)', 'plage'), N('ir', 'Courant réglé', 'A', 'Ir'), C('classe', 'Classe de déclenchement', ['10A', '10', '20', '30'], 'classe')] },
  { id: 'parafoudre', n: 'Parafoudre', fam: 'protection', car: [C('type', 'Type', ['1', '2', '1+2', '3'], 'type'), N('uc', 'Tension maximale de régime permanent', 'V', 'Uc'), N('imax', 'Courant maximal de décharge', 'kA', 'Imax'), N('up', 'Niveau de protection', 'kV', 'Up')] },
  /* relais, contacteurs et contacts */
  { id: 'contacteur', n: 'Contacteur', fam: 'relais', car: [UC, NAT, N('ie', 'Courant d’emploi en AC-3', 'A', 'Ie AC-3'), POLES, T('aux', 'Contacts auxiliaires (ex. 1 NO + 1 NF)', '')] },
  { id: 'relais', n: 'Relais auxiliaire', fam: 'relais', car: [UC, NAT, T('contacts', 'Contacts (ex. 2 inverseurs)', ''), N('ith', 'Courant des contacts', 'A', 'I')] },
  { id: 'relais_temporise', n: 'Relais temporisé', fam: 'relais', car: [UC, NAT, C('fonction', 'Fonction', ['travail (retard à l’enclenchement)', 'repos (retard au déclenchement)', 'clignoteur', 'autre']), T('plage', 'Plage de temps (ex. 0,1 s – 10 min)', 'plage'), N('t', 'Durée réglée', 's', 't')] },
  { id: 'telerupteur', n: 'Télérupteur', fam: 'relais', car: [UC, NAT, N('in', 'Courant des contacts', 'A', 'In'), T('contacts', 'Contacts (ex. 1 NO)', '')] },
  { id: 'minuterie', n: 'Minuterie', fam: 'relais', car: [UC, N('t', 'Durée réglée', 'min', 't'), C('fils', 'Raccordement des boutons', ['3 fils', '4 fils']), N('in', 'Courant du contact', 'A', 'In')] },
  { id: 'contact', n: 'Contact (auxiliaire, temporisé, de protection)', fam: 'relais', car: [C('type', 'Type de contact', ['à fermeture (NO)', 'à ouverture (NF)', 'inverseur']), N('ie', 'Courant d’emploi', 'A', 'Ie'), C('cat', 'Catégorie d’emploi', ['AC-15', 'DC-13', 'autre'], '')] },
  /* commande */
  { id: 'bouton_poussoir', n: 'Bouton-poussoir', fam: 'commande', car: [C('contact', 'Contact', ['à fermeture (NO)', 'à ouverture (NF)', 'NO + NF']), C('couleur', 'Couleur', ['vert', 'noir', 'blanc', 'rouge', 'jaune', 'bleu', 'gris'], ''), C('lum', 'Lumineux', ['non', 'oui'], '')] },
  { id: 'arret_urgence', n: 'Arrêt d’urgence', fam: 'commande', car: [C('deverr', 'Déverrouillage', ['en tournant', 'en tirant', 'à clé']), T('contacts', 'Contacts (ex. 2 NF)', '')] },
  { id: 'interrupteur', n: 'Interrupteur', fam: 'commande', car: [N('in', 'Courant assigné', 'A', 'In'), POLES] },
  { id: 'va_et_vient', n: 'Va-et-vient', fam: 'commande', car: [N('in', 'Courant assigné', 'A', 'In')] },
  { id: 'commutateur', n: 'Commutateur et sélecteur', fam: 'commande', car: [T('positions', 'Positions (ex. 0 – 1 – 2)', 'positions'), C('maintien', 'Maintien', ['maintenu', 'à rappel']), N('in', 'Courant des contacts', 'A', 'In')] },
  { id: 'fin_de_course', n: 'Interrupteur de position (fin de course)', fam: 'commande', car: [T('attaque', 'Organe d’attaque (ex. galet, levier)', ''), T('contacts', 'Contacts (ex. 1 NO + 1 NF)', '')] },
  { id: 'detecteur', n: 'Capteur et détecteur', fam: 'capteurs', car: [C('techno', 'Technologie', ['inductif', 'capacitif', 'optique', 'magnétique', 'ultrasons', 'pression', 'température', 'niveau', 'autre']), C('sortie', 'Sortie', ['PNP', 'NPN', 'contact sec', '2 fils', 'analogique']), C('contact', 'État de la sortie', ['NO', 'NF'], ''), N('u', 'Tension d’alimentation', 'V', 'U'), N('portee', 'Portée ou seuil', 'mm', 'portée')] },
  /* signalisation */
  { id: 'voyant', n: 'Voyant lumineux', fam: 'signalisation', car: [N('u', 'Tension', 'V', 'U'), C('couleur', 'Couleur', ['vert', 'rouge', 'jaune', 'blanc', 'bleu'], ''), C('source', 'Source lumineuse', ['DEL', 'incandescence', 'autre'], '')] },
  { id: 'sonnerie', n: 'Sonnerie, sirène, avertisseur', fam: 'signalisation', car: [N('u', 'Tension', 'V', 'U'), N('db', 'Niveau sonore', 'dB', '')] },
  /* récepteurs */
  { id: 'moteur_tri', n: 'Moteur triphasé', fam: 'recepteurs', car: [N('p', 'Puissance utile', 'kW', 'P'), N('in', 'Courant nominal', 'A', 'In'), T('u', 'Tensions de la plaque (ex. 230/400 V)', 'U'), C('couplage', 'Couplage', ['étoile', 'triangle'], ''), N('n', 'Vitesse', 'tr/min', ''), N('cos', 'Facteur de puissance', '', 'cos φ')] },
  { id: 'moteur_mono', n: 'Moteur monophasé', fam: 'recepteurs', car: [N('p', 'Puissance utile', 'kW', 'P'), N('in', 'Courant nominal', 'A', 'In'), N('u', 'Tension', 'V', 'U'), N('cap', 'Condensateur', 'µF', '')] },
  { id: 'lampe', n: 'Lampe, point lumineux', fam: 'recepteurs', car: [N('p', 'Puissance', 'W', 'P'), N('u', 'Tension', 'V', 'U'), C('techno', 'Technologie', ['DEL', 'fluorescente', 'halogène', 'autre'], '')] },
  { id: 'chauffage', n: 'Élément chauffant, radiateur', fam: 'recepteurs', car: [N('p', 'Puissance', 'W', 'P'), N('u', 'Tension', 'V', 'U')] },
  { id: 'prise', n: 'Prise de courant', fam: 'recepteurs', car: [N('in', 'Courant assigné', 'A', 'In'), T('type', 'Type (ex. 2P+T)', '')] },
  { id: 'electrovanne', n: 'Électrovanne', fam: 'recepteurs', car: [N('u', 'Tension de la bobine', 'V', 'U'), NAT, C('repos', 'Au repos (hors tension)', ['normalement fermée', 'normalement ouverte'], '')] },
  /* sources, conversion, mesure, automatisme */
  { id: 'transformateur', n: 'Transformateur', fam: 'sources', car: [N('s', 'Puissance assignée', 'VA', 'S'), N('u1', 'Tension primaire', 'V', 'U1'), N('u2', 'Tension secondaire', 'V', 'U2'), C('type', 'Usage', ['sécurité (TBTS)', 'isolement', 'commande', 'autre'], '')] },
  { id: 'alimentation', n: 'Alimentation (bloc secteur, redresseur)', fam: 'sources', car: [T('ue', 'Entrée (ex. 230 V ~)', 'entrée'), N('us', 'Tension de sortie', 'V', 'Us'), N('is', 'Courant de sortie', 'A', 'Is')] },
  { id: 'variateur', n: 'Variateur de vitesse', fam: 'convertisseurs', car: [N('p', 'Puissance du moteur', 'kW', 'P'), N('in', 'Courant de sortie', 'A', 'In'), C('reseau', 'Alimentation', ['monophasée', 'triphasée'], '')] },
  { id: 'compteur', n: 'Compteur d’énergie', fam: 'mesure', car: [C('reseau', 'Réseau', ['monophasé', 'triphasé'], ''), N('imax', 'Courant maximal', 'A', 'Imax'), C('mode', 'Raccordement', ['direct', 'sur transformateurs de courant'], ''), T('sortie', 'Sortie ou communication (ex. impulsions)', '')] },
  { id: 'mesure', n: 'Appareil de mesure (ampèremètre, voltmètre…)', fam: 'mesure', car: [C('grandeur', 'Grandeur mesurée', ['courant', 'tension', 'puissance', 'fréquence', 'résistance', 'autre'], ''), T('plage', 'Calibre ou plage', 'plage')] },
  { id: 'automate', n: 'Automate programmable (entrées, sorties)', fam: 'automate', car: [N('u', 'Tension des entrées ou sorties', 'V', 'U'), C('logique', 'Logique', ['positive (PNP)', 'négative (NPN)'], ''), C('sortie', 'Sorties', ['relais', 'transistor', 'triac', 'sans objet'], '')] },
  /* bornes, liaisons */
  { id: 'borne', n: 'Borne de bornier', fam: 'liaisons', car: [C('type', 'Type de borne', ['passage', 'terre (PE)', 'sectionnable', 'à fusible'], ''), N('smax', 'Section maximale', 'mm²', 'S max')] },
  { id: 'connecteur', n: 'Connecteur', fam: 'liaisons', car: [N('broches', 'Nombre de contacts', '', 'contacts'), N('in', 'Courant par contact', 'A', 'In')] },
  { id: 'terre', n: 'Terre et liaison équipotentielle', fam: 'liaisons', car: [N('r', 'Résistance mesurée', 'Ω', 'R')] },
  { id: 'potentiel', n: 'Étiquette de potentiel', fam: 'liaisons', car: [] },
  { id: 'renvoi', n: 'Renvoi de folio', fam: 'liaisons', car: [] },
];
const COMP_BY = new Map(COMPOSANTS.map((c) => [c.id, c]));

/* symboles de Calque → composant */
const PAR_TYPE = {
  disj1: 'disjoncteur', disj2: 'disjoncteur', disj3: 'disjoncteur', disj4: 'disjoncteur', disjmot: 'disjoncteur_moteur', id2: 'differentiel', id4: 'differentiel',
  sect3: 'sectionneur', sectfus3: 'sectionneur', fusible: 'fusible', relth3: 'relais_thermique', parafoudre: 'parafoudre',
  bobine_km: 'contacteur', km3: 'contacteur', km2: 'contacteur', bobine_ka: 'relais', bobine_kt: 'relais_temporise', bobine_tl: 'telerupteur', minuterie: 'minuterie',
  contact_no: 'contact', contact_nf: 'contact', contact_tno: 'contact', contact_tnf: 'contact', contact_th: 'contact',
  bp_no: 'bouton_poussoir', bp_nf: 'bouton_poussoir', au: 'arret_urgence', inter: 'interrupteur', vv: 'va_et_vient', permut: 'va_et_vient', fdc: 'fin_de_course', detecteur: 'detecteur',
  voyant: 'voyant', sonnerie: 'sonnerie', moteur3: 'moteur_tri', moteur1: 'moteur_mono', lampe: 'lampe', chauffage: 'chauffage', prise: 'prise', prise_t: 'prise',
  transfo: 'transformateur', alim: 'alimentation', variateur: 'variateur', compteur: 'compteur', api_e4: 'automate', api_s4: 'automate',
  borne: 'borne', pot: 'potentiel', renvoi: 'renvoi', terre: 'terre',
};
/* symboles QElectroTech : règles sur le nom (sans accents ni majuscules), de la plus précise à la plus générale.
   Un symbole qu'aucune règle ne reconnaît n'a pas de fiche (rien n'est deviné). */
const REGLES = [
  [/parafoudre|varistance|eclateur|protection foudre|limiteur de tension/, 'parafoudre'],
  [/relais thermique/, 'relais_thermique'],
  [/differentiel/, 'differentiel'],
  [/disjoncteur.*(moteur|magneto)|disjoncteur de moteur/, 'disjoncteur_moteur'],
  [/^disjoncteur|contact (no|nf|nc) disjoncteur/, 'disjoncteur'],
  [/fusible.*(sectionneur|interrupteur)|sectionneur.*fusible|^sectionneur|interrupteur[- ]sectionneur|^itcv/, 'sectionneur'],
  [/fusible/, 'fusible'],
  [/arret d.?urgence|coup de poing/, 'arret_urgence'],
  [/telerupteur|bistable/, 'telerupteur'],
  [/minuterie/, 'minuterie'],
];
const REGLES_APRES = [
  [/fin de course|interrupteur de position/, 'fin_de_course'],
  [/capteur|detecteur|cellule photo|sonde de|pressostat|thermostat/, 'detecteur'],
  [/va.?et.?vient/, 'va_et_vient'],
  [/commutateur|selecteur|rotatif|rotatiu|bouton tournant|manipulateur|interrupteur a cle|interrupteur [23] positions/, 'commutateur'],
  [/bouton[- ]poussoir|^bouton|poussoir|pedale|tirette/, 'bouton_poussoir'],
  [/^voyant|lampe de signalisation|gyrophare|lampe clignotante|carte a voyant/, 'voyant'],
  [/^(sonnerie|sirene|avertisseur|buzzer|ronfleur|klaxon)/, 'sonnerie'],
  [/electrovanne/, 'electrovanne'],
  [/^(moteur|ac motor|moteur asynchrone).*(tri|3[- ]phase)/, 'moteur_tri'],
  [/^(moteur|ac motor).*(mono|1[- ]phase)/, 'moteur_mono'],
  [/^(lampe|eclairage|tube fluorescent)/, 'lampe'],
  [/^(element chauffant|resistance chauffante|resistances chauffantes|radiateur|appareil de chauffage|plancher chauffant)/, 'chauffage'],
  [/^prise (\d|[234] ?p|tri|exterieure|allemande)|^pc (mono|2p)/, 'prise'],
  [/^(transformateur|autotransformateur)(?!.*(courant|potentiel|impulsion))/, 'transformateur'],
  [/^alimentation(?! en courant)|^redresseur|24v dc supply|^ups$/, 'alimentation'],
  [/^variateur|convertisseur de frequence/, 'variateur'],
  [/compteur d.?energie|^compteur( 220| monophase| triphase)?$|wattheure|varheure/, 'compteur'],
  [/amperemetre|voltmetre|wattmetre|frequencemetre|ohmmetre/, 'mesure'],
  [/^(bornier|borne)\b/, 'borne'],
  [/^folio (precedent|suivant)/, 'renvoi'],
  [/^(connecteur|connector)|^fiche et prise|^prise et fiche/, 'connecteur'],
  [/^(terre|masse|equipotentialite)/, 'terre'],
  [/^interrupteur(?! a semiconducteur)/, 'interrupteur'],
];
function composantQet(d) {
  const n = plier(d.n);
  if (d.qcat === 'a450') return null; // haute tension : pas de fiche (fiches de basse tension seulement)
  for (const [re, id] of REGLES) if (re.test(n)) return id;
  if (d.role === 'bobine') return /tempo|temporis|timer/.test(n) ? 'relais_temporise' : /contacteur/.test(n) ? 'contacteur' : 'relais';
  if (d.role === 'contact') return d.type === 'P' && /contacteur|puissance|principal/.test(n) ? 'contacteur' : 'contact';
  if (d.role === 'borne') return 'borne';
  if (d.role === 'renvoi') return 'renvoi';
  if (/^(relais|timer|horloge)/.test(n)) return /tempo|temporis|timer/.test(n) ? 'relais_temporise' : 'relais';
  if (/contacteur/.test(n)) return 'contacteur';
  for (const [re, id] of REGLES_APRES) if (re.test(n)) return id;
  return null;
}
const CACHE = new Map();
/* composant d'un symbole (définition de schemasymboles.js ou schemaqet.js) ; null s'il n'a pas de fiche */
function composantDe(d) {
  if (!d) return null;
  if (!CACHE.has(d.t)) CACHE.set(d.t, COMP_BY.get(d.qet ? composantQet(d) : PAR_TYPE[d.t]) || null);
  return CACHE.get(d.t);
}

/* ---------------- caractéristiques saisies sur un symbole (s.car) ----------------
   s.car = { clé: { v (nombre ou texte), st: 'saisie' | 'verifiee' (exige src) | 'estimee', src } } */
const ST = ['saisie', 'verifiee', 'estimee'];
function nettoyerCar(car) {
  if (!car || typeof car !== 'object' || Array.isArray(car)) return null;
  const o = {}; let k = 0;
  for (const [cle, x] of Object.entries(car)) {
    if (k >= 24 || !/^[a-z][a-z0-9_]{0,15}$/i.test(cle) || !x || typeof x !== 'object') continue;
    let v = x.v;
    if (typeof v === 'string') v = v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 40);
    if (!(typeof v === 'number' && Number.isFinite(v)) && !(typeof v === 'string' && v)) continue;
    const src = typeof x.src === 'string' ? x.src.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 80) : '';
    let st = ST.includes(x.st) ? x.st : 'saisie'; if (st === 'verifiee' && !src) st = 'saisie';
    o[cle] = src ? { v, st, src } : { v, st }; k++;
  }
  return k ? o : null;
}
/* lit une saisie : nombre (virgule acceptée) pour une caractéristique numérique ; null si vide ou invalide */
function lireValeur(c, brut) {
  const s = String(brut == null ? '' : brut).trim(); if (!s) return null;
  if (c.type === 'n') { const v = Number(s.replace(',', '.').replace(/\s/g, '')); return Number.isFinite(v) && v >= 0 ? v : undefined; }
  if (c.type === 'c') return c.choix.includes(s) ? s : undefined;
  return s.slice(0, 40);
}
const fmt = (v) => (typeof v === 'number' ? String(Math.round(v * 1000) / 1000).replace('.', ',') : String(v));
/* texte court des caractéristiques saisies d'un symbole, dans l'ordre de la fiche (« In 16 A · courbe C ») */
function texteCar(d, car) {
  const c0 = composantDe(d); if (!c0 || !car) return '';
  const out = [];
  for (const c of c0.car) { const x = car[c.k]; if (!x) continue; out.push(`${c.a ? c.a + ' ' : ''}${fmt(x.v)}${c.u ? ' ' + c.u : ''}${x.st === 'estimee' ? ' (estimé)' : ''}`.trim()); }
  return out.join(' · ');
}

/* textes des fiches : chargés à la demande (bibelecfiches.js) */
let FICHES = null;
async function chargerFiches() { if (!FICHES) FICHES = (await import('./bibelecfiches.js')).FICHES; return FICHES; }
const ficheChargee = (id) => (FICHES ? FICHES[id] || null : null);
const SYMBOLES_DE = new Map();
/* symboles d'un composant (liste de définitions passée par l'appelant : SYMBOLES + QET) */
function symbolesDuComposant(id, defs) {
  const k = id + ':' + defs.length;
  if (!SYMBOLES_DE.has(k)) SYMBOLES_DE.set(k, defs.filter((d) => { const c = composantDe(d); return c && c.id === id; }));
  return SYMBOLES_DE.get(k);
}

export { COMPOSANTS, COMP_BY, chargerFiches, composantDe, ficheChargee, fmt, lireValeur, nettoyerCar, symbolesDuComposant, texteCar };
