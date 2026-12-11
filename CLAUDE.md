# CLAUDE.md — instructions permanentes pour le développement de Calque

À lire au début de **chaque** session, avant toute modification, avec `PROJECT_STATE.md` (état du projet), `TECHNICAL_DECISIONS.md` (choix techniques), `NEXT_SESSION.md` (consignes de la session), `ROADMAP.md` et `PROGRESS.md`.
Une session par phase : à la fin de chaque phase, mettre à jour ces trois fichiers et réécrire `NEXT_SESSION.md` pour la phase suivante.
`README.md` est la page d'accueil du dépôt sur GitHub (présentation pour l'utilisateur, liste des documents) : la compléter quand une fonction visible ou un document est ajouté. `GUIDE_DEVELOPPEUR.md` explique à un autre développeur (copie reçue en zip, son propre Claude Code) comment travailler et tester : le tenir à jour si l'installation des tests ou les règles techniques changent.

## Le projet

Calque est une application web installable (PWA) de dessin de plans de bâtiment avec implantation électrique, tableau NF C 15-100 et maquette 3D.
L'objectif est d'en faire progressivement un outil professionnel de conception électrique (voir `ROADMAP.md`).
L'appareil principal de l'utilisateur est un **iPad Air M4 11 pouces avec Apple Pencil Pro**, utilisé en paysage et en portrait.

## Règles impératives de l'utilisateur

1. **Ne jamais modifier la branche `main`.** C'est la version que l'utilisateur utilise tous les jours, publiée par GitHub Pages.
   - Tout le travail se fait sur la branche de développement indiquée au début de la session (phases 1 à 7 : `claude/layer-modification-prompt-feasibility-nw7oa4` ; mission de novembre 2026 : `claude/ecstatic-sagan-juah82` ; module « Plans électriques » : `claude/calque-electrical-plans-module-tbt1ea` ; bibliothèque électrique : `claude/calque-electrical-library-ngjkbr` ; compositions des murs : `claude/loving-thompson-b92t8x` ; composition par tronçon : `claude/wall-composition-per-room-877z62` ; fiabilisation : `claude/lucid-sagan-6h707m` ; électroménager intégré : `claude/sharp-thompson-n0tvun` ; boîtes de dérivation et câbles à tirer : `claude/dazzling-babbage-7wt87f` ; toits, KNX, chauffe-eau : `claude/jolly-heisenberg-lrjp4n` ; confort sur ordinateur : `claude/awesome-dirac-wyg7fq` ; sélection au double toucher et plan allégé : `claude/epic-darwin-7h2k3r` ; bibliothèque électrique (suite) : `claude/calque-electrical-library-ngjkbr` ; documentation : `claude/gifted-mayer-ahl68h` ; onglets simplifiés et schéma seul : `claude/schemas-sans-plan-9665` ; mode Tester au doigt et secteur : `claude/automaintien-secteur-6293` ; cheminements « Lisible / Chantier » et schéma automatique : `claude/cheminements-schema-auto`), partie de `main`.
   - L'utilisateur fusionne lui-même dans `main` quand il le décide. On lui explique comment.
2. Pas de force push, pas de réécriture d'historique, pas de création de dépôt.
3. Partir du code existant. Ne pas reconstruire de zéro, ne pas supprimer de fonctionnalité, ne pas remplacer un moteur qui fonctionne par une version simplifiée.
4. **Aucune fausse donnée** : pas de référence fabricant inventée, pas de résultat simulé présenté comme réel, pas de valeur manquante remplacée en silence.
   - Les données sont marquées « vérifiée », « saisie » ou « estimée ».
5. **Réglementation.** Ne jamais afficher de conformité globale si tout n'a pas été vérifié. Il y a trois statuts : conforme / non conforme / vérification nécessaire.
   - Chaque règle indique sa source et l'édition de la norme.
   - Source autorisée par l'utilisateur : les extraits NF C 15-100 publiés par Legrand. Le texte de la norme AFNOR n'est pas reproduit.
   - Extrait reçu : guide Legrand « NF C 15-100 — Révision 23 août 2024 — Points clés & solutions Legrand » (réf. MM224003). Tableaux recopiés dans `js/normes.js`.
6. Le hors ligne est prioritaire. Aucune dépendance cloud, aucun abonnement, aucun serveur obligatoire.
7. Compatibilité totale avec les plans existants. Toute évolution du format passe par une migration et une copie de sécurité.
8. Tester chaque modification. Ne pas déclarer terminé ce qui n'est que visible à l'écran.
   - **Demande de l'utilisateur (23 novembre 2026) : ne pas lancer toute la suite de tests à chaque modification.** Lancer seulement les tests logiques pour ce qui a été touché (le fichier de test du module modifié, ceux des modules qui l'utilisent, `exemple.test.mjs` si le plan d'exemple change, `architecture.test.mjs` si un fichier est ajouté). La suite complète seulement si l'utilisateur la demande, ou pour un changement profond (format des plans, moteur partagé comme `noyau.js` ou `interaction.js`) : le dire avant.
   - Règle confirmée par l'utilisateur le 26 novembre 2026 (« option 1 ») : pour un moteur partagé, lancer la suite complète en le disant juste avant, sans attendre de réponse.
9. **S'arrêter et demander** avant toute décision qui risque de détruire des données, de casser une fonction existante ou de changer profondément l'architecture sans retour possible.
   - Pour le reste, décider de façon autonome.
10. Langue : français, pour l'interface, les commentaires et les échanges. L'utilisateur débute sur GitHub : lui donner des explications simples et concrètes, adaptées à l'iPad.
11. Ne jamais demander de mot de passe, de jeton ou de clé.
12. **Plan d'exemple** : chaque nouvelle fonctionnalité est **toujours ajoutée au plan d'exemple** (`js/exemple.js`, Menu › Ouvrir le plan d'exemple), pour que l'utilisateur l'essaie tout de suite sur l'iPad.
   - Compléter aussi `tests/exemple.test.mjs`, qui vérifie que chaque fonction y figure.
   - Les valeurs du plan d'exemple sont des valeurs d'exemple marquées « saisie », avec leur origine : jamais présentées comme des données de fabricant ou des valeurs réglementaires.

## Architecture actuelle (détail et modèle de données : `docs/ARCHITECTURE.md`)

- Depuis la phase 1b, `index.html` ne contient plus que la page (styles et structure). Le code est réparti en **modules JavaScript natifs** dans `js/` (un fichier par moteur), chargés par `js/main.js`.
  - Un module ne réaffecte jamais une variable importée : il passe par `setP`, `setGEO`, `setRC` ou `setDIMHIT`.
  - Ce qui sert à plusieurs modules dès le chargement va dans `js/noyau.js`.
  - Événements entre modules : `js/evenements.js` (`EV.PLAN_CHANGE`, `EV.PLAN_OUVERT`).
  - `package.json` (`"type": "module"`) permet d'importer les modules sans écran dans Node.
- Pas de bibliothèque externe ni de compilation. 3D en WebGL 2 écrit à la main, PDF généré par un module intégré.
- Modèle de données : un plan est un objet JSON `P` (`levels, nodes, walls, openings, items, elec, rooms, dims, texts, circuits, rcds, links, ducts, install`).
  - Unités : centimètres, axe Y vers le bas. Chaque objet a un `id` unique et un niveau `lv`.
- La 2D et la 3D lisent le même `P` : il n'y a jamais de seconde copie des données.
- Sauvegarde (depuis la phase 1a) : **IndexedDB**, base `calque`, avec les magasins `plans` (liste), `data` (contenu), `versions` et `vdata` (historique), et `meta`.
  - `localStorage` (`calque.p.<id>`, `calque.idx`, `calque.cur`) reste une copie de secours « au mieux ». Il est relu à chaque démarrage (`syncFromLocal`) et n'est jamais effacé par la migration.
  - `saveNow()` n'affiche « Enregistré » que si une écriture a réussi. Sinon : « Non enregistré » et une alerte.
  - Format des plans : `PLAN_VERSION` (dans `noyau.js`, actuellement 22) + `MIGRATIONS[n]` (dans `stockage.js`, fonction `migratePlan`). **Toute évolution du format doit ajouter une migration et un test.**
  - Photos du chantier (phase 7) : base IndexedDB à part `calque-photos` (`js/photos.js`), jamais dans le plan ; incluses dans la sauvegarde complète.
  - Le code `window.claude` (enregistrement en ligne) est inactif sur GitHub Pages.
- `sw.js` : Service Worker « réseau d'abord » (cache : voir `CACHE` dans `sw.js`). Tous les fichiers de `js/` sont dans `CORE`.
  - **Penser à changer le nom du cache et la liste `CORE`** à chaque ajout de fichier (un test le vérifie).
  - Avis « nouvelle version disponible » : `js/miseajour.js`.

- Rendu 2D (depuis la phase 1c) :
  - `drawScene` ne dessine à l'écran que les objets de la zone visible (`VIEW`, marge de 160 px). Les exports PDF/PNG dessinent toujours tout.
  - `requestRender(true)` = seule la couche du dessus change (curseur, aperçu). Le plan est alors repris d'une image mémorisée (`SCENE`), utilisée seulement si le dessin du plan dépasse 4 ms. **Tout changement du plan doit appeler `requestRender()` sans argument.**
  - Diagnostic pour les tests : `?debug=nocull`, `?debug=cache`, `?debug=nocache`.
- Cheminements (depuis la phase 4) : les gaines électriques sont des `ducts` (`sys: 'elec'`) avec `kind`, `pose`, `cids` ; passages entre étages = symboles `traversee` jumeaux ; zones interdites `zones[]`.
  - Calculs sans écran : `cheminement.js` (réseau des gaines, longueurs), `itineraire.js` (itinéraire, conflits), `materiel.js` (remplissage, matériel). Écran : `routeui.js`, `metres.js` (onglet « Cheminements »).
  - La longueur L de la fiche vient du plan (« estimée ») tant qu'aucune longueur n'est saisie.
- Export DXF (`js/dxf.js`) : `DxfCtx` enregistre le dessin du moteur 2D ; `drawSceneIn` annonce le calque de chaque étape par `c.calque(nom)` (sans effet sur un vrai canvas). Tout nouveau dessin du plan doit rester compatible avec ce contexte (pas de `drawImage` indispensable, pas de dégradé).
- Quantitatif et chiffrage (`js/quantitatif.js`, `js/quantitatifui.js`) : aucun prix fourni par Calque ; total « partiel » tant qu'une ligne est sans prix.
- Annuler/rétablir : `packPlan`/`unpackPlan`, états découpés en blocs partagés entre étapes (150 étapes, environ 30 millions de caractères au maximum).
- Plans électriques (13 novembre 2026, `docs/MODULE_ELECTRIQUE.md`) : moteur de câblage `cablage.js` (sans écran), calques et vues `calques.js` (sans écran) + `calquesui.js`, gestionnaire de circuits `circuitsui.js`, outil « Câbler » et propositions de raccordement `cablerui.js`, nomenclature du tableau `nomenclature.js`, export SVG `svgexport.js`.
  - Tout objet du plan appartient à un calque (`calqueDeElec`, `calqueDeGaine`) ; un nouveau type d'objet doit être rangé dans un calque et respecter le verrouillage dans `hitTest` et l'outil Groupe.
  - Dessin du câblage : point d'extension `EXT.cablage` (au-dessus des gaines, sous les appareils).
- Schémas électriques (onglet « Schémas », format v14, `P.schemas`) : bibliothèque `schemasymboles.js` et moteur `schema.js` (sans écran : équipotentielles, repères, renvois, nomenclature, borniers, liste des fils, modèles, import du tableau, dessin d'un folio pour l'écran, le PDF, le SVG et le DXF), écran `schemaui.js`. Unités : millimètres sur un folio A3 ; bornes des symboles sur la grille de 5 mm (un test le vérifie).
- Bibliothèque électrique (8 décembre 2026, `docs/BIBLIOTHEQUE_ELECTRIQUE.md`) : 1 272 symboles de la collection QElectroTech (licence CC BY 3.0, `THIRD_PARTY_LICENSES.md`) dans l'onglet « Schémas » : `schemaqet.js` (sans écran) ; `qetindex.js` et `qet/*.js` sont **générés** par `outils/qet2calque.mjs` (ne pas les modifier à la main). Bibliothèque unique par familles `schemabiblio.js` (sans écran) ; comportement en mode « Tester » : `d.sim` (`comportementQet`), lu par `comp(d)` dans `simulation.js` (un nouveau symbole de Calque se déclare dans `comp`). Identifiant `qet:<chemin>` ; dessins chargés à la demande (`chargerPourSchemas` avant tout dessin ou export). **Ne jamais déplacer ni réordonner les bornes d'un symbole de `schemasymboles.js`** (empreinte testée dans `tests/qet.test.mjs`).
- Schéma automatique du plan (11 décembre 2026, format v22) : `schemaauto.js` (schéma développé par différentiel) et `schemacablage.js` (schéma de câblage par circuit, sur le cheminement chantier), sans écran ; écran « Schéma du plan » (`schemaui.js`). Folios créés `f.auto`, remplacés seulement par « Mettre à jour depuis le plan » (`remplacerAuto`) ; fils `w.fn` = couleur du conducteur. Les étiquettes de même nom sont reliées sur tout le schéma : une étiquette créée automatiquement porte le nom du circuit (« C2·R1 »), sauf L, N, PE.
- Fiches des composants (format v21) : `bibelec.js` (sans écran : 39 composants génériques, `composantDe(d)` pour les symboles de Calque et de QElectroTech, caractéristiques à relever, `nettoyerCar`, `texteCar`) ; textes `bibelecfiches.js` (chargés à la demande, deux niveaux de lecture). Caractéristiques **saisies** sur le symbole du schéma (`s.car` { clé: { v, st, src } }), reprises dans la nomenclature ; Calque ne propose aucune valeur. Un nouveau symbole de Calque se range dans `PAR_TYPE` (`bibelec.js`, un test le vérifie).
- Contrôles des raccordements (`elecverif.js`, sans écran) : courts-circuits directs, terre reliée à un conducteur actif, tension saisie d'une bobine ou d'un récepteur différente de celle qu'il peut recevoir (contacts supposés fermés ; réseau 230/400 V supposé entre phase et neutre, dit dans le message), moteur sans une phase, bornes oubliées. `controlerTout(sch)` = `controlesSchema` + `controlesRaccordements` (utilisé par l'écran) ; aucun champ nouveau dans le plan.
- Références des normes (`referentiels.js`, sans écran) : `NORMES` (chaque norme citée par Calque et son statut : `extrait` pour la seule NF C 15-100 du guide Legrand, `cite` = texte non consulté), `CONTROLES_SCHEMA` (règle, version, source de chaque contrôle des schémas : **tout constat porte `regle`**, un test le vérifie), `VERSIONS` / `texteVersions()` imprimés sur les documents. **Toute norme citée dans une fiche doit être répertoriée dans `NORMES`** (test). Écran : `referencesView` (`reglesui.js`), Listes › Normes (`schemaui.js`).
- Composition des murs, cloisons, planchers et plafonds (format v16) : moteur `compositions.js` (sans écran : matériaux, compositions types, bandes d'un mur, logement et placement des gaines, surfaces), écran `compositionsui.js`. `w.th` = somme des couches (`appliquerAuMur`) ; dessin `drawCouches` (`rendu2d.js`, sans découpage, compatible PDF/SVG/DXF).
- Déperditions thermiques (format v17) : moteur `thermique.js` (sans écran : U des parois, déperditions d'un mur, d'une pièce, bilan d'un niveau ; méthode simplifiée, jamais présentée comme réglementaire), écran `thermiqueui.js`. Les pièces sont fournies par l'appelant (`geo(lv).rooms`).
- Épaisseur d'un mur : `changerEpaisseur` (`compositions.js`) élargit le mur entier (tronçons alignés, `tronconsDuMur`) au centre ou vers un côté, en déplaçant ses angles. Option `{ seul: true }` : un seul tronçon (choix « Ce tronçon », par défaut pour une composition) ; un voisin aligné non modifié bloque le déplacement des angles (élargissement au centre).
- Liaisons des schémas : par fil, ou bornes accolées sans fil (`sansFil` dans `equipotentielles`, sans numéro automatique). En mode Tester, le doigt actionne les commandes même avec le réglage Apple Pencil.
- Onglets (9 décembre 2026, `onglets.js`) : en haut Plan, 3D, Tableau, Schémas ; Chantier seulement si le réglage `S.chantier` est allumé (Menu › Réglages) ; Calculs par Menu › Comprendre les calculs. Schéma seul (`P.seulSchemas`, facultatif, sans migration) : seul l'onglet Schémas ; `setView` passe par `vueAutorisee`.
- Onglet « Calculs » : catalogue `formules.js` (sans écran) et écran `calculsui.js`. **Tout nouveau calcul ajouté à Calque doit y avoir sa fiche**, avec un exemple calculé par la fonction du moteur (jamais recopié à la main) ; `tests/calculs.test.mjs` vérifie chaque fiche.
- Fiabilité (15 novembre 2026) : filet contre les plantages `incidents.js` (journal local, Menu › Journal des erreurs `journalui.js`) ; contrôle des liens `integrite.js` (sans écran, Menu › Vérifier le plan).
  - Une réparation n'est jamais silencieuse : elle est dite, avec une copie de sécurité (`addVersion`).
  - **Tout nouveau type de référence entre objets** doit avoir sa règle dans `integrite.js` et être nettoyé à la suppression (`cleanLinks` pour les symboles).
  - Calibre et section s'affichent par `txtCal` / `txtSec` (`noyau.js`) : jamais « undefined ».
- Panneau de droite (15 novembre 2026) : les longues explications (`p.note`, plus de 110 caractères) sont repliées automatiquement derrière ⓘ (`aide.js`) ; une alerte qui doit rester entière prend la classe `garder`. Les rangées de choix (`segCtl`) passent à la ligne ; un test vérifie qu'aucun panneau ne défile de côté (`tests/ergonomie.test.mjs`).
- Volets du panneau de droite (`volets.js`) : toute section titrée (`sec('Titre', …)`) est repliable ; seules la première et « Dimensions » sont ouvertes par défaut. Les tests démarrent avec « Tout ouvrir » (`tests/outils.mjs`, `fresh({ volets: true })` pour le comportement par défaut). Dans un test, viser `button:not(.volet-tete)` quand le texte cherché peut être dans un titre.
- Meubles d'angle en L (`meuble_angle`, `meuble_haut_angle`, `plan_angle`) : contour `_L` (`symboles.js`) et `formeL` (`vue3d.js`), dos côté −y et −x. Un nouveau meuble doit aussi être rangé dans `bibliotheque.js`.
- Électroménager intégré (format v18) : moteur `integration.js` (sans écran : `HOTES`, `integrer`, `synchroniserIntegres` appelé par `commit()` et pendant le glissement), écran `integrationui.js`. Un appareil intégré (`dans`, `ox`) suit son meuble ; sur le plan il est dessiné en pointillés (`drawItem(…, 'cache')`) ; en 3D le meuble dessine son corps par `X.corps` (sans les creux de ses appareils). Un nouveau meuble qui peut recevoir un appareil doit être ajouté à `HOTES` et utiliser `X.corps` dans `vue3d.js`.
- Raccordement en boîtes de dérivation (16 novembre 2026) : moteur `boites.js` (sans écran : `raccorderEnBoites`, `placerBoite`), utilisé par `proposerRaccordement` (`cablerui.js`) selon le réglage `S.raccMode` (`'boites'` par défaut, ou `'proche'`). Une boîte au plafond par pièce (≥ 2 points du circuit), gaines au plafond, descentes dans les cloisons ; jamais d'appareil à appareil ; circuit d'un seul point : direct depuis le tableau. `raccorderCircuit` (`itineraire.js`) accepte `opts.seulement` et `opts.depart`. `creerGaineElec` respecte `g.pose` / `g.kind`. Gaines et boîtes validées : `auto: true` ; suppression groupée `cheminementsASupprimer` (`cheminement.js`, 11 décembre 2026). Deux cheminements (format v22) : `d.ver` 'lisible' | 'chantier' sur les gaines électriques et les boîtes (absent = commun) ; « Raccorder » crée les deux (`raccchantier.js` pour « Chantier ») ; **tout calcul (longueurs, câbles, matériel, remplissage) se fait sur « Chantier »** (`versionCalcul`) ; pour travailler sur une version, passer par `planEnVersion(plan, ver)` (copie mémorisée, jamais enregistrée) ; affichage `S.vueGaines` / `vueGaines()` (`reseaux.js`) ; un nouvel affichage ou calcul des gaines doit filtrer par `dansVersion`. « Câbles à tirer » : `cablesATirer` (`equipement.js`) et `tirerCables` (`equipementui.js`).
- Descente dans le mur (16 novembre 2026) : une gaine au plafond (ou au sol) qui rejoint un appareil mural arrive au mur au-dessus de lui et descend dans sa couche de passage (vide technique, laine ; sinon saignée) : `descenteMur` (`compositions.js`), `itineraireEntre` (`itineraire.js`, à utiliser au lieu de `chercherItineraire` quand un bout est un symbole) ; 3D : `duct3` (`vue3d.js`) dessine la descente dans le mur.
- Note de calcul du chauffage (format v19) : moteur `notechauffage.js` (sans écran : `noteChauffage`, relance `install.frh` comptée dans `deperditionsPiece`), fenêtre `ouvrirNote` (`thermiqueui.js`), chapitre « thermique » du dossier PDF (`documents.js`, `o.noteChauffage`).
- Câbles RJ45 (16 novembre 2026) : gaine électrique sans circuit entre un coffret (`com`, `baie`, `box`) et une prise RJ45, reconnue par `estLienRJ45` (`cheminement.js`, aucun champ nouveau) ; exclue du réseau des gaines du courant fort. Moteur `vdi.js` (sans écran), panneaux par `rj45Section` (`routeui.js`), ligne de matériel dans `materiel.js`.
- Passages entre étages (`traversee`) : placés à chaque `commit()` par `placerPassages` (`compositions.js`) dans la première couche de passage du mur depuis sa face (avant le porteur), sinon en goulotte contre le mur ; sauf colonne, `libre` ou loin d'un mur.
- Toits et terrasses (format v20, `P.surfaces[]`) : moteur `toits.js` (sans écran), écran `toitsui.js` (outil `surface`, sélection par `EXT.hitBas`, angles par les poignées `spt`), 3D `surface3`. Murs inclinés (`w.incl`, cisaillement `shearGB` en 3D) et masqués en 3D (`w.masque`).
- Chauffe-eau (`e.ce`) : `ecs.js` / `ecsui.js` ; piscine (volumes) : `piscine.js` ; ossature bois : `ossature.js` (matériaux avec `ossature` dans `compositions.js`).
- KNX (`e.knx`, `P.knx`) : `knx.js` (sans écran) / `knxui.js` ; le bus est une gaine sans circuit entre deux appareils `knx_*` (`estLienKNX`, exclue du réseau du courant fort comme `estLienRJ45`).
- Pavé tactile (9 décembre 2026) : toute nouvelle vue qui écoute `wheel` passe par `typeMolette(e)` (`noyau.js`) : 'pince' = zoomer, 'pave' = déplacer, 'souris' = réglage `S.molette` ; `brancherPincementMac` pour Safari sur Mac.
- Ordinateur (23 novembre 2026) : `pc.js` (écran) — barres de défilement du plan (`EXT.rendu`, réglage `S.barres` 'auto' | 'oui' | 'non'), menu du clic droit (`EXT.menuContextuel`, clic droit + glisser = déplacer), molette `S.molette` ('zoom' par défaut ou 'defiler'), raccourcis + − 0 ? Ctrl S, panneau de droite redimensionnable (`S.largeurPanneau`, variable CSS `--insp-w`).
- Sélection (24 novembre 2026) : réglage `S.selection` (`'double'` par défaut) : avec l'outil Sélection, glisser déplace le plan, toucher 2 fois choisit un objet, un objet choisi se glisse. Les tests démarrent en `'simple'` (`fresh({ selection: true })` pour le comportement par défaut).
- Plan allégé (24 novembre 2026, `S.lisible`, écran seulement) : tout texte dessiné à l'écran par-dessus le plan passe par `placeLibre` / `occEcran` (`rendu2d.js`) pour ne pas en chevaucher un autre ; les exports dessinent tout.
- Apple Pencil : réglage `S.pencil`, activé au premier contact du stylet. Avec un outil de dessin, le doigt déplace le plan. La paume est ignorée pendant que le stylet est posé.

## Architecture cible

- Moteurs indépendants, sans outil de compilation : modules JavaScript natifs (`<script type="module">`), compatibles Safari iPadOS et GitHub Pages. **En place depuis la phase 1b.**
- Le moteur de calcul électrique et le moteur de règles sont du **JavaScript pur, sans accès au DOM**, testables avec Node (`node --test`).
- Le découpage est **progressif** : l'application doit fonctionner après chaque étape.

## Tester

- Serveur local : `python3 -m http.server 8765` à la racine du dépôt.
- Navigateur : Chromium est installé avec Playwright (`require('playwright')`). WebKit n'est pas disponible dans l'environnement cloud.
- Tests : `node --test tests/<fichier>.test.mjs` pour les tests ciblés (règle 8) ; suite complète `node --test tests/*.test.mjs` (Playwright + Chromium, serveur intégré au test). Outils communs et plan de test de grande taille : `tests/outils.mjs`.
- Tailles d'écran à vérifier : 1180×820 (iPad paysage), 820×1180 (iPad portrait), 390×844 (téléphone).
- Ne jamais laisser de fichiers de test (captures, etc.) dans le dépôt : utiliser le dossier temporaire de la session.
- Plan d'exemple : `tests/exemple.test.mjs` vérifie qu'il contient chaque fonction (à compléter à chaque phase).

## Fin de chaque étape

Mettre à jour `PROJECT_STATE.md`, `PROGRESS.md` et `CHANGELOG.md` (et `ROADMAP.md`, `TECHNICAL_DECISIONS.md` si besoin), faire un commit explicite, puis pousser sur la branche de développement.
