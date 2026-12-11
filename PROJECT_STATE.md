# PROJECT_STATE — état actuel du projet Calque

Mise à jour : 8 décembre 2026 (soir), relecture de toute la documentation : README écrit, `docs/ARCHITECTURE.md` complété, état des fusions corrigé (branche `claude/gifted-mayer-ahl68h`). **Tout le travail est fusionné dans `main`** (dernier commit commun : « Références des normes et règles des contrôles des schémas »). Format des plans **v22** depuis le 11 décembre 2026 (branche `claude/cheminements-schema-auto` : suppression des cheminements, cheminements « Lisible » / « Chantier », schéma automatique du plan). Avant : 8 décembre 2026, bibliothèque électrique : audit et 1 272 symboles QElectroTech dans l'onglet « Schémas » (branche `claude/calque-electrical-library-ngjkbr`, format v20 inchangé) ; avant : 23 novembre 2026, confort sur ordinateur (barres de défilement, clic droit, molette, raccourcis, panneau redimensionnable ; `js/pc.js`, branche `claude/awesome-dirac-wyg7fq`, format v20 inchangé) ; avant : 17 novembre 2026, murs inclinés, toits et panneaux solaires, terrasses, piscine, chauffe-eau, KNX, ossature bois (format v20, branche `claude/jolly-heisenberg-lrjp4n`) ; avant : 16 novembre 2026 (soir), descente des gaines dans les murs et note de calcul du chauffage (format v19) ; avant : 16 novembre 2026, câbles à tirer, boîtes de dérivation, câbles RJ45 (fusionnés dans `main`) ; avant : 15 novembre 2026 (soir), électroménager intégré et puissance conseillée des radiateurs (format v18) ; avant : 15 novembre 2026, fiabilisation et ergonomie (format v17 inchangé) ; avant : 14 novembre 2026, composition des murs (par tronçon, copier-coller), déperditions thermiques (format v17).
À lire au début de chaque session avec `CLAUDE.md`, `TECHNICAL_DECISIONS.md` et `NEXT_SESSION.md`.
Le détail chronologique est dans `PROGRESS.md` et `CHANGELOG.md`, le plan d'ensemble dans `ROADMAP.md`.

## En une phrase
Calque est une application web hors ligne (PWA, iPad) pour dessiner des plans, implanter l'électricité, générer le tableau NF C 15-100, calculer les circuits et voir la maquette 3D.

## Avancement des phases
| Phase | Contenu | État |
|---|---|---|
| 0 | Audit (`AUDIT.md`) | ✅ terminé |
| 1a | Protection des données (IndexedDB, versions, sauvegarde complète) | ✅ fusionnée, validée sur iPad |
| 1b | Architecture en modules natifs (`js/`) | ✅ fusionnée, validée sur iPad |
| 1c | Performances et Apple Pencil | ✅ fusionnée, validée sur iPad |
| 2 | Bibliothèque, références, composants, fond de plan | ✅ fusionnée, validée sur iPad (import des catalogues mis de côté) |
| 3 | Moteur de calcul, fiche de calcul, bilan, équilibrage, tableaux Legrand | ✅ fusionnée dans `main` (demande n°2), **validée sur iPad** (5 novembre 2026) |
| 4 | Cheminements et métrés | ✅ terminée, fusionnée dans `main` (demande n°3), **validée sur iPad** (5 novembre 2026) |
| 5 | Éclairage et 3D avancée | ✅ terminée, **fusionnée dans `main` (demande n°4, à la demande de l'utilisateur, 5 novembre 2026)**, **validée sur iPad** (5 novembre 2026) |
| 6 | Documents et moteur de règles | ✅ terminée, **fusionnée dans `main` (demande n°5, avec le nouveau plan d'exemple, à la demande de l'utilisateur)**, **validée sur iPad** (5 novembre 2026) |
| 7 | Chantier et variantes | ✅ terminée, fusionnée dans `main` (demande n°6) |
| 8 | Validation finale | ⬜ |
| — | Mission « développement autonome » (9 novembre 2026) : export DXF, quantitatif, sélection multiple, imports DXF et IFC, raccordement automatique, assistant | 🟨 en cours, branche `claude/ecstatic-sagan-juah82` ; **demande de fusion n°7 fusionnée dans `main` le 12 novembre 2026** (essais iPad à faire) ; la suite continue sur la même branche, repartie de `main` |

## Ce qui marche aujourd'hui (phases 3 et 4)
- **Moteur de calcul** `js/calcul.js` (sans écran, testé avec Node) : intensité mono/tri, P/Q/S, cos φ, chute de tension, IB ≤ In, section/calibre, nombre de points, type de différentiel, calibre des différentiels (règle de l'amont / de l'aval), bilan de puissance, équilibrage des phases.
- **Fiche de calcul** d'un circuit (`js/fiche.js`), ouverte depuis l'inspecteur d'un symbole et depuis le tableau.
- **Onglet « Bilan »** du tableau : puissances, coefficient ks, circuits, équilibrage, interrupteurs différentiels, état des tableaux Legrand.
- **Format des plans** : actuellement **v22** (v22 : `d.ver` des gaines et boîtes, `f.auto` et `w.fn` des schémas) (détail des versions : `docs/ARCHITECTURE.md`). Historique : v11 (`chiffrage` en v11 ; phase 7 : `variantes` en v10, `chantier` en v9) ; v8 (phase 6 : cartouche et indices de révision du dossier, `doc` ; v7 en phase 5 : photométries, études d'éclairage, photométrie d'un luminaire ; v6 en phase 4 : type, pose et circuits des gaines, passages entre étages, zones interdites, réserve de câble).
- **Cheminements** `js/cheminement.js` (sans écran) : gaine ICTA, tube IRL, goulotte, chemin de câbles ; pose sol / plafond / hauteur ; verticales ; passages entre étages ; longueurs par circuit (vol d'oiseau, cheminement, à commander avec réserve). Onglet « Cheminements » du tableau (`js/metres.js`).
- **Longueur L de la fiche** : mesurée sur le plan (« estimée ») tant qu'aucune longueur n'est saisie.
- **Itinéraire et conflits** `js/itineraire.js` (sans écran) + `js/routeui.js` : zones interdites, proposition d'itinéraire, conflits (portes, fenêtres, murs, zones, VMC).
- **Remplissage et matériel** `js/materiel.js` (sans écran) : remplissage des cheminements (« vérification nécessaire »), liste de matériel estimée.

## Phase 5 (terminée)
- **Concepteur d'éclairage** `js/eclairage.js` (sans écran) + `js/eclairageui.js` : inspecteur d'une pièce › « Concevoir l'éclairage ». Méthode des lumens + calcul point par point (composante directe), 3 propositions **estimées**, implantation en symboles ordinaires (modifiables), « implantation actuelle » recalculée. Aucun éclairement réglementaire : la valeur visée est saisie.
- **Photométrie** `js/photometrie.js` (sans écran) : lecture des fichiers IES et LDT (flux intégré « vérifié », puissance du fichier), courbe photométrique ; fichiers enregistrés dans le plan.
- **3D avancée** `js/vue3d.js` : goulottes et chemins de câbles à leurs dimensions et à leur pose, passages entre étages, câbles des circuits (option « Câbles »), coupes horizontale et verticales, murs transparents, masquage, modification depuis la fiche 3D (gaine, hauteur de pose, mur, meuble, suppression) et déplacement au doigt des symboles au plafond ou au sol.

## Bibliothèque électrique (8 décembre 2026, branche `claude/calque-electrical-library-ngjkbr`)
Détail : `docs/BIBLIOTHEQUE_ELECTRIQUE.md`, licences : `THIRD_PARTY_LICENSES.md`.
- Phase 1 (audit) terminée et validée par l'utilisateur.
- **1 272 symboles QElectroTech** (licence CC BY 3.0) dans l'onglet « Schémas » : `schemaqet.js` (sans écran), `qetindex.js` + `qet/*.js` générés par `outils/qet2calque.mjs`. Bibliothèque : Calque / QElectroTech / Favoris, catégories, recherche sans accents. Bobines et contacts : renvois croisés et mode « Tester ». Modèle « Relais auxiliaire (symboles QElectroTech) » dans le plan d'exemple.
- Bibliothèque **unique** (`schemabiblio.js`) : 14 familles communes aux symboles de Calque et de QElectroTech, favoris, recherche. **Mode « Tester »** pour environ 280 symboles de la collection (comportement déduit : `comportementQet` dans `schemaqet.js`).
- **Fiches des composants** (format v21) : `bibelec.js` + `bibelecfiches.js` ; 39 fiches (simple / détaillée), bouton ⓘ dans la bibliothèque, caractéristiques saisies sur le symbole (`s.car`), reprises dans la nomenclature.
- **Contrôles des raccordements** (`elecverif.js`) : courts-circuits directs, terre, tension saisie des bobines et récepteurs comparée à celle reçue, moteur sans une phase, bornes oubliées ; folio d'exercice dans le plan d'exemple.
- **Références des normes** (`referentiels.js`) : normes citées et leur statut, règle/version/source de chaque contrôle des schémas, Listes › Normes, versions sur le dossier PDF.
- À faire : bornes typées (fonction de chaque borne dans la bibliothèque, cohérence schéma ↔ bornier) et contrôles (format v21), référentiels, calculs industriels, catalogue fabricants (voir le plan du document).

## Plan d'exemple
- « Exemple : maison et atelier » (`js/exemple.js`) : maison + atelier industriel 40 × 20 m avec mezzanine ; une fonction de chaque phase. **Règle : chaque nouvelle fonctionnalité y est ajoutée** (CLAUDE.md, test `tests/exemple.test.mjs`).

## Phase 6 (terminée)
- **Moteur documentaire** (étape 1, terminée) : Menu › **Dossier PDF**. Un seul PDF avec un cartouche (projet, client, indice, date, page n / N) sur chaque page : page de garde (sommaire, révisions, lecture des statuts), plans techniques à l'échelle, schéma unifilaire et coffret vectoriels, nomenclatures, bilan, métrés et matériel, études d'éclairage. Valeurs estimées marquées « Estimée », valeurs manquantes « Manquante ». Indices de révision A, B, C… gardés dans le plan (format **v8**, champ `doc`).
  - Modules : `js/pdf.js`, `js/svgpdf.js`, `js/documents.js` (sans écran, testés avec Node), `js/dossierui.js` (écran).
- **Moteur de règles versionnées** (étape 2, terminée) : `js/regles.js` (sans écran) + onglet `js/reglesui.js`. 51 règles versionnées (« Calque-règles 2026.11 (1) »), chacune avec sa source, l'édition de la norme et son origine (extrait Legrand, règle générale, contrôle de Calque à rattacher, recommandation, point d'attention). Trois statuts, données utilisées et manquantes. Tous les contrôles existants sont repris (fiche de calcul, différentiels, remplissage, 49 contrôles de `nfcChecks`).
  - Une règle de Calque dont la source n'est pas rattachée à un extrait Legrand n'est jamais « conforme » : respectée → « vérification nécessaire (à confirmer) ».
  - Rapport aussi dans le dossier PDF (chapitre « Rapport de contrôle »).

## Phase 7 (terminée)
- **Mode chantier** (étape 1, terminée) : onglet « Chantier ». Cases « posé » (appareils, circuits), annotations au Pencil, réserves (statut de suivi, dates, échéance), photos localisées (IndexedDB `calque-photos`, hors du plan, dans la sauvegarde complète), historique ; chapitre « Suivi de chantier » du dossier PDF. Format **v9** (`chantier`).
  - Modules : `js/chantier.js` (sans écran), `js/chantierui.js`, `js/photos.js`.
- **Variantes** (étape 2, terminée) : Menu › Variantes. Partie électrique propre à chaque variante, bâtiment commun ; afficher, dupliquer, renommer, version principale, suppression protégée (copie dans l'historique) ; comparaison (appareils, puissance, éclairage, matériel, contrôles) ; chapitre du dossier PDF. Format **v10** (`variantes`).
  - Modules : `js/variantes.js` (sans écran), `js/variantesui.js`.

## Mission « développement autonome » (depuis le 9 novembre 2026)
- **Export DXF** `js/dxf.js` (sans écran) : contexte `DxfCtx` (hérite de `PdfCtx`) qui enregistre le dessin du moteur 2D, calques posés par `drawSceneIn` (`c.calque(nom)`), fichier R12 en Windows-1252. Écran : fenêtre d'export (`export.js`, `composeDXF`).
- **Quantitatif et chiffrage** `js/quantitatif.js` (sans écran) + `js/quantitatifui.js` (onglet « Quantitatif ») : lignes à clé stable (`app:<type>`, `art:<article>`, `comp:<composant>`, `disj:<calibre>:<mono|tri>`, `dd:<type>:<calibre>:<réseau>`, `dda`, `parafoudre`, `mat:<catégorie>|<désignation>`), par pièce et par circuit, prix et temps saisis (`plan.chiffrage`, format **v11**), « mes prix » sur l'appareil (`UL.prix`, `mabiblio.js`), CSV, chapitre du dossier PDF. Saisie d'un prix : `commitLeger` (`interaction.js`) — étape d'annulation et enregistrement sans recalcul du plan ; l'onglet ne refait que les totaux (`valider`, `quantPatch(parent, q)`).
- **Sélection multiple** `js/multi.js` : outil `multi` (« Groupe », `EXT.tools`), sélection dans `ui.multi` (références `{ t, id }`), panneau du groupe par `EXT.inspVide` (chaîné avec celui du chantier), clavier par `toucheGroupe` (`demarrage.js`).
- **Import DXF** `js/dxfimport.js` (sans écran : `lireDxf`, `empriseDxf`, `uniteProbable`, `dessinerDxf`) ; écran dans `fond.js` (`importDxf`) : le DXF est dessiné en image JPEG (4096 px au plus) et devient un fond de plan ordinaire avec `s` exact et `cal: true` (aucun changement de format).
- **Accrochage au fond DXF** `js/fondtraits.js` : `EXT.snap` (appelé par `snapPoint` après les angles des murs), traits en pixels de l'image du fond dans IndexedDB `meta`/`fondtraits:<image>` (hors du plan, non sauvegardés : réimporter le DXF sur un autre appareil ; pas effacés quand le fond est retiré, pour qu'« Annuler » le retrouve).
- **Reconnaissance des murs** `js/dxfmurs.js` (sans écran : `reconnaitreMurs(segments, arcs)`, `segmentsDuDxf`) ; écran : `dxfMurs` dans `fond.js` (murs par `addWall`, ouvertures par `newOpening`, noms des pièces d'après les textes du DXF). Depuis le 13 novembre : reconnaissance dans le repère du fichier (`dxfMurs` déplace ensuite), axes regroupés par écart de 3 cm (indépendant de la position), porte au bout d'un mur contre un mur en travers si un arc est dessiné. Unité : `uniteProbable` écarte l'unité du fichier si elle donne moins de 2 m ou plus de 3 km (`douteuse`, `imperial`).
- **Import IFC** `js/ifcimport.js` (sans écran : lecteur STEP à la demande, repères `IfcLocalPlacement`, volumes `IfcExtrudedAreaSolid` y compris sous `IfcBooleanClippingResult` et `IfcMappedItem`, `lireIfc` → niveaux, murs, ouvertures, locaux en cm) ; écran `js/ifcui.js` (chargé à la demande depuis le menu) : nouveau plan par `openPlan` puis `addWall` / `newOpening`. Fichiers de référence écrits par IfcOpenShell : `tests/maison-ifc4.ifc`, `tests/maison-ifc2x3.ifc`. Depuis le 12 novembre : volumes en facettes (`facettes`, `boiteFacettes`, repris si `plein` entre 0,75 et 1,8), `pointsProduit` pour situer une menuiserie sans réservation, `regrouper` (morceaux superposés), locaux avec point intérieur et surface (`dedans`).
- **Équipement minimal** `js/equipement.js` (sans écran : `besoinsPiece` — seule définition des besoins par pièce, utilisée aussi par `nfcChecks` —, `manquants`, `equiperPiece`) + `js/equipementui.js` (sections des inspecteurs de la pièce et du niveau). Vide de moins de 1 m² au nom automatique (`estVide`, `VIDE_MAX`) : rien n'y est demandé, ni par l'équipement ni par les contrôles de pièce.
  Gros plan (100 logements, 600 appareils) : inspecteur du niveau 23 ms (compte rapide `aPoser`, sans positions) ; équiper tout le niveau 0,3 s.
- **Relier les appareils sans circuit** `js/affectation.js` (sans écran : `relierSansCircuit(plan, ctx)` → proposition ; `nbSansCircuit`) ; écran : `relierAppareils` dans `tableau.js`. À préférer à `generateFromPlan` sur un plan déjà travaillé : la régénération remplace tous les circuits (depuis le 12 novembre : copie de sécurité dans l'historique, `reporterCircuits` fait suivre gaines, cases « posé » et données des circuits identiques ; le graphe des gaines ignore les circuits disparus via `G.portes`).
- **Outil « Mesurer »** `js/mesure.js` (outil `mesure` dans `EXT.tools`, calcul `mesureCalc`) ; rien n'est enregistré dans le plan sauf « Transformer en cotes ».
- **Rappel de la sauvegarde complète** `js/sauvegarde.js` (sans écran : `etatSauvegarde`) + `js/rappelui.js` (date dans IndexedDB `meta`/`sauvegarde` et localStorage `calque.sauvegarde`, bandeau, libellé du menu) ; date enregistrée par `exportAll` quand le fichier est enregistré ou envoyé.
- Mesures sur gros projets (12 novembre 2026) : sauvegarde de 150 photos (219 Mo) : 10 Mo de mémoire au plus à l'écriture, 111 Mo à l'import ; dossier PDF de 100 logements : 115 pages en 0,7 s.
- **Assistant** `js/assistant.js` (sans écran : `avancement(plan, ctx)`) + `js/assistantui.js` (fenêtre, chargée à la demande depuis le menu).
- **Raccordement automatique** : `raccorderCircuit(plan, cid, opts)` dans `itineraire.js` (sans écran, ne modifie pas le plan) ; écran : `raccorderAuto` (`routeui.js`), `creerGaineElec` (`reseaux.js`), boutons dans `metres.js` et l'inspecteur.
- **Disjoncteur d'abonné** : `agcpOf(kva, reseau)` et `KVA_PALIERS` dans `elecdonnees.js` (valeurs usuelles, « estimées »).

## Module « Plans électriques » (13 novembre 2026, branche `claude/calque-electrical-plans-module-tbt1ea`)
Détail : `docs/MODULE_ELECTRIQUE.md`. **Fusionné dans `main` (demande n°11).** Format des plans **v13** (v13 : pose de gaine « cloison », symboles `derivation_mur` et `sortie_rad` ; `poseAHauteur`, `DERIVATIONS` et `tracerALongueur` dans `cheminement.js`).
- **Moteur de câblage** `js/cablage.js` (sans écran) : conducteurs de chaque tronçon de gaine par circuit (`cablagePlan`, mémorisé), désignations, longueurs, quantités (`quantitesConducteurs`, utilisées par `materiel.js` et `quantitatif.js`), contrôles (`controlesCablage`, repris par `regles.js`, règles `cb_…`).
- **Calques et vues** `js/calques.js` (sans écran) + `js/calquesui.js` : 13 calques (dont « Gaines de VMC » depuis le 8 décembre 2026), 8 vues prédéfinies, vues du plan ; visibilité intégrée à `elecVisible` / `ductVisible` / `linkVisible`, rendu (`rendu2d.js`), sélection (`hitTest`, outil Groupe).
- **Gestionnaire de circuits** `js/circuitsui.js` (sélections `{ t: 'circuits' }` et `{ t: 'circuit', id }` par `EXT.obj` / `EXT.insp`), filtre de plusieurs circuits `S.filt.circs` (`circsFiltre` dans `reseaux.js`).
- **Outil « Câbler »** et propositions de raccordement `js/cablerui.js` (outils `cabler` et `propose`, dessin `EXT.cablage`).
- **Nomenclature du tableau** `js/nomenclature.js` ; **export SVG** `js/svgexport.js` ; chapitre `plans_elec` du dossier.

## Onglet « Schémas » (13 novembre 2026)
Éditeur de schémas électriques indépendant du bâtiment, rangé dans le projet (`P.schemas`, format **v14**) : `js/schemasymboles.js`, `js/schema.js` (sans écran), `js/schemaui.js`. Folios A3 avec cartouche, 45 symboles, fils d'équerre, repères et numéros de fils automatiques, renvois croisés, nomenclature, borniers, liste des fils, contrôles, 4 modèles, import du tableau, exports PDF / SVG / DXF. Tests : `tests/schemas.test.mjs`.

## Demandes du 13 novembre 2026 (format v15, branche `claude/elegant-ritchie-zjivgm`)
- Trémie à la forme réelle de l'escalier (`stairZones` dans `symboles.js`, `tremieHoles` dans `vue3d.js`), réglage `tremie: 'aucune'` ; sol d'une pièce supprimé (`sol: 'vide'` sur l'étiquette).
- Terrasse et balcon d'un seul niveau (`ext` sur l'étiquette, `PIECES_EXT` / `estExterieure` dans `noyau.js`) : hors surface habitable et hors contrôles de pièces ; garde-corps de 100 cm.
- Colonne de passage du tableau (`colonneTableau`, `membresColonne`, `tailleColonne` dans `cheminement.js` ; passages `traversee` avec `col`, `tab`, `w`, `d`) : un seul nœud du réseau des gaines, relié directement au tableau ; créée en posant le tableau, suit le tableau (`syncDucts`).
- Conducteurs choisis gaine par gaine (`conds` de la gaine, `choixGaine`, `libelleTroncon`, anomalie `cb_cable_petit` dans `cablage.js`).
- Mode « Tester » des schémas : `js/simulation.js` (sans écran), dessin des contacts dans leur position (`dessinerSymbole(c, o, coul, etat)`), couleurs des potentiels (`SIM_COUL` dans `schema.js`). L'état du test n'est jamais enregistré dans le plan.
- Tests : `tests/demandes.test.mjs`.

## Tableaux NF C 15-100 (`js/normes.js`)
Source fournie par l'utilisateur : Legrand, « NF C 15-100 — Révision 23 août 2024 — Points clés & solutions Legrand » (réf. MM224003).
| Tableau | État |
|---|---|
| Section et calibre par circuit du logement (+ chauffage) | ✅ recopié (p. 16-17, 24-29) |
| Interrupteurs différentiels (nombre, types, 8 circuits, calibre) | ✅ recopié (p. 12-15) |
| Courants admissibles Iz | ⏸ reporté en phase 8 |
| Modes de pose / méthodes de référence | ⏸ reporté en phase 8 |
| Facteurs de correction (température, groupement) | ⏸ reporté en phase 8 |
| Chutes de tension maximales | ⏸ reporté en phase 8 |
| Formule et constantes de chute de tension (ρ, λ) | ⏸ reporté en phase 8 (valeurs usuelles marquées « estimée » en attendant) |
| Coefficients de simultanéité | ⏸ reporté en phase 8 (ks saisissable en attendant) |
| Remplissage des conduits et goulottes | ⏸ reporté en phase 8 (remplissage toujours « vérification nécessaire ») |

Conséquence : les contrôles In ≤ Iz, chute de tension maximale et pouvoir de coupure restent « vérification nécessaire ». **Aucun circuit ne peut donc être « conforme » globalement** : c'est voulu.

**Décision de l'utilisateur (4 novembre 2026)** : les tableaux absents du guide sont **reportés à la toute fin (phase 8)**, car les documents sont payants. Ne pas les redemander avant.

## 15 novembre 2026 — Fiabilisation (branche `claude/lucid-sagan-6h707m`)
- Bouton « Confirmer la suppression » lisible (signalé par l'utilisateur).
- Filet contre les plantages : `js/incidents.js` (journal local, bandeau), Menu › Journal des erreurs (`js/journalui.js`).
- Contrôle des liens entre objets : `js/integrite.js` (sans écran), Menu › Vérifier le plan ; plans abîmés réparés à l'ouverture (réparation dite, copie de sécurité) ; suppressions sans référence orpheline.
- Démarrage lent sans perte (« Ouverture… », écran inactif jusqu'à l'ouverture) ; calibre et section manquants dits partout et signalés par le contrôle NF C 15-100.
- Tests : **208/208** (`tests/fiabilite.test.mjs`, 12 tests). Essais iPad : voir `NEXT_SESSION.md`.
- Suite (même branche) : choix du panneau de droite qui débordaient corrigés, panneau plus large et plus lisible, explications repliées derrière ⓘ (`js/aide.js`), plancher et plafond composés soi-même et « Mes compositions » (`S.mesCompos`), meubles d'angle de cuisine (types `meuble_angle`, `meuble_haut_angle`, `plan_angle`). Tests : **214/214**.
- Panneau de droite en volets (`js/volets.js`, réglages `S.volets`, `S.voletsTous`). Fusion de `main` (composition par tronçon). Tests : **217/217**.
- Pistes : bouton « Voir » sur chaque ligne de « Vérifier le plan » (aller à l'objet) ; essai réel d'un incident sur l'iPad (Safari) pour vérifier le texte des erreurs.

## 15 novembre 2026 (soir) — Électroménager intégré (branche `claude/sharp-thompson-n0tvun`)
- Appareils intégrés dans les meubles : `js/integration.js` (sans écran : hôtes acceptés, position qui suit le meuble, creux de la 3D, nettoyage v18), `js/integrationui.js` (sections « Électroménager intégré », « Intégration », « Raccordement électrique », « Puissance du chauffage »).
- « Équipement minimal » propose la sortie de câble des radiateurs du mobilier et les prises des appareils (`appareilsARaccorder`, `equipement.js`). Puissance conseillée d'un radiateur : `puissanceConseillee` (`thermique.js`), fiche « Puissance conseillée d'un radiateur » dans l'onglet Calculs.
- « Local chauffé » (`COTES.chauffe`, `thermique.js`) au-dessus et au-dessous d'un niveau. Passages entre étages dans la couche de passage du mur, sinon en goulotte : `logementPassage`, `placerPassages` (`compositions.js`), appelé par `commit()` ; `elec[].libre` pour un passage laissé où il est posé.
- Format **v18** (`items[].dans`, `items[].ox`, `elec[].libre`), règle « integre-meuble » dans `integrite.js`. Tests : **224/224**.
- Pistes : bouton « Voir » sur les lignes de « Vérifier le plan » ; appareils intégrés dans un meuble d'angle en L (non proposé pour l'instant) ; puissance conseillée tenant compte d'une marge de relance saisie.

## 16 novembre 2026 — Câbles à tirer et boîtes de dérivation (branche `claude/dazzling-babbage-7wt87f`)
- « Équipement minimal » propose aussi le raccordement de la hotte (prise à 1,80 m), du sèche-serviettes (sortie de câble), du chauffe-eau, du réfrigérateur, du micro-ondes et de la chaudière du mobilier (`RACCORD`, `equipement.js`).
- « Câbles à tirer » (pièce et niveau) : appareils déjà posés sans circuit ou pas encore reliés au tableau (`cablesATirer`) ; « Tirer les câbles » les rattache à un circuit (seuls ceux-là, circuits existants inchangés) puis propose les gaines de leurs circuits (`tirerCables`, `equipementui.js`).
- Raccordement automatique **en boîtes de dérivation** (`js/boites.js`, sans écran) : boîte au plafond de chaque pièce où le circuit a au moins deux points (position : somme des longueurs la plus courte, à 30 cm des murs ; boîte libre déjà posée reprise), reliées de boîte en boîte depuis le tableau par le plafond, chaque appareil descend de sa boîte dans le mur ou la cloison ; circuit d'un seul appareil direct depuis le tableau ; jamais d'appareil à appareil. Réglage `S.raccMode` (Tableau électrique › Cheminements) : « Boîtes de dérivation (plafond et cloisons) » par défaut, ou « De proche en proche ». Propositions affichées (boîtes en carrés orange), rien n'est créé avant « Valider ».
- Câbles RJ45 : panneau d'une prise RJ45 › « Relier au coffret de communication », panneau du coffret › « Relier les prises RJ45 » (`js/vdi.js`, `rj45Section`) ; un câble par prise, au plafond ; exclus du courant fort ; ligne de matériel.
- Fiche « Position d'une boîte de dérivation » dans l'onglet Calculs.
- Soir : descente des gaines dans la couche de passage du mur au-dessus de chaque appareil mural (`descenteMur`, `itineraireEntre`, 3D) ; note de calcul du chauffage pièce par pièce avec relance, export PDF et chapitre du dossier (`js/notechauffage.js`, format **v19** : `install.frh`). Plan d'exemple : prises de la chambre et du séjour raccordées en boîtes. Pas de changement de format.

## 17 novembre 2026 — Murs inclinés, toits, terrasses, piscine, chauffe-eau, KNX, ossature bois (branche `claude/jolly-heisenberg-lrjp4n`)
- **Format v20** (migration `MIGRATIONS[19]` → `nettoyerV20`, `toits.js`) : `P.surfaces[]` (toits et terrasses), mur `incl` (°, vers le côté 1), `masque` (caché en 3D), `oss` (entraxe d'une ossature), `install.nord`, symbole `ce` (chauffe-eau) et `knx`, plan `knx` (`zone`, `groupes`).
- Toits et terrasses : moteur `toits.js` (plans des pans = minimum de plans linéaires, pans par découpage, surfaces, faîtage, orientation, calepinage des panneaux, `surfaceSous`, `dessusEn`), écran `toitsui.js` (outil `surface` « Toit / sol », `EXT.hitBas` : sélection après les objets du plan et avant les pièces ; poignées `spt` des angles dans `interaction.js`) ; 3D : `surface3`, `nappe3`, `prisme3` (pignons), panneaux, symboles `SUR_TOIT` ; terrasse percée par une piscine.
- Murs inclinés : 3D par cisaillement du lot de géométrie (`shearGB`, `vue3d.js`), plan : haut du mur en pointillés ; section « Inclinaison » (`inclinaisonMurSection`, bouton « Maison en A »).
- Piscine : meubles `piscine`, `spa` ; `piscine.js` (volumes 0 / 1 / 2, appareils dans les volumes, « vérification nécessaire ») ; section du panneau dans `toitsui.js` ; catégorie `piscine`, circuit `piscine`.
- Chauffe-eau : `ecs.js` (types, volume conseillé estimé, instantané, temps de chauffe, circuit) et `ecsui.js` ; nouveaux symboles `ce_solaire`, `ce_instant`, `ce_chaudiere`, `capteur_solaire`.
- KNX : catégorie `knx` (15 symboles), `estLienKNX` (`cheminement.js`, comme `estLienRJ45`, exclu du réseau des gaines), `knx.js` (lignes, adresses physiques, contrôles, sorties, adresses de groupe, CSV, `cablesBus`), `knxui.js` ; circuit `domotique`.
- Ossature bois : matériaux et compositions « à l'américaine » (`compositions.js`, `coucheOssature`), `ossature.js` (`montantsDuMur`), montants dessinés dans `drawCouches`, section « Ossature bois » (`compositionsui.js`).
- Onglet Calculs : familles `energie`, `ecs`, `knx` (8 fiches).

## 24 novembre 2026 — Sélection au double toucher, plan allégé (branche `claude/epic-darwin-7h2k3r`)
- Outil Sélection : réglage `S.selection` (`'double'` par défaut, `'simple'` = avant). `estChoisi`, `selDouble`, `astuceSel`, `DBL_MS` (450 ms) dans `interaction.js` ; `isDoubleTap(sp, clé, délai)`.
- Plan allégé : réglage `S.lisible` ; `OCC` (boîtes des textes à l'écran) créé par `drawScene` à l'écran seulement ; `placerEtiquettesPieces`, `placeLibre`, `occEcran`, `dernieresEtiquettes` (`rendu2d.js`) ; `elecSize` réduit le minimum à l'écran (`K.ecran`, aussi dans `K_screen`).
- Tests : les anciens tests démarrent avec `selection: 'simple'` (`tests/outils.mjs`).

## 9 décembre 2026 — Onglets simplifiés, schéma seul (branche `claude/schemas-sans-plan-9665`)
- `js/onglets.js` : `majOnglets` (onglets visibles), `vueAutorisee` (appelée au début de `setView`, `tableau.js`), `activerChantier` (réglage `S.chantier`), `ouvrirCalculs` / `fermerCalculs`, `creerSchema` / `nouveauSchemaSeul` / `ajouterPlanBatiment`.
- Schéma seul : `P.seulSchemas = true` (facultatif, format v21 inchangé). Seul l'onglet Schémas ; toute autre vue demandée reste sur Schémas (sauf Calculs).
- Onglet Chantier : masqué tant que `S.chantier` est éteint ; `setView('chantier')` allume le réglage. Plus d'onglet Calculs (Menu).
- Plantage corrigé : `schemaui.js` (survol / toucher sans folio).
- Contacts : `SU.attente` (contact qui attend sa bobine), `bobinesPour`, `associer`, `attendreBobine`, `SU.repImpose` (« Ajouter un contact » d'une bobine), `inverserContact` (`schemaui.js`). Le moteur `schema.js` n'a pas changé (`repereNouveau` reste utilisé pour les autres symboles).
- Schémas (soir) : en mode Tester, le doigt actionne les commandes même avec `S.pencil` ; `equipotentielles` relie les bornes accolées sans fil (`n.sansFil`, sans numéro automatique, hors `listeFils`) ; `brancherSecteur` (`schemaui.js`).
- Pavé tactile : `typeMolette(e)` → 'pince' | 'pave' | 'souris', `zoomPince`, `brancherPincementMac` (`noyau.js`), utilisés par le plan (`interaction.js`), les schémas et la 3D (`v3Wheel`).

## 11 décembre 2026 — Cheminements et schéma automatique (branche `claude/cheminements-schema-auto`, format v22)
- `d.auto` / `e.auto` (gaine, boîte de dérivation) : posé par `validerRaccordement` ; facultatif.
- `cheminementsASupprimer(plan, { cid, manuelles })` / `appliquerSuppression` (`cheminement.js`) ; écran `supprimerCheminement(cid)` (`metres.js`), appelé aussi par le panneau d'un circuit (`circuitsui.js`, import à la demande).
- Deux cheminements (format v22) : `d.ver` 'lisible' | 'chantier' (gaines électriques, boîtes de dérivation ; absent = commun). Calculs : `versionCalcul(plan)` = 'chantier' sauf copie `planEnVersion(plan, ver)` (champ `vueGaines`, jamais enregistré) ; `grapheGaines`, itinéraires, matériel et `boiteExistante` filtrent par `dansVersion`. Affichage : `S.vueGaines` ('lisible' par défaut), `vueGaines()` (`reseaux.js`). Moteur du cheminement chantier : `raccchantier.js` (`raccorderChantier`, `droiteLibre`).
- Schéma automatique : `schemaauto.js` (`branchesCircuit`, `schemaDeveloppe`, `remplacerAuto`) et `schemacablage.js` (`schemaCablage`, `arbreGaines` à partir de `cheminCircuit`, `reseaux`), écran `ouvrirSchemaAuto` (`schemaui.js`). Folios `f.auto` ('developpe' | 'cablage'), fils `w.fn` (couleur `COUL_FN`, `schema.js`). Option `libelles.seulement` (Set d'ids de circuits) : plan d'exemple. Étiquettes de suite « C2·R1 » (les étiquettes de même nom sont reliées sur tout le schéma : jamais de nom commun à deux circuits).
- Symboles ajoutés : `permut`, `prise_t` (fin de leurs listes ; bornes des autres symboles inchangées).

## Tests
- Décompte au 8 décembre 2026 : **58 fichiers de test**, environ 262 tests déclarés. Depuis le 23 novembre 2026, seuls les tests des modules touchés sont lancés (règle 8 de `CLAUDE.md`) : `bibelec` (4), `elecverif` (6), `referentiels` (3), `qet` (6) ajoutés en décembre ; dernière suite complète lancée pour le format v21.
- `node --test tests/*.test.mjs` : **251/251 réussis** (24 novembre 2026, `selection` (4 tests)) ; avant : **241/241 réussis** (17 novembre 2026 (`exterieur` (6 tests), `exemple` +1) ; avant : **234/234 réussis** (16 novembre 2026 soir, `notechauffage` (2 tests), `boites` (5 tests)) ; avant : **231/231** (`rj45` (2 tests)) ; avant : **224/224 réussis** (15 novembre 2026 soir, `integration` (7 tests)) ; avant : **215/215 réussis** (15 novembre 2026, ergonomie : `ergonomie` (7 tests), volets du panneau) ; avant : **208/208 réussis** (fiabilisation : `fiabilite` (12 tests)) ; avant : **187/187 réussis** (13 novembre 2026, demandes v15 : `demandes` (12 tests)) ; avant : **175/175 réussis** (onglet Schémas : `schemas` (4 tests)) ; avant : **171/171 réussis** (13 novembre 2026, après les demandes sur les gaines : `gaines` (2 tests)) ; avant : 169/169 (13 novembre 2026, module « Plans électriques » : `cablage` (5 tests), `planselec` (7 tests), `exemple` (2 tests)).
- Fichiers : `architecture`, `stockage`, `ipad`, `bibliotheque`, `technique`, `composants`, `fond`, `catalogue`, `calcul` (15 tests, valeurs calculées à la main), `fiche` (4 tests), `cheminement` (9 tests), `eclairage` (6 tests, fichiers de synthèse dans `tests/synthese.mjs`), `vue3d` (3 tests), `documents` (7 tests), `regles` (5 tests), `exemple` (1 test), `chantier` (6 tests), `variantes` (4 tests), `dxf` (3 tests), `quantitatif` (6 tests), `multi` (4 tests), `dxfimport` (3 tests), `routage` (5 tests), `dxfmurs` (4 tests), `ifc` (7 tests), `assistant` (2 tests), `equipement` (4 tests), `sauvegarde` (5 tests), `affectation` (4 tests), `regeneration` (3 tests), `mesure` (2 tests), `migrations` (2 tests : v1 → v11 sans perte, v2 à v10), `fondtraits` (2 tests).
- Tests : les polices d'internet sont bloquées dans les tests (`tests/outils.mjs`) : le test d'image de `ipad.test.mjs` qui échouait de temps en temps (police arrivée en cours de test) est stable (3 suites complètes de suite sans échec, 11 novembre 2026).

## Points ouverts
- Essais iPad de la phase 5 : **validés** par l'utilisateur le 5 novembre 2026 (« tout marche »), y compris un vrai fichier IES / LDT de fabricant. Essais iPad de la phase 4 : **validés** le 5 novembre 2026. Phase 3 validée sur iPad le 5 novembre 2026.
- 3D : un appareil mural ne se déplace pas depuis la 3D (sur le plan seulement) ; la coupe n'a pas de face de remplissage (les murs coupés paraissent creux).
- Itinéraire proposé niveau par niveau (passer d'un étage à l'autre par un passage entre étages déjà raccordé).
- Import des catalogues fabricants : mis de côté par l'utilisateur (module `js/catalogue.js` prêt, inactif).
- Raccordement automatique : les gaines proposées peuvent longer un mur par l'extérieur ou se superposer entre circuits (une gaine par circuit) : à corriger à la main si besoin. Un cheminement commun existant (sans circuit attitré) est utilisé ; les gaines proposées ne sont pas regroupées entre elles.
- Reconnaissance des murs : validée sur des plans de synthèse (droits, tournés, avec du « bruit ») ; sur un vrai plan d'architecte le résultat dépendra du dessin (murs en hachures pleines, murs courbes, poteaux : non reconnus) : à essayer avec un fichier réel et à ajuster.
- Sauvegarde complète : écrite par morceaux (`photosEnParties`) et relue par morceaux (`js/lecture.js`, `lireSauvegarde`) : 225 Mo → 10 Mo de mémoire à l'écriture, 111 Mo à la lecture (au lieu de 239 et 377). Un « Envoyer le fichier du plan » d'un seul plan avec beaucoup de photos est encore écrit et lu d'un seul tenant (rare).
- Import IFC : validé sur des maquettes écrites par IfcOpenShell, sur une vraie maquette Allplan 2016 de l'utilisateur, et (12 novembre 2026) sur six maquettes publiques Revit 2011 / 2015 / 2021 et ArchiCAD 11 / 18 (fichiers hors du dépôt) : tous les murs droits lus, y compris ceux décrits en facettes ; portes et fenêtres sans réservation placées d'après leur volume (`deduite`) ; morceaux empilés regroupés (`fusions`) ; murs en hauteur écartés. Murs courbes ou en L d'un seul bloc non repris (comptés) ; murs non rectangulaires (pignons) repris par leur plus grande longueur. Maquette de construction très détaillée (peaux de mur séparées) : plan chargé, à nettoyer à la main.
- Import DXF : essayé avec des fichiers écrits par ezdxf et par Calque, et (13 novembre 2026) sur deux vrais plans publics (maison AutoCAD 2004 en pouces, bâtiment Ceco.NET en mètres) : unité invraisemblable du fichier écartée, murs principaux reconnus, noms des pièces repris du calque des textes. « Créer aussi les murs » reste une proposition : sur un vrai plan, les grandes pièces ouvertes, les portes sans arc et les menuiseries dessinées en traits multiples ne ferment pas toujours les pièces. Pas encore essayé sur un plan français (ArchiCAD, Revit, AutoCAD). DXF binaire et DWG non lus.
- Export DXF : non essayé dans AutoCAD lui-même (vérifié avec la bibliothèque ezdxf et un rendu) ; à ouvrir une fois dans le logiciel du destinataire.

## Branches
- `main` : version utilisée tous les jours (GitHub Pages). **Contient tout le travail** au 8 décembre 2026 : toutes les branches ci-dessous y sont fusionnées.
- Branches de développement déjà fusionnées (vérifié le 8 décembre 2026) : `claude/layer-modification-prompt-feasibility-nw7oa4` (phases 1 à 7), `claude/ecstatic-sagan-juah82` (mission autonome), `claude/beautiful-sagan-pd72qi`, `claude/calque-electrical-plans-module-tbt1ea` (plans électriques), `claude/elegant-ritchie-zjivgm` (demandes v15), `claude/loving-thompson-b92t8x` et `claude/wall-composition-per-room-877z62` (compositions), `claude/lucid-sagan-6h707m` (fiabilisation), `claude/sharp-thompson-n0tvun` (électroménager intégré), `claude/dazzling-babbage-7wt87f` (boîtes de dérivation, RJ45, note de chauffage), `claude/jolly-heisenberg-lrjp4n` (toits, KNX, chauffe-eau), `claude/awesome-dirac-wyg7fq` (ordinateur), `claude/epic-darwin-7h2k3r` (sélection, plan allégé), `claude/calque-electrical-library-ngjkbr` (bibliothèque électrique).
- `claude/gifted-mayer-ahl68h` : mise à jour de la documentation (8 décembre 2026), à fusionner.

## 14 novembre 2026 — Composition des murs, cloisons, planchers et plafonds (branche `claude/loving-thompson-b92t8x`)
- Murs et cloisons couche par couche (`couches`, `cn`), plancher et plafond par niveau (`sol`, `plafond`) : compositions types et couches modifiables ; épaisseur du mur = somme des couches.
- Gaines « Cloison », « Sol », « Plafond » : logement dans les couches (contrôle géométrique de Calque) et « Placer dans la couche de passage ».
- Dessin des couches sur le plan et dans les exports ; surfaces des matériaux estimées par niveau.
- Format **v16**. Tests : **190/190**. Essais iPad : voir `NEXT_SESSION.md`.
- Pistes : couches visibles dans la vue 3D, composition par pièce (plancher différent d'une pièce à l'autre), lignes du quantitatif pour les matériaux.
- Suite (même branche) : déperditions thermiques des murs, pièces et niveaux (`thermique.js`, `thermiqueui.js`), gaine dans une couche choisie du faux plafond, grande fenêtre « Ajouter un niveau », élargissement d'un mur vers un côté. Format **v17**. Tests : **193/193**.
- Onglet « Calculs » (`formules.js`, `calculsui.js`) : 21 calculs expliqués et essayables. Tests : **195/195**.
- Branche `claude/wall-composition-per-room-877z62` : composition d'un seul tronçon de mur (par défaut) ou du mur entier, copier-coller d'une composition. Sans changement de format. Tests : **197/197**.
