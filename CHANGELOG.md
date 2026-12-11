# CHANGELOG — historique des modifications

## 2026-12-11 (suite) — Schéma électrique automatique du plan : schéma développé et schéma de câblage (étape 3 de 3)
Demande de l'utilisateur : « une fois tout raccordé, que le logiciel me fasse automatiquement le schéma électrique » (pas l'unifilaire, déjà fait). Réponses : les deux schémas (développé et câblage) ; différentiel 30 mA en tête de chaque folio, terre vert/jaune ; folios modifiables, « Mettre à jour depuis le plan » les refait ; marche avec « Tester » ; appareil inconnu : symbole simple et « raccordement selon la notice », jamais de câblage inventé.
- **Onglet Schémas › « Schéma du plan »** (`schemaui.js`, `ouvrirSchemaAuto`) : « Schéma développé » et « Schéma de câblage », chacun « Créer » puis « Mettre à jour depuis le plan ». La mise à jour remplace seulement les folios créés ainsi (`f.auto`), à la même place ; les folios faits à la main ne sont jamais touchés ; une étape d'« Annuler ». Remarques de la dernière création affichées dans la fenêtre.
- **Schéma développé** (`schemaauto.js`, sans écran) : un folio (ou plus) par différentiel 30 mA ; chaque circuit en colonne : disjoncteur, commandes (interrupteur, double allumage, va-et-vient, **permutateur**, boutons-poussoirs et télérupteur ou minuterie, commande de volet), récepteurs, phase, neutre, terre ; contact heures creuses pour les circuits par contacteur jour/nuit. Repères à la suite de ceux des folios existants.
- **Schéma de câblage** (`schemacablage.js`, sans écran) : un folio par circuit (plusieurs si le circuit est long : « (1/2) », « (2/2) »), en suivant le **cheminement chantier** (celui des câbles commandés) : tableau (disjoncteur, télérupteur ou minuterie et son contact), boîtes de dérivation (connexions sur des bornes X), appareils (prises **repiquées** sur leurs bornes L, N, PE). Chaque conducteur est un fil de sa couleur (phase marron, neutre bleu, terre vert/jaune, retour orange, navette violet, commande rouge) : `w.fn`. Un conducteur qui passe d'un folio à l'autre est repris par une étiquette propre au circuit (« C2·R1 », reliée par son nom).
- **Nouveaux symboles** (`schemasymboles.js`) : `permut` (permutateur, simulé en mode Tester) et `prise_t` (prise 2P+T, bornes L, N, PE) ; rangés dans la bibliothèque, `PAR_TYPE` (`bibelec.js`), `comp` (`simulation.js`) et les liaisons possibles (`elecverif.js`). Bornes des symboles existants inchangées.
- **Format v22** (avec l'étape 2) : `f.auto` ('developpe' | 'cablage') et `w.fn` (fonction du conducteur) gardés par `nettoyerSchemas` ; type de folio « Schéma de câblage ».
- Contrôles : aucun court-circuit ni terre sur un actif dans les schémas créés ; en mode Tester, les interrupteurs allument les lampes.
- Plan d'exemple : schéma développé et schéma de câblage de trois circuits (va-et-vient, télérupteur, prises repiquées) ; « Mettre à jour depuis le plan » les refait pour tous les circuits.
- Tests : `tests/schemaauto.test.mjs` (2) ; `exemple` complété ; `fiabilite` accéléré (plan d'exemple généré une seule fois : plus de 10 minutes avant).

## 2026-12-11 (suite) — Deux cheminements : « Lisible » et « Chantier » (étape 2 de 3)
Demande de l'utilisateur : sur chantier, on ne tire pas les gaines toutes droites ; deux cheminements automatiques, un calque pour voir l'un ou l'autre, jamais les deux ; les câbles à commander choisis sur le deuxième. Réponses : au plus court, au maximum là où on ne voit pas (plafond, cloisons), très rarement par le sol ; prises repiquées (toujours en dérivation), en général des boîtes ; une gaine tracée à la main appartient à la version affichée ; câbles, mètres de gaine et remplissage calculés sur « Chantier ».
- **« Raccorder les circuits »** (`cablerui.js`) crée les deux cheminements ensemble : **Lisible** (celui d'avant : boîtes au plafond par pièce, gaines droites) et **Chantier** (`raccchantier.js`, sans écran : diagonales au plafond, descentes dans le mur au-dessus de l'appareil, détour des zones interdites, prises repiquées de l'une à l'autre — dans la cloison quand deux prises sont sur la même face sans ouverture entre elles —, une boîte par pièce pour les autres circuits, un seul départ du tableau par circuit). L'aperçu montre la version affichée, avec « Lisible / Chantier » pour passer de l'une à l'autre.
- **Format v22** : `d.ver` ('lisible' | 'chantier') sur les gaines électriques et les boîtes de dérivation ; absent = commun aux deux. Migration : valeurs invalides retirées, copie de sécurité « v21 ».
- **Affichage** : calques, section « Cheminement des gaines » (Lisible / Chantier), réglage `S.vueGaines` ('lisible' par défaut) ; aussi dans l'onglet Cheminements. Une gaine tracée à la main prend la version affichée (quand le plan a deux versions).
- **Calculs sur « Chantier »** (`versionCalcul`) : longueurs, câbles à commander, mètres d'ICTA, remplissage, matériel, complétude, câblage ; `planEnVersion(plan, ver)` donne une copie légère (mémorisée) d'une version.
- « Raccorder » en direct (`raccorderAuto`, `routeui.js`) complète aussi les deux versions quand le plan en a deux.
- Plan d'exemple : les deux versions ; tests : `tests/deuxchemins.test.mjs` (5) ; suite complète lancée (format des plans) : 290/293, les 3 écarts corrigés puis relancés (`regeneration`, `routage`, `schemaauto`).

## 2026-12-11 — Supprimer les cheminements (étape 1 de 3)
Demande de l'utilisateur : un bouton pour supprimer tous les cheminements d'un coup, et un par circuit. Réponses : on supprime les gaines posées automatiquement ; une gaine n'est supprimée que si plus aucun circuit n'y passe.
- **Marque `auto`** (`cablerui.js`, `validerRaccordement`) : les gaines et les boîtes de dérivation créées par « Raccorder » (après « Valider ») portent `auto: true`. Champ facultatif, sans migration : absent = tracée à la main ou avant cette version.
- **Moteur** (`cheminement.js`, sans écran) : `cheminementsASupprimer(plan, { cid, manuelles })` calcule sans modifier le plan ; `appliquerSuppression(plan, r)`. Une gaine qui porte encore un autre circuit est gardée (seul le circuit en est retiré) ; une boîte automatique sans plus aucune gaine est retirée ; câbles RJ45, bus KNX et VMC jamais touchés.
- **Écran** : onglet Cheminements, section « Supprimer les cheminements » (« Supprimer tous les cheminements ») et bouton « Supprimer » sur chaque ligne de circuit ; panneau d'un circuit : « Supprimer le cheminement ». Fenêtre de confirmation, case « Supprimer aussi les gaines tracées à la main ou avant cette version » (décochée), une étape d'« Annuler ».
- Plan d'exemple : gaines et boîtes posées par le moteur marquées `auto`.
- Tests : `tests/suppression.test.mjs` (3) ; `boites`, `cheminement`, `exemple`, `routage` : 24/24.

## 2026-12-09 (soir) — Mode Tester au doigt, étiquettes sur les bornes, « Brancher sur le secteur »
Question de l'utilisateur (capture d'un schéma avec alimentation G1, automaintien S2 / KM1) : « L et N ne sont pas raccordés », puis « l'automaintien ne marche pas ».
- **Mode Tester au doigt** (`schemaui.js`) : avec le réglage Apple Pencil (activé au premier contact du stylet), le doigt ne faisait que déplacer la feuille, même en mode Tester : il n'appuyait pas sur les boutons (S2…). En mode Tester, le doigt actionne maintenant boutons et interrupteurs ; sur le fond, il déplace toujours la feuille. Le moteur faisait bien l'automaintien (vérifié).
- **Bornes accolées** (`equipotentielles`, `schema.js`) : une étiquette de potentiel posée directement sur une borne, ou deux bornes l'une sur l'autre, sont reliées sans fil (avant : il fallait un fil). Ces liaisons sans fil ne prennent pas de numéro automatique (`sansFil`) et ne figurent pas dans la liste des fils : numéros des fils existants inchangés.
- **« Brancher sur le secteur (L et N) »** : panneau d'une alimentation ou d'un transformateur dont l'entrée n'est pas raccordée ; pose les étiquettes L et N sur les deux bornes d'entrée, tournées vers l'extérieur.
- Tests : `tests/automaintien.test.mjs` (4) ; schémas, contrôles, QElectroTech, demandes, contacts, fiches, normes, exemple, DXF, documents : 58/58. Branche `claude/automaintien-secteur-6293`.

## 2026-12-09 (suite) — Contacts associés en touchant la bobine, raccourcis des schémas, pavé tactile
Demandes de l'utilisateur : poser un contact simplement et l'associer à une bobine en touchant la bobine ; d'autres raccourcis « du même style » dans Schémas ; un pavé tactile plus simple sur Mac et Windows.
- **Contact** (`schemaui.js`) : il se pose sans question. Une seule bobine possible : associé tout de suite. Plusieurs : les bobines possibles sont encadrées en vert, le contact en orange, et le bandeau « Associer » propose de toucher la bonne (sur n'importe quel folio) ou de choisir son repère ; « Plus tard » ou Échap pour laisser le contact sans bobine. Avant, le contact prenait le repère de la dernière bobine posée, parfois la mauvaise.
- Panneau d'un contact : « Associer à une bobine » / « Changer de bobine » (touche A), « Inverser en NO / NF » (touche I) ; case Repère « Pas encore associé » tant qu'il ne l'est pas.
- Panneau d'une bobine : **« Ajouter un contact »** (Contact NO, Contact NF, Puissance 3 pôles pour KM, Temporisé NO/NF pour KT) : les contacts posés appartiennent directement à cette bobine.
- Clavier des schémas : D (dupliquer, aussi Ctrl D), M (miroir), A, I ; Ctrl + lettre ne déclenche plus l'outil de la lettre. Aide « Gestes et raccourcis » : section Schémas.
- **Pavé tactile** (`typeMolette`, `zoomPince`, `brancherPincementMac` dans `noyau.js`) : glisser à deux doigts déplace la vue (plan, schémas ; avant, dans Schémas, cela zoomait) et tourne autour de la maquette en 3D (Maj : la déplacer ; en visite : regarder) ; pincer zoome partout, y compris dans Safari sur Mac (gestes « gesture »). La molette d'une souris garde le réglage « Zoomer / Faire défiler ». Reconnaissance : `wheelDeltaY = −3 × deltaY` (Chrome, Edge, Safari), pas de 120 = molette, lignes = molette (Firefox), élan du pavé suivi 0,4 s.
- Aucun changement du format. Tests : `tests/contacts.test.mjs` (2), `tests/pavetactile.test.mjs` (2) ; suite complète lancée (moteurs partagés `noyau.js`, `interaction.js`).

## 2026-12-09 — Onglets simplifiés, mode chantier en réglage, « Créer un schéma », plantage de l'onglet Schémas corrigé
Demande de l'utilisateur (capture d'écran sur ordinateur) : un plantage en ouvrant l'onglet Schémas d'un nouveau plan, et rendre Calque plus simple.
- **Plantage corrigé** : dans l'onglet Schémas d'un plan sans folio, passer la souris (ou le doigt) sur la feuille grise appelait `toucher()` sans folio (« Cannot read properties of null (reading 'syms') », `schemaui.js`). `survol`, `toucher`, `accroche` et `objetParId` acceptent maintenant l'absence de folio.
- **Onglets du haut** : Plan, 3D, Tableau électrique, Schémas (Schémas reste dans chaque plan).
- **Mode chantier** : réglage marche/arrêt (Menu › Réglages › Mode chantier, `S.chantier`, gardé sur l'appareil). Allumé : l'onglet Chantier apparaît et s'ouvre ; éteint : il disparaît et l'on revient au plan. Ouvrir le chantier depuis l'assistant allume le mode.
- **Calculs** : ce sont des explications qui n'utilisent pas le plan ; l'onglet devient **Menu › Comprendre les calculs** (même page, bouton « ← Retour » vers la vue d'avant).
- **Créer un schéma** (Menu et Mes plans) : document « schéma seul », sans plan du bâtiment, avec un premier folio. Seul l'onglet Schémas est affiché, sans « Depuis le tableau ». Menu › **Ajouter un plan du bâtiment à ce schéma** le transforme en plan complet (schémas gardés).
- Format : champ facultatif `P.seulSchemas` (absent = plan ordinaire) ; aucune migration nécessaire, format v21 inchangé (un plan existant n'est pas modifié ; une ancienne version de Calque ouvre un schéma seul comme un plan vide avec ses schémas).
- Nouveau module `js/onglets.js` (onglets visibles, mode chantier, calculs, schéma seul) ; `sw.js` : cache `calque-v69`.
- Tests : `tests/onglets.test.mjs` (3 tests : plantage, onglets et réglage, schéma seul) ; `chantier` et `calculs` passent par le Menu ; suite complète lancée (changement de `setView`, partagé par toutes les vues).

## 2026-12-08 (soir, suite) — Guide pour un nouveau développeur
Demande de l'utilisateur : un document pour qu'un autre développeur (copie reçue en zip, son propre Claude Code) sache travailler sur Calque et lancer les tests.
- `GUIDE_DEVELOPPEUR.md` : outils à installer (Node, Playwright + Chromium), ouverture du projet (Git local conseillé), ce que Claude Code lit dans `CLAUDE.md` (règles de fond / consignes propres au propriétaire, consigne de départ), commandes des tests et quel test pour quelle modification, ouverture de l'application, règles techniques, comment rendre le travail.
- Lien depuis `README.md` ; `CLAUDE.md` : tenir le guide à jour.
- Vérifié sur une copie du dépôt sans historique (comme un zip) : `calcul` + `cablage` 20/20 sans navigateur, `architecture` 6/6. `npm install --no-save playwright` fonctionne ; le téléchargement de Chromium par `npx playwright install` n'a pas pu être essayé ici (réseau de l'environnement cloud).

## 2026-12-08 (soir) — Mise à jour de la documentation
Demande de l'utilisateur : mettre à jour toute la documentation du dépôt. Aucun changement du code ni du format (v21).
- `README.md` (la page d'accueil du dépôt sur GitHub, qui était vide) : présentation de Calque, installation sur l'iPad, les six onglets, règles (données, réglementation, sauvegarde), liste des documents, démarrage pour les développeurs, licences.
- `docs/ARCHITECTURE.md` : 10 modules ajoutés au tableau (`compositions`, `compositionsui`, `thermique`, `thermiqueui`, `integration`, `integrationui`, `simulation`, `formules`, `calculsui`, `pc`) ; champs du format v15 ; règles 6 et 7 remises dans l'ordre ; date.
- État des fusions corrigé : toutes les branches de développement sont dans `main` (vérifié branche par branche) ; `ROADMAP.md` (statuts « à fusionner » périmés, sections « Confort sur ordinateur », « Sélection au double toucher », « Bibliothèque électrique »), `PROJECT_STATE.md` (en-tête, phase 7, branches, tests), `docs/MODULE_ELECTRIQUE.md`, `docs/BIBLIOTHEQUE_ELECTRIQUE.md`, `NEXT_SESSION.md`.
- `CLAUDE.md` : branches de la bibliothèque électrique et de la documentation, rôle du README.

## 2026-12-08 (nuit, fin) — Références des normes
- `js/referentiels.js` (sans écran) : liste des **32 normes citées** par Calque avec leur statut : la NF C 15-100 est la seule appliquée (tableaux recopiés de l'extrait Legrand MM224003, édition du 23 août 2024) ; les autres sont « citées pour information, texte non consulté, édition non consultée ».
- **Règle, version et source de chaque contrôle des schémas** (12 règles, « Calque-contrôles-schémas 2026.12 (1) ») : chaque constat indique sa règle (Listes › Contrôles › « Règle et source ») ; ce sont des contrôles de cohérence propres à Calque, jamais présentés comme des règles de norme.
- Écran : onglet **Listes › Normes** dans les schémas ; la même liste sous le contrôle NF C 15-100 du tableau ; dans la fiche détaillée, statut de chaque norme citée.
- Dossier PDF des schémas : page « Contrôles du schéma » (constats, règles) avec les versions des jeux de règles (règles du tableau, contrôles des schémas, fiches).
- Tests : `tests/referentiels.test.mjs` (3 tests : chaque norme d'une fiche répertoriée, chaque constat rattaché à une règle, écran et PDF) ; `exemple`, `schemas` (PDF : 4 pages), `bibelec`, `elecverif`, `qet`, `regles`, `documents`, `architecture`, `ergonomie`.

## 2026-12-08 (nuit, suite) — Calque « Gaines de VMC »
- Demande de l'utilisateur : un calque à part pour les gaines de VMC sur le plan 2D. Nouveau calque « Gaines de VMC » (`calques.js`) : les conduits `sys: 'vmc'` y sont rangés (avant : « Équipements spécialisés ») ; ils s'affichent, se masquent, se verrouillent, s'estompent et se colorent séparément (Calques › Gaines de VMC).
- Vues prédéfinies : le calque est affiché là où les gaines de VMC l'étaient déjà (vues qui montrent les équipements spécialisés) ; vues enregistrées et réglages des plans existants : rien ne change (calque affiché par défaut). Aucun changement du format.
- Tests : `planselec` (13 calques, gaine de VMC dans son calque), `exemple` (gaines de VMC du plan d'exemple dans le calque), `gaines`, `selection`, `multi`, `dxf`.

## 2026-12-08 (nuit) — Contrôles des raccordements
- `js/elecverif.js` (sans écran) : contrôles du schéma dessiné, ajoutés à « Contrôles du schéma » (panneau du folio, Listes › Contrôles) :
  - **court-circuit direct** : deux potentiels différents sur un même fil (L1 et N, L1 et L2, 24V et 0V), terre (PE) reliée à un conducteur actif ;
  - **tension d'une bobine ou d'un récepteur** : valeur saisie (fiche du composant) comparée à ce qu'il peut recevoir d'après les étiquettes de potentiel, contacts supposés fermés ; nature alternatif / continu ; écart toléré 10 % ; « réseau 230/400 V supposé » écrit dans le message ;
  - récepteur dont une borne ne rejoint **aucune source**, ou qui ne reçoit qu'un seul potentiel ;
  - **moteur triphasé** auquel il manque une phase ; borne de terre d'un appareil oubliée ;
  - **bornes oubliées** : appareil raccordé en partie.
- Panneau d'un symbole : « Raccordement » (tension qu'il peut recevoir, constats qui le concernent).
- Plan d'exemple : folio « Exercice : 3 erreurs de raccordement (volontaires) ».
- Aucun changement du format (v21). Tests : `tests/elecverif.test.mjs` (6 tests) ; `schemas`, `qet`, `bibelec`, `exemple`, `architecture`, `ergonomie` : 34/34.

## 2026-12-08 (soir) — Fiches des composants (format v21)
- **Fiches** de 39 composants génériques (disjoncteur, différentiel, contacteur, relais thermique, bouton-poussoir, arrêt d'urgence, détecteur, moteur, transformateur, automate, bornes…) : `js/bibelec.js` (sans écran) et `js/bibelecfiches.js` (textes, chargés à la demande). Deux niveaux de lecture : **Simple** (à quoi ça sert, comment ça marche, comportement en mode « Tester ») et **Détaillée** (principe, raccordement, points de vigilance, caractéristiques à relever, références de normes citées pour information, texte non consulté).
- Chaque symbole de Calque et environ 600 symboles QElectroTech sont rattachés à leur fiche (rôle et nom) ; les symboles de haute tension et ceux qu'aucune règle ne reconnaît n'en ont pas (rien n'est deviné).
- Bibliothèque : bouton ⓘ sur chaque symbole qui a une fiche, avec « Poser ce symbole ».
- Panneau d'un symbole posé : « Fiche du composant » et **caractéristiques saisies** (calibre, courbe, tension de bobine…), marquées « saisie » ; Calque ne propose aucune valeur. Reprises dans la nomenclature (écran et PDF, colonne « Caractéristiques »).
- **Format v21** : `car` sur les symboles des schémas ; migration `MIGRATIONS[20]` (rien n'est deviné, valeurs invalides retirées), copie de sécurité automatique.
- Plan d'exemple : caractéristiques d'exemple (« saisie », origine « valeur d'exemple ») sur le disjoncteur et la bobine du folio « Relais auxiliaire ».
- Tests : `tests/bibelec.test.mjs` (4 tests), `exemple`, `documents` (format 21) ; suite complète (format des plans modifié).

## 2026-12-08 (suite) — Bibliothèque unique, mode « Tester » pour les symboles QElectroTech
Demande de l'utilisateur : une seule bibliothèque (symboles de Calque et de QElectroTech rassemblés), garder les favoris, ajouter le mode « Tester ».
- **Bibliothèque unique** (`js/schemabiblio.js`, sans écran) : 14 familles communes (protection, commande, relais et contacts, signalisation, moteurs et récepteurs, capteurs, mesure, sources, variateurs, automates et électronique, bâtiment, bornes et renvois, haute tension, symboles généraux) ; chaque symbole dans une seule famille, ceux de Calque en premier ; sous-familles en pastilles ; menu des familles avec « ★ Favoris » ; recherche commune. Plus d'onglets par source.
- **Mode « Tester »** : comportement de chaque symbole de la collection déduit de son rôle, de son nom et de sa catégorie (`comportementQet`, `d.sim`) : boutons-poussoirs (NO/NF), interrupteurs, commutateurs, arrêts d'urgence, capteurs à contact, fins de course (gardent leur position), disjoncteurs, fusibles, sectionneurs, différentiels (déclenchés au toucher, croix rouge), relais thermiques, bobines, télérupteurs (impulsion), voyants, lampes, sonneries, moteurs (mono et triphasés), électrovannes, résistances. Contact fermé : trait vert sur le symbole. Les autres restent « non simulés » (signalé). `simulation.js` passe par `comp(d)` au lieu des listes de types (comportement des symboles de Calque inchangé).
- Modèle « Relais auxiliaire » entièrement en symboles QElectroTech (disjoncteur, bouton, bobine, contact, lampe), dans le plan d'exemple.
- Noms de symboles sur plusieurs lignes nettoyés (convertisseur).
- Tests : `tests/qet.test.mjs` (8 tests) ; `schemas`, `exemple`, `architecture` : 23/23.

## 2026-12-08 — Bibliothèque électrique : audit et symboles QElectroTech
Branche `claude/calque-electrical-library-ngjkbr`, partie de `main`. Demande de l'utilisateur : bibliothèque électrique professionnelle ; réutiliser ce qui existe (QElectroTech).
- **Audit** (phase 1) : `docs/BIBLIOTHEQUE_ELECTRIQUE.md` (existant, manques, risques, licences, architecture, plan en phases).
- **1 272 symboles QElectroTech** dans la bibliothèque de l'onglet « Schémas » (relais, contacteurs, contacts, protections, commande et signalisation, capteurs, sources, transformateurs, variateurs, bornes, connecteurs, haute tension, installation domestique, symboles « EN 60617 »). Conversion `outils/qet2calque.mjs` : millimètres, bornes sur la grille de 5 mm, noms français, bobines et contacts reconnus (renvois croisés, numéros 13-14…), préfixes de repère. Articles de fabricants non repris.
- **Bibliothèque** : sources « Calque », « QElectroTech », « ★ Favoris » (réglage `S.favSch`), catégories et sous-catégories, recherche commune sans accents, affichage par 60 avec « Afficher plus », dessins chargés à la demande (catégorie par catégorie), gardés hors ligne (`sw.js`).
- **Mode « Tester »** : bobines et contacts QElectroTech simulés ; les autres symboles de la collection sont signalés « non simulés ».
- **Modèle** « Relais auxiliaire (symboles QElectroTech) », ajouté au plan d'exemple.
- **Licence** : `THIRD_PARTY_LICENSES.md` (CC BY 3.0, attribution, modifications) ; mention dans la bibliothèque et le panneau de chaque symbole.
- Format des plans inchangé (v20) : un symbole est identifié par `qet:<chemin>` dans `P.schemas` ; aucun nouveau champ.
- Tests : `tests/qet.test.mjs` (6 tests, dont l'empreinte des 48 symboles de Calque) ; `schemas`, `exemple`, `architecture` : 21/21.

## 2026-11-24 — Sélection au double toucher, plan allégé pour les gros plans
Branche `claude/epic-darwin-7h2k3r`, partie de `main`. Demandes de l'utilisateur : que l'outil Sélection serve surtout à naviguer, sur PC comme sur iPad, et qu'il faille toucher deux fois un objet pour le choisir ; qu'un gros plan comme celui d'exemple soit beaucoup plus lisible.
- **Toucher 2 fois pour choisir** (`TOOLS.select`, `interaction.js`, réglage `S.selection` = `'double'` par défaut) : avec l'outil Sélection, glisser déplace toujours le plan, même en partant d'un objet ; un seul toucher (ou clic) sur un objet l'entoure un instant sans le choisir ; deux touchers rapprochés (double-clic à la souris, délai 450 ms) le choisissent. Une fois choisi, l'objet se glisse comme avant, ses poignées marchent comme avant ; toucher le vide ou le fond d'une pièce le libère. Les cotes des murs s'ouvrent aussi au double toucher. Une astuce s'affiche les 3 premières fois (`S.astuceSel`). Curseur « main » sur un objet non choisi à la souris. Le clic droit (menu) et l'outil Groupe ne changent pas.
- Réglage Affichage › **Choisir un objet** : « Toucher 2 fois » (par défaut) ou « Toucher 1 fois » (comportement d'avant). Aide « Gestes et raccourcis » mise à jour.
- **Plan allégé** (`rendu2d.js`, réglage `S.lisible`, activé par défaut, écran seulement) : les textes posés à l'écran se réservent leur place (`OCC`, `placeLibre`, `occEcran`) ; un texte qui en chevaucherait un autre n'est pas dessiné et revient en zoomant. Priorité : noms des pièces (les plus grandes d'abord ; la surface disparaît avant le nom quand la pièce est petite à l'écran), étiquettes des câbles (`cablerui.js`), cotes des murs, étiquettes des gaines (`reseaux.js`, sans répéter le même texte à moins de 110 px). Vue éloignée : une seule cote par mur au lieu de deux collées (mur de moins de 22 px à l'écran) ; symboles électriques réduits jusqu'à 12 px au lieu de 20 px minimum (`elecSize`, `K.ecran`, la sélection suit la même taille). Réglage Affichage › Gros plans › « Plan allégé ». **Les exports (PDF, PNG, SVG, DXF) sont inchangés.**
- Réglages de l'appareil, pas du plan : format inchangé (v20). Plan d'exemple : rien à ajouter (le plan d'exemple sert aux essais, `tests/selection.test.mjs`).
- Tests : `tests/selection.test.mjs` (4 tests, sur le plan d’exemple) ; suite complète 251/251. Les anciens tests gardent « Toucher 1 fois » (`tests/outils.mjs`, `fresh({ selection: true })` pour le comportement par défaut). Service Worker `calque-v62`.

## 2026-11-23 — Confort sur ordinateur (souris, clavier, grand écran)
Branche `claude/awesome-dirac-wyg7fq`, partie de `main`. Demande de l'utilisateur : rendre l'appli facile et agréable sur PC, par exemple des barres de défilement pour bouger le plan.
- **Barres de défilement du plan** (`js/pc.js`) : en bas et à droite du plan ; glisser le curseur déplace la vue, cliquer dans la barre avance d'une page, molette au-dessus d'une barre = défilement dans son sens. L'étendue = le contenu du niveau avec une demi-vue de marge. Réglage Affichage › Souris (ordinateur) › Barres de défilement : **Automatique** (affichées seulement avec une souris ou un pavé tactile ; rien ne change sur l'iPad au doigt ou au Pencil), Toujours, Jamais. L'échelle et les boutons de zoom remontent au-dessus des barres.
- **Clic droit** : menu de l'objet sous la souris (Propriétés, Dupliquer, Pivoter de 90°, Supprimer) et de la vue (Recadrer, Zoomer ici, Annuler, Gestes et raccourcis), avec le raccourci de chaque action. **Clic droit maintenu + glisser** = déplacer le plan (comme le clic molette).
- **Molette** : réglage « Zoomer » (par défaut, comme avant) ou « Faire défiler » (Maj : de côté, Ctrl : zoomer). Le pavé tactile garde glisser à deux doigts / pincer.
- **Raccourcis** : `+` / `−` zoomer / dézoomer, `0` recadrer, `?` aide, **Ctrl S** enregistre tout de suite (au lieu de la fenêtre « Enregistrer la page » du navigateur). L'aide « Gestes et raccourcis » a une section « À la souris (ordinateur) ».
- **Panneau de droite redimensionnable** (écrans ≥ 1100 px) : glisser son bord gauche (280 à 720 px, au plus la moitié de l'écran), largeur gardée dans les réglages ; double-clic : largeur d'origine.
- Points d'extension : `EXT.rendu[]` (appelé après chaque dessin du plan) et `EXT.menuContextuel` (clic droit sans glisser). Réglages `S.barres`, `S.molette`, `S.largeurPanneau` (réglages de l'appareil, pas le plan : format inchangé, v20).
- Plan d'exemple : rien à ajouter (réglages d'affichage, pas de donnée du plan) ; le plan d'exemple sert aux essais (`tests/pc.test.mjs`).
- Tests : `tests/pc.test.mjs` (6 tests) ; 247/247.

## 2026-11-17 — Murs inclinés, toits et panneaux solaires, terrasses, piscine, chauffe-eau, KNX, ossature bois
Branche `claude/jolly-heisenberg-lrjp4n`, partie de `main`. Demandes de l'utilisateur : incliner les murs (maison en A) et pouvoir les masquer ; un toit pour y poser des panneaux solaires ; un sol sans murs (terrasse) ; piscine, panneaux solaires, borne de recharge, batterie ; tout le KNX ; choisir le type de chauffe-eau avec une aide pour le volume ; de quoi faire une maison en bois à l'américaine.
- **Murs inclinés** : panneau d'un mur › Inclinaison (−75° à +75°, positive vers le côté 1), choix rapides, bouton **« Maison en A : rejoindre le mur parallèle »** (les deux murs se rejoignent au faîte). Plan : haut du mur en pointillés violets. 3D : mur et baies inclinés (cisaillement). **« Masquer en 3D »** pour un mur (enregistré dans le plan ; il reste sur le plan et dans les calculs).
- **Toits** (`js/toits.js` sans écran, `js/toitsui.js`) : panneau du niveau (toucher le vide du plan) › Toits et terrasses › **« Toit sur tout le niveau »**, « Dessiner un toit », « Dessiner une terrasse » (outil « Toit / sol » : toucher les angles ; la barre d'outils, déjà pleine sur iPad, n'a pas de bouton de plus) (enveloppe des murs + débord de 40 cm). Formes plat, un pan, deux pans, quatre pans ; pente, direction du faîtage, base, épaisseur, couverture ; surfaces en rampant pan par pan avec leur orientation (nord du plan réglable) ; pignons maçonnés jusqu'au toit en 3D ; masquer en 3D ; angles déplaçables (aimantés aux angles des murs).
- **Panneaux solaires** sur un pan : format de module (formats courants, à remplacer par la fiche), portrait/paysage, marge, jeu ; nombre de modules, rangées × colonnes, surface ; puissance crête seulement si la puissance d'un module est **saisie** (aucune production estimée). Dessinés sur le plan et sur le pan en 3D. Les symboles posés sur un toit (antenne, parabole, sortie de toit, capteurs) sont affichés à la hauteur du toit en 3D.
- **Terrasses et sols sans murs** : contour libre, dessus par rapport au sol du niveau, épaisseur, revêtement (bois, composite, dalles sur plots, béton, carrelage, gravier, pelouse), sens des lames ; dessinés sous les murs ; en 3D, une piscine posée dessus la perce.
- **Piscine** : meubles « Piscine (bassin) » et « Spa » (3D : margelle, eau) ; panneau › volumes 0, 1 et 2 (dessinés en bleu), appareils qui s'y trouvent (vérification nécessaire, jamais « conforme » ; source NF C 15-100 partie 7-702, non recopiée d'un extrait Legrand) ; boutons pour poser le coffret de filtration, la pompe à chaleur, le transformateur 12 V hors des volumes. Nouvelle catégorie de symboles « Piscine & extérieur » (projecteur 12 V, pompe à chaleur, électrolyseur, volet, transformateur TBTS) et type de circuit « Piscine ».
- **Chauffe-eau** (`js/ecs.js`, `js/ecsui.js`) : cinq types — électrique à accumulation, thermodynamique, solaire individuel (CESI), instantané électrique, relié à une chaudière — choisis dans le panneau du chauffe-eau. Nombre de personnes, habitudes, **volume conseillé** (ordre de grandeur « estimé »), volume choisi, capteurs solaires (≈ 1 m² par personne), puissance d'un instantané d'après le débit et l'élévation de température, temps de chauffe, circuit à prévoir (intensité, calibre, section, mono/tri, estimés).
- **KNX** (`js/knx.js`, `js/knxui.js`) : catégorie « KNX (bus domotique) » de 15 appareils génériques (alimentation, coupleur, interface IP, actionneurs commutation / variation / volets / chauffage, entrées binaires, DALI, compteur, bouton-poussoir, détecteur, thermostat, écran, station météo), sans référence de fabricant. Le bus est une gaine verte sans circuit entre deux appareils KNX (« Relier au bus ») ; lignes, **adresses physiques** automatiques ou saisies, contrôles de topologie (64 participants, 1 000 m, 350 m, 700 m, courant de l'alimentation ; règles générales KNX à vérifier, jamais « conforme »), sorties d'actionneurs à prévoir, **adresses de groupe** à trois niveaux proposées d'après le plan (éclairage, volets, chauffage, météo ; aucune supprimée ni renommée), **exports CSV** (adresses de groupe, participants). Type de circuit « Domotique KNX ».
- **Ossature bois à l'américaine** (`js/ossature.js`) : matériaux 2×4 et 2×6 isolés (38 × 89 / 38 × 140 mm), ossature vide, OSB, pare-pluie, tasseaux, bardage à clins, contreplaqué, solives ; compositions types (murs 2×4 et 2×6, cloison 2×4, plancher sur solives). Panneau du mur › Ossature bois : entraxe 16 ou 24 pouces, montants, poteaux d'appui, potelets, linteaux, lisses ; conseils de perçage et de boîtiers. Montants dessinés dans le mur au zoom. λ équivalents estimés pour la thermique.
- **Batterie et borne** : existaient déjà (Électricité › Tableau & énergie) ; la batterie est ajoutée au plan d'exemple à côté de l'onduleur.
- Onglet Calculs : 8 fiches (pan de toit, panneaux solaires, maison en A, montants, volume d'un chauffe-eau, instantané, temps de chauffe, courant d'une ligne KNX) et 3 familles.
- **Format v20** : `surfaces[]`, mur `incl` / `masque` / `oss`, `install.nord`, symbole `ce` et `knx`, plan `knx` ; migration v19 → v20 avec copie de sécurité ; Menu › Vérifier le plan contrôle les toits et terrasses.
- Plan d'exemple : toit à deux pans de la maison avec 14 panneaux sur le pan sud, terrasse en bois, plage et piscine avec ses équipements, abri de jardin en A à ossature 2×6, batterie, chauffe-eau (volume choisi, instantané aux vestiaires), installation KNX de la mezzanine (bus, adresses de groupe).
- Corrigé au passage : dupliquer un passage entre étages copiait le lien vers son jumeau (la copie est maintenant libre).
- Service Worker `calque-v60`. Tests : **241/241** (nouveau `tests/exterieur.test.mjs`, 6 tests ; `exemple` complété ; tests de migration passés en v20).

## 2026-11-16 (soir) — Descente des gaines dans les murs, note de calcul du chauffage
Branche `claude/dazzling-babbage-7wt87f`. Demandes de l'utilisateur : redescendre les câbles du plafond dans une cloison ou un mur, par le vide technique ou la laine de verre (et non en l'air jusqu'à l'appareil) ; une vraie note de calcul du chauffage.
- **Descente dans le mur** : une gaine posée au plafond (ou au sol) qui rejoint un appareil mural va jusqu'au mur au-dessus de lui, entre dans la première couche de passage depuis la face (vide technique, laine de verre, ossature), y descend, puis rejoint l'appareil. Sans couche de passage de ce côté : en saignée sous la face du mur ; composition inconnue : dans le mur près de la face. Utilisé par les boîtes de dérivation, le raccordement de proche en proche, « Proposer un itinéraire », l'outil « Câbler » et les câbles RJ45 ; le départ du tableau monte de la même façon. 3D : la descente est dessinée dans le mur. Longueurs inchangées dans leur principe (horizontale + verticale).
- **Note de calcul du chauffage** (`js/notechauffage.js`) : panneau du niveau › Thermique › « Note de calcul du chauffage » : hypothèses (température extérieure, ponts thermiques, relance), méthode, tableau pièce par pièce (parois, ponts thermiques, air, relance, Φ pièce, W/m², chauffage posé, comparaison), totaux par niveau et du bâtiment, pièces à revoir, données manquantes et valeurs estimées ; **export PDF** de la note et nouveau chapitre du Dossier PDF (détail paroi par paroi). Jamais présentée comme une étude réglementaire (RE2020, DPE).
- **Puissance de relance** f_RH (W/m², saisie, facultative) : Φ relance = S × f_RH, comptée partout (panneau de la pièce, puissance conseillée d'un radiateur, note). Format **v19** (`install.frh`) avec migration et copie de sécurité.
- Onglet Calculs : fiche « Note de calcul du chauffage : puissance d'une pièce ». Plan d'exemple : relance d'exemple 10 W/m² (saisie), descentes des prises du séjour et de la chambre dans la laine de verre des murs.
- Service Worker `calque-v59`. Tests : **234/234** (`tests/notechauffage.test.mjs`, 2 tests ; `boites` +1 ; tests de migration passés en v19).

## 2026-11-16 (suite) — Câbles RJ45
- Panneau d'une prise RJ45 (RJ45, double, TV) › « Câble RJ45 » › **« Relier au coffret de communication »** ; panneau du coffret de communication (ou de la baie, de la box) › **« Relier les prises RJ45 (n) »**. Un câble par prise (en étoile), gaine ICTA au plafond puis descente dans le mur, une étape d'« Annuler ».
- Câbles dessinés en couleur « courants faibles » avec la mention « RJ45 » ; ils ne servent jamais aux circuits de courant fort (`estLienRJ45`, aucun changement de format). Matériel : ligne « Câble réseau RJ45 (catégorie à préciser) », longueur du plan + réserve.
- Plan d'exemple : les deux prises RJ45 de la maison reliées au coffret. Service Worker `calque-v58`. Tests : `tests/rj45.test.mjs` (2 tests).

## 2026-11-16 — Câbles à tirer depuis « Équipement minimal », raccordement en boîtes de dérivation
Branche `claude/dazzling-babbage-7wt87f`, partie de `main`. Demande de l'utilisateur : proposer de tirer un câble pour tous les équipements électriques déjà posés (sèche-serviettes, hotte…) ; gaines et câbles tirés automatiquement dans les endroits techniques (plafonds, cloisons), avec des boîtes de dérivation le plus possible ; question sur les vraies études thermiques.
- **Équipement minimal** : la hotte (prise de hotte à 1,80 m, au-dessus de la plaque), le sèche-serviettes (sortie de câble), le chauffe-eau (chauffe-eau électrique sur l'appareil), le réfrigérateur, le micro-ondes et la chaudière posés en meubles reçoivent leur raccordement, comme le four ou le radiateur.
- **Câbles à tirer** (panneau d'une pièce et du niveau) : liste des appareils déjà posés qui attendent leur câble (« sans circuit » ou « pas encore relié au tableau ») et bouton **« Tirer les câbles »** : rattache ces appareils à un circuit (les circuits existants ne changent pas ; sans tableau, un message le dit), puis propose les gaines de leurs circuits sur le plan, à valider.
- **Raccordement en boîtes de dérivation** (`js/boites.js`, sans écran) : une boîte au plafond de chaque pièce où le circuit a au moins deux appareils ; une boîte déjà posée et libre est reprise ; les boîtes sont reliées au tableau de boîte en boîte par des gaines au plafond (passages entre étages compris) ; chaque appareil descend de sa boîte dans le mur ou la cloison ; un appareil seul rejoint la boîte la plus proche, jamais un autre appareil ; un circuit d'un seul appareil part directement du tableau. Position d'une boîte : la somme des longueurs de gaine la plus courte, à 30 cm des murs, hors zones interdites, à l'écart des autres symboles.
- Tableau électrique › Cheminements › Raccordement automatique : choix **« Boîtes de dérivation (plafond et cloisons) »** (par défaut) ou **« De proche en proche »** (ancien fonctionnement), mémorisé sur l'appareil. Le même choix sert à « Proposer le raccordement » (circuit, symbole) et à « Tirer les câbles ».
- Les gaines proposées gardent leur pose (au plafond) à la création (`creerGaineElec`) ; les boîtes proposées sont dessinées en carrés orange ; « Valider » crée boîtes et gaines en une étape d'« Annuler ».
- Onglet Calculs : fiche « Position d'une boîte de dérivation ». Moteur de câblage : une boîte est un nœud de l'arbre des conducteurs (commentaire mis à jour).
- Plan d'exemple : prises de la chambre et du séjour raccordées en boîtes ; la hotte et le sèche-serviettes attendent leur raccordement ; la cuisine montre des câbles à tirer.
- Format des plans inchangé (v18). Service Worker : cache `calque-v57` (nouveau fichier `js/boites.js`). Tests : **229/229** (nouveau `tests/boites.test.mjs`, 4 tests ; `exemple` complété).

## 2026-11-15 (soir) — Électroménager intégré dans les meubles, puissance conseillée des radiateurs
Branche `claude/sharp-thompson-n0tvun`, partie de `main`. Demande de l'utilisateur : intégrer un four sous une plaque, un lave-vaisselle sous un plan de travail (« une cuisine fonctionnelle, une maison fonctionnelle »), choisir la puissance d'un radiateur avec une puissance conseillée selon la pièce, et proposer une sortie de câble pour les radiateurs.
- **Électroménager intégré** (`js/integration.js` sans écran, `js/integrationui.js`) : un four, un lave-vaisselle, un lave-linge, un sèche-linge, un réfrigérateur, un congélateur ou un micro-ondes se loge sous un plan de travail, un îlot, un meuble bas, une plaque ou un évier ; un four, un micro-ondes, un réfrigérateur dans une colonne ; un micro-ondes ou une hotte dans un meuble haut ; une plaque ou un évier dans un plan de travail ou un îlot (et un four sous cette plaque).
  - Panneau d'un meuble › « Électroménager intégré » : ajouter un appareil d'un toucher, liste des appareils logés (Choisir, Sortir), intégrer un appareil posé dessus.
  - Panneau d'un appareil › « Intégration » : « Intégrer dans « Plan de travail » » (meubles voisins), position le long du meuble, sortir du meuble.
  - L'appareil suit son meuble (glisser, tourner, miroir, dupliquer le meuble emporte ses appareils) ; glissé seul, il coulisse le long du meuble et en sort si on le tire plus loin. Meuble supprimé : l'appareil reste à sa place, libre.
  - Toucher le meuble le choisit ; un second toucher au même endroit choisit l'appareil caché dessous.
  - Plan : l'appareil caché est dessiné en pointillés avec son abréviation (F, LV, MO…) par-dessus le meuble (PDF, SVG, DXF compris). 3D : le meuble laisse la place de ses appareils (porte du four visible sous la plaque, niche du micro-ondes dans la colonne).
  - Hauteurs de pose proposées (four en colonne à 90 cm, micro-ondes à 142 cm…) : valeurs d'usage de Calque, modifiables dans « Hauteur (vue 3D) ».
- **Raccordement des appareils** : « Équipement minimal » d'une pièce propose aussi la **sortie de câble radiateur** derrière chaque radiateur du mobilier (sous la fenêtre si besoin), la prise spécialisée du four, du lave-vaisselle, du lave-linge, du sèche-linge et du congélateur, et la sortie 32 A de la plaque. Panneau d'un appareil › « Raccordement électrique » : « Poser : … » en un toucher. Une fois reliés à un circuit, « Proposer le raccordement » trace leurs gaines comme pour les autres symboles.
- **Puissance d'un radiateur** : panneau d'un radiateur électrique, d'une sortie de câble radiateur, d'un sèche-serviettes, d'un plancher chauffant ou d'un radiateur soufflant › « Puissance du chauffage » : choix rapides (500 à 2 000 W) et **puissance conseillée** = déperditions de la pièce − autres appareils de chauffage de la pièce, arrondie aux 250 W supérieurs (`puissanceConseillee`, `thermique.js`), bouton « Prendre … W », « Puissance suffisante » ou « Il manque … ». La sortie de câble posée par Calque prend la puissance conseillée. Nouvelle fiche dans l'onglet Calculs. Méthode simplifiée, jamais présentée comme une étude réglementaire.
- **Format v18** : `items[].dans` (meuble qui reçoit l'appareil) et `items[].ox` (décalage le long du meuble) ; migration v17 → v18 avec copie de sécurité ; règle « integre-meuble » dans Menu › Vérifier le plan.
- Plan d'exemple : four sous la plaque, micro-ondes dans la colonne, lave-vaisselle sous un plan de travail, radiateur du séjour avec sa sortie de câble de la puissance conseillée ; la cuisine montre dans « Équipement minimal » la prise du four à poser.
- **Suite (même jour, avant fusion)** :
  - **« Local chauffé »** au-dessus du plafond et sous le plancher d'un niveau (panneau du niveau › Thermique) : pas de perte de chaleur de ce côté (b = 0), sauf coefficient b saisi.
  - **Passages entre étages à l'endroit prévu pour les câbles** (`logementPassage`, `placerPassages`, `compositions.js`) : un passage posé contre un mur monte dans la première couche de passage depuis la face du mur, avant le mur porteur (vide technique ou isolant entre la plaque de plâtre et le mur porteur ; laine d'une cloison). Sans couche de passage de ce côté (mur de garage brut), il monte dans une goulotte contre le mur ; à l'étage, son jumeau rejoint la couche de passage du mur du dessus. Recalculé à chaque modification. Loin d'un mur (plus de 25 cm de sa face), en colonne de passage ou réglé « Libre », il reste où il est posé. Panneau du passage : « Position : Dans le mur (automatique) / Libre » et explication des deux côtés. 3D : goulotte contre le mur et coude jusqu'à la couche du mur du dessus.
  - Format v18 complété (`elec[].libre` sur un passage), nettoyé par la même migration. Plan d'exemple : passage du local technique (mur de parpaing brut → goulotte, puis laine de verre du doublage à l'étage), rez-de-chaussée sous un local chauffé.
- Service Worker : cache `calque-v56`. Tests : **224/224** (nouveau : `tests/integration.test.mjs`, 5 tests ; tests de migration passés en v18 ; `exemple` complété).

## 2026-11-15 (fin) — Panneau de droite en volets
Même branche `claude/lucid-sagan-6h707m`. Demande de l'utilisateur : choisir ce qu'on veut voir dans le panneau de droite plutôt que tout faire défiler.
- **Volets** (`js/volets.js`) : chaque section titrée du panneau (Dimensions, Composition, Thermique, Circuit, Pose…) se ferme et s'ouvre d'un toucher sur son titre (flèche). Par défaut, seules la première section et « Dimensions » sont ouvertes ; les boutons sans titre (« Supprimer »…) restent visibles.
- Les choix sont retenus sur l'appareil pour chaque sorte d'objet (murs, pièces, appareils, gaines, niveau…) : ouvrir « Composition » sur un mur l'ouvre sur tous les murs.
- « Tout ouvrir » (toutes les sections, partout, retenu) et « Tout fermer » en haut du panneau.
- **Fusion de `main`** (composition par tronçon, copier-coller d'une composition, PR n°15) : les deux travaux sont gardés ; « Mes compositions » relues avec `nettoyerCouches` comme la composition copiée ; l'avertissement « s'élargira quand même des deux côtés » reste entièrement visible (classe `garder`, jamais replié derrière ⓘ). Service Worker : cache `calque-v55`. Tests : **217/217**.
- Tests : les anciens tests démarrent avec « Tout ouvrir » (`tests/outils.mjs`) ; le comportement par défaut est testé dans `tests/ergonomie.test.mjs`. Service Worker : cache `calque-v54`. Tests : **215/215**.

## 2026-11-15 (suite) — Demandes de l'utilisateur : panneau de droite, explications, plancher et plafond sur mesure, cuisine en L
Même branche `claude/lucid-sagan-6h707m`.
- **Bug corrigé (capture de l'utilisateur)** : dans le panneau de droite, les rangées de choix (« Terre-plein / Vide sanitaire / Local non chauffé / Extérieur », « Combles perdus / Local non chauffé / Toiture », « Vers extérieur », « Le départ bouge », « Vide technique »…) ne passaient pas à la ligne : le panneau défilait de côté et se coupait à gauche. Les choix passent maintenant à la ligne ; le panneau ne peut plus défiler de côté. Test : chaque panneau du plan d'exemple, en iPad paysage, portrait et téléphone.
- **Panneau de droite plus lisible sur l'iPad 11 pouces** : plus large (330 px environ au lieu de 283 en paysage, 330 au lieu de 290 en portrait), titres, libellés et textes plus grands, boutons, puces et champs plus hauts (plus faciles au doigt).
- **Explications repliées** (`js/aide.js`) : un long texte d'explication du panneau ne montre que sa première phrase, suivie d'un bouton ⓘ ; toucher ⓘ ouvre une petite fenêtre « Explication » avec le texte complet (à gauche du panneau, en bas de l'écran sur un téléphone). Rien n'est retiré.
- **Plancher et plafond sur mesure** : « Composer moi-même » (sans passer par une composition type), nom de la composition (aussi pour les murs et cloisons), « Remplacer par une autre composition ».
- **Mes compositions** : « Enregistrer dans mes compositions » (mur, cloison, plancher, plafond) ; elles sont proposées en tête de liste, sur tous les niveaux et tous les plans de l'appareil ; « ✕ » pour en oublier une. Gardées dans les réglages de l'appareil (`S.mesCompos`).
- **Cuisine en L** : meubles bas d'angle en L 90 × 90 et 100 × 100, meuble bas d'angle droit 100 × 60 (angle aveugle), meuble haut d'angle en L 60 × 60, plan de travail d'angle en L (Bibliothèque › Cuisine) ; dessinés en L sur le plan, en 3D et dans les exports ; « Miroir » pour l'autre angle. Plan d'exemple : angle de la cuisine en L (la colonne passe au bout du mur du bas).
- Défaut trouvé pendant les essais : avec une zone de dessin de largeur non entière (719,6 px), le dernier pixel de droite gardait des restes des images précédentes ; le fond le couvre maintenant (exports inchangés).
- Aucun changement du format des plans (v17). Service Worker : cache `calque-v53`. Tests : **214/214** (nouveau : `tests/ergonomie.test.mjs`, 6 tests ; `bibliotheque` et `exemple` complétés).

## 2026-11-15 — Fiabilisation de Calque
Branche `claude/lucid-sagan-6h707m`, partie de `main` après la fusion n°14. Demande de l'utilisateur : « Fiabilise Calque », plan validé en 5 étapes.
- **Bouton « Confirmer la suppression » lisible** (signalé par l'utilisateur) : il était écrit en rouge sur fond orange (contraste 1,3) ; il est maintenant rouge plein avec texte blanc (texte foncé en thème sombre), contraste ≥ 4,5 vérifié par un test.
- **Filet contre les plantages** (`js/incidents.js`, chargé en premier) : toute erreur non prévue est notée dans un journal local (50 incidents au plus, jamais envoyé) et signalée par un bandeau qui reprend l'état réel de l'enregistrement ; les modifications en attente sont enregistrées.
- **Menu › Journal des erreurs** (`js/journalui.js`) : liste, « Copier le journal » (à coller dans un message), « Essayer le filet », « Effacer le journal ».
- **Plan qui ne s'ouvre pas au démarrage** : il était remplacé en silence par le plan d'exemple ; c'est maintenant dit, le plan enregistré n'est pas touché, accès à Mes plans et au journal.
- **Plans abîmés** : un élément vide dans une liste, un objet sans identifiant, une pièce sans nom ou une zone interdite sans contour empêchaient l'ouverture ou le dessin ; ils sont corrigés à l'ouverture, chaque réparation est dite et une copie de sécurité du plan d'origine est gardée dans l'historique.
- **Menu › Vérifier le plan** (`js/integrite.js`, sans écran) : contrôle des liens entre les objets (murs et angles, ouvertures, symboles et circuits, différentiels, liaisons, gaines, passages entre étages, réserves et cases « posé » du chantier, vues, photométries, composants, identifiants en double, positions et épaisseurs invalides). Réparation proposée seulement quand elle est sûre, après copie de sécurité, annulable ; le reste est « vérification nécessaire ».
- **Suppressions sans trace** : supprimer un symbole, un niveau, un circuit ou une colonne de passage ne laisse plus de référence vers l'objet disparu ; le suivi de chantier d'un niveau supprimé est gardé et rattaché au niveau affiché.
- **Démarrage lent** (base IndexedDB qui tarde, défaut connu de Safari) : « Ouverture… » au lieu d'un faux « Enregistré », et écran inactif tant que le plan enregistré n'est pas ouvert (un dessin fait pendant l'attente était remplacé).
- **Calibre ou section manquants** : « calibre à choisir », « section à choisir » (« ? A » dans les schémas) au lieu de « undefined A » ; le contrôle NF C 15-100 les signale en « vérification nécessaire » (ils étaient ignorés).
- Tests de résistance : ~260 variantes abîmées du plan d'exemple, 120 modifications au hasard puis tout annuler / tout rétablir, IndexedDB absente / refusée / muette, formats v2 à v16 sans champ perdu, 29 fiches de calcul à leurs bornes, plan aux valeurs extrêmes parcouru panneau par panneau avec exports PDF et DXF.
- Aucun changement du format des plans (toujours v17). Service Worker : cache `calque-v52`. Tests : **208/208** (nouveau : `tests/fiabilite.test.mjs`, 12 tests ; `migrations` et `exemple` complétés).
## 2026-11-14 (soir) — Composition par tronçon et copier-coller d'une composition
Branche `claude/wall-composition-per-room-877z62`, partie de `main` après la fusion n°14. Demande de l'utilisateur : la plaque hydrofuge de la salle de bain se retrouvait aussi côté cuisine, parce que la cloison du couloir (coupée par la cloison salle de bain / cuisine) était traitée comme un seul mur.
- **« Modifier la composition de : Ce tronçon / Tout le mur (n) »** (panneau du mur › Composition), affiché quand le mur a plusieurs tronçons alignés de même composition. Par défaut, **seul le tronçon touché** est modifié (avant : tous les tronçons alignés). « Tout le mur » ne vaut que pour le mur sélectionné : sur un autre mur, on revient à « Ce tronçon ».
- Quand un tronçon voisin aligné n'est pas modifié, les angles communs ne bougent plus (le voisin restait tordu) : si l'épaisseur change, le tronçon s'élargit des deux côtés, avec un message (aussi pour un mur sans composition dont le voisin aligné a une autre épaisseur) ; le panneau « Quand l'épaisseur change » le signale à l'avance.
- **« Copier la composition »** puis, sur un autre mur ou une autre cloison, **« Coller la composition : … »** (couches gardées du côté de la pièce, comme « Appliquer aux autres » ; « Inverser les côtés » au besoin). La composition copiée est gardée dans les réglages de l'appareil et revérifiée avant d'être collée.
- Moteur : `tronconsDuMur` et option `{ seul }` de `changerEpaisseur` (`js/compositions.js`). Aucun changement du format des plans.
- Plan d'exemple : cloisons de la salle de bain en plaque hydrofuge du côté de la salle de bain seulement, tronçon par tronçon.
- Audit avant fusion : portée « Tout le mur » limitée au mur choisi, avertissement du sens d'élargissement, copie revérifiée, captures 1180 × 820, 820 × 1180 et 390 × 844.
- Service Worker : cache `calque-v49`. Tests : **197/197** (2 nouveaux tests dans `tests/compositions.test.mjs`, plan d'exemple vérifié).

## 2026-11-14 (fin) — Onglet « Calculs » : tous les calculs de Calque expliqués
Même branche `claude/loving-thompson-b92t8x`. Demande de l'utilisateur : comprendre à quoi correspond chaque calcul et sa formule.
- **Nouvel onglet « Calculs »** (à droite de « Schémas ») : 21 fiches réparties en 7 familles (électricité d'un circuit, installation et tableau, gaines et câbles, éclairage, bâtiment et matériaux, thermique, chiffrage). Chaque fiche dit à quoi sert le calcul, donne la formule, le sens de chaque lettre avec son unité, d'où viennent les données (valeurs estimées, extrait Legrand, saisies) et où le trouver dans l'application.
- **« Essayer avec vos valeurs »** : chaque fiche se recalcule en direct, étape par étape, avec les nombres tapés ; « Revenir à l'exemple ». Les exemples sont calculés par les moteurs de Calque eux-mêmes (`calcul.js`, `cheminement.js`, `eclairage.js`, `thermique.js`, `quantitatif.js`…) : l'explication ne peut pas contredire le calcul réel. Recherche et filtre par famille.
- Nouveaux modules : `js/formules.js` (catalogue, sans écran) et `js/calculsui.js` (écran). Aucun changement du format des plans (l'onglet ne lit ni ne modifie le plan).
- Barre du haut : onglets resserrés pour garder le nom du plan lisible avec six onglets (iPad paysage et portrait).
- Service Worker : cache `calque-v48`. Tests : **195/195** (nouveau : `tests/calculs.test.mjs`, 2 tests).

## 2026-11-14 (suite) — Déperditions thermiques, gaine dans la laine du faux plafond, ajout d'un niveau, sens d'élargissement d'un mur
Même branche `claude/loving-thompson-b92t8x`.
- **Déperditions thermiques** (nouveaux modules `js/thermique.js`, sans écran, et `js/thermiqueui.js`) :
  - Mur : coefficient U et résistance R couche par couche (Rsi, λ et R de chaque couche, Rse), déperdition de chaque côté chauffé (mur net et ouvertures), en W/K et en W.
  - Pièce : température intérieure, pièce chauffée ou non, renouvellement d'air ; déperditions par les parois (murs, fenêtres, portes, plancher, plafond), les ponts thermiques et l'air ; W, W/m², W/m³ ; comparaison avec le chauffage posé dans la pièce (« Il manque … W »).
  - Niveau : température extérieure de base, ponts thermiques, ce qu'il y a sous le plancher et au-dessus du plafond (terre-plein, vide sanitaire, combles…), bilan des pièces chauffées. Fenêtre ou porte : coefficient Uw / Ud.
  - Chaque couche : λ (ou R d'un vide) estimé par Calque, remplaçable par la valeur du fabricant.
  - Méthode simplifiée (inspirée de la NF EN 12831), présentée comme une aide au dimensionnement, pas comme une étude réglementaire. Valeurs « saisies » ou « estimées » affichées ; une donnée manquante (température extérieure, composition, λ) rend le résultat « partiel » et est nommée.
- **Gaine dans la laine de verre du faux plafond** : composition type « Faux plafond avec laine de verre » ; dans le panneau d'une gaine posée au plafond ou au sol, choix de la couche où elle passe (plénum, laine de verre…).
- **« Ajouter un niveau »** : grande fenêtre au milieu de l'écran (au lieu d'un petit menu collé au bas de l'écran, presque invisible depuis le panneau du niveau), avec un nouveau choix « Étage avec tous les murs » (murs et cloisons).
- **Sens d'élargissement d'un mur** : « Des deux côtés », « Vers [pièce] », « Vers extérieur ». La face opposée ne bouge pas ; les angles du mur se déplacent, les murs adjacents s'allongent ou raccourcissent pour suivre, leurs portes et fenêtres restent en place, les appareils posés sur la face qui bouge la suivent. Vaut aussi pour un changement de composition ; les tronçons alignés du même mur sont traités ensemble.
- **Format des plans v17** (`l`, `r` des couches ; `install.text`, `install.dupt` ; `ti`, `nc`, `ach` des pièces ; `dessous`, `dessus`, `bsol`, `bplaf` des niveaux ; `uw` des ouvertures ; `couche` des gaines) avec migration et copie de sécurité.
- Plan d'exemple : température extérieure −7 °C (exemple), faux plafond du rez-de-chaussée avec laine de verre et gaine dedans, fenêtres de la maison Uw 1,3, salle de bain à 22 °C, buanderie non chauffée, radiateur de 1 000 W dans la chambre.
- Service Worker : cache `calque-v47`. Tests : **193/193** (nouveau : `tests/thermique.test.mjs`, 3 tests).

## 2026-11-14 — Demande de l'utilisateur : composition des murs, cloisons, planchers et plafonds
Branche `claude/loving-thompson-b92t8x`, partie de `main` après la fusion n°13.
- **Composition d'un mur ou d'une cloison couche par couche** (panneau du mur › « Composition ») : compositions types (cloison 72/48, 98/48, 95/70, brique plâtrière, carreau de plâtre ; parpaing de 15 ou 20 avec doublage sur ossature ou collé, brique, béton cellulaire, béton banché, ossature bois…) puis chaque couche modifiable : matériau (plaque de plâtre, laine de verre, laine de roche, fibre de bois, PSE, PU, vide technique, parpaing, brique, béton…), épaisseur (saisie ou épaisseurs courantes), ordre, ajout, suppression, « Inverser les côtés ». L'épaisseur du mur devient la somme des couches. « Appliquer aux autres murs du niveau » (doublage toujours du côté de la pièce) et « Utiliser pour les prochains murs / cloisons » (bandeau de l'outil Mur).
- **Plancher et plafond de chaque niveau** (panneau du niveau › « Plancher, plafond et matériaux ») : dalle sur terre-plein, poutrelles et hourdis, plancher bois ; faux plafond avec plénum, plafond sous combles. L'épaisseur du plancher suit les couches.
- **Gaines dans la laine de verre** : panneau d'une gaine posée « Cloison », « Sol » ou « Plafond » › « Logement dans les couches » : place suffisante, épaisseur insuffisante, gaine noyée (chape, dalle) ou saignée à prévoir ; bouton « Placer dans la couche de passage » qui déplace la gaine dans la laine ou le vide technique du mur (coudes compris). Contrôle géométrique de Calque, sans valeur réglementaire.
- **Dessin des couches sur le plan** (couleur par matériau, trait ondulé dans les isolants), repris par les exports PDF, SVG et DXF ; interrupteur « Composition des murs (couches) » dans le menu Affichage. Fiche 3D d'un mur : sa composition.
- **Surfaces des matériaux** (estimées) par niveau : murs (longueur × hauteur, ouvertures déduites), plancher et plafond.
- Épaisseurs proposées : dimensions nominales courantes du commerce, présentées comme telles (à vérifier) ; aucune référence de fabricant.
- **Format des plans v16** (`couches`, `cn` des murs ; `sol`, `plafond` des niveaux) avec migration et copie de sécurité ; aucune épaisseur existante n'est modifiée.
- Plan d'exemple : murs de la maison (brique de 10 + laine de verre 7,5), cloisons (plaque + laine de verre 45, une en brique plâtrière), murs de l'atelier (parpaing de 15 + doublage sur ossature), plancher et faux plafond du rez-de-chaussée, plafond des combles ; la gaine du local technique est logée dans la laine de verre.
- Nouveaux modules : `js/compositions.js` (sans écran), `js/compositionsui.js`. Service Worker : cache `calque-v46`. Tests : **190/190** (nouveau : `tests/compositions.test.mjs`, 3 tests).

## 2026-11-13 — Demandes de l'utilisateur : escaliers, terrasses, colonne du tableau, câbles et fils, test des schémas
Branche `claude/elegant-ritchie-zjivgm`, partie de `main` après la fusion n°12.
- **Trémie à la forme réelle de l'escalier** : un escalier en L (quart tournant) ou en U (demi-tournant) ne découpe plus que ses volées et son palier à l'étage du dessus ; le reste du rectangle garde son sol (vue 3D). Nouveau réglage de l'escalier « Trémie à l'étage du dessus : forme de l'escalier / aucune ».
- **Sol d'une pièce supprimé** : réglage « Sol : plein / supprimé (trémie, vide) » dans le panneau de la pièce, pour une trémie dessinée à la main, une mezzanine ou une double hauteur (pas de dalle en 3D, pas de plafond dessous en visite ; contour en pointillés sur le plan).
- **Terrasse et balcon d'un seul niveau** : « Type de pièce : intérieure / terrasse / balcon ». Hors surface habitable (totaux du niveau, du tableau, des exports), non contrôlée comme une pièce d'habitation, sans plafond en 3D, sol couleur dalle et lattes sur le plan. L'étage du dessous n'est pas touché. Bouton « Murs du pourtour en garde-corps (100 cm) » : seuls les murs qui ne bordent aucune autre pièce sont abaissés.
- **Colonne de passage du tableau** : quand un tableau est posé sur un plan à plusieurs étages, un passage de la taille du tableau (largeur estimée d'après les modules par rangée, 20 cm de profondeur, modifiables) est créé sur chaque niveau, à l'aplomb du tableau. Tous les niveaux de la colonne forment un seul passage relié directement au tableau : les longueurs comptent la montée réelle, le raccordement automatique part de la colonne sur chaque étage (et non d'un passage ailleurs, par exemple dans le garage). La colonne suit le tableau quand il est déplacé ; panneau du tableau : créer, compléter, retirer ; panneau du passage : taille. Dessin : rectangle en pointillés sur le plan, gaine technique en 3D.
- **Câbles et fils au choix, gaine par gaine** : dans le gestionnaire de circuits, chaque gaine du circuit propose « Automatique », « Fils H07V-U » (seulement les conducteurs utiles, sans 3G ni 5G imposé), « Câble R2V à la taille juste », « Câble R2V de 3, 4, 5, 7 ou 12 conducteurs » (conducteurs de réserve indiqués) ou « Câble souple ». Le libellé sur le plan devient « 3 fils H07V-U 1,5 mm² » ou « R2V 5G1,5 ». Un câble choisi trop petit est signalé (erreur) ; des fils sur un chemin de câbles aussi. Quantités (fils par couleur, câbles par désignation) mises à jour.
- **Mode « Tester » des schémas** (nouveau module sans écran `js/simulation.js`) : bouton « Tester » de l'onglet Schémas. On touche un interrupteur, un va-et-vient, une protection (ouverte / fermée) ou un relais thermique (déclenché / réarmé), on garde le doigt sur un bouton-poussoir pour l'appuyer. Fils sous tension en couleur (phase rouge, neutre bleu, continu, court-circuit violet), contacts dessinés dans leur position réelle, lampes et voyants allumés, bobines enclenchées et moteurs en marche entourés ; auto-maintien, verrouillages, télérupteur (mémoire), minuterie (« Fin de temporisation »), alimentations et transformateurs. Constats : court-circuit, battement, contact sans bobine, aucune source. Le schéma n'est pas modifié ; aide à la compréhension, ni calcul électrique ni vérification de la norme.
- **Format des plans v15** (`tremie`, `ext`, `sol`, colonne `col`/`tab`/`w`/`d`, `conds` des gaines) avec migration et copie de sécurité.
- Plan d'exemple : escalier de la maison en L, balcon et « vide sur entrée » à l'étage, colonne de passage du tableau sur les deux niveaux (circuits de l'étage raccordés par elle), fils dans une gaine et câble de 5 conducteurs dans une autre ; mode Tester utilisable sur les folios existants.
- Service Worker : cache `calque-v45` (`js/simulation.js` ajouté). Tests : **187/187** (nouveau : `tests/demandes.test.mjs`, 12 tests).

## 2026-11-13 — Onglet « Schémas » : éditeur de schémas électriques
Demande de l'utilisateur : une seconde application dans Calque, pour dessiner des schémas électriques simples à industriels, indépendants du plan du bâtiment. Choix de l'utilisateur : onglet du projet ; schémas développés, distribution, borniers et armoires, schémas de principe ; folios et renvois, repères automatiques, nomenclature automatique, exports PDF, DXF, SVG ; indépendant avec import du tableau.
- **Onglet « Schémas »** à côté de Plan, 3D, Tableau et Chantier : folios A3 paysage avec cadre, colonnes numérotées et cartouche (projet, client, affaire, date, indice, folio n / N).
- **Bibliothèque de 45 symboles** inspirés de la CEI 60617 (dessin simplifié de Calque) : disjoncteurs 1 à 4 pôles, disjoncteur moteur, interrupteurs différentiels, sectionneurs, fusibles, relais thermique, parafoudre ; bobines de contacteur, relais, temporisation, télérupteur, minuterie ; contacts NO, NF, temporisés, thermique, pôles de puissance ; boutons, arrêt d'urgence, interrupteur, va-et-vient, fin de course, détecteur, voyant, sonnerie ; moteurs, lampe, chauffage, prise, transformateur, alimentation, variateur, compteur, terre ; automate (entrées, sorties) ; bornes de bornier, étiquettes de potentiel, renvois de folio. Recherche, catégories, récents.
- **Dessin** au Pencil, au doigt ou à la souris : poser (grille de 5 mm, rotation, miroir), un symbole posé sur un fil s'y insère ; fils d'équerre accrochés aux bornes et aux autres fils (jonctions dessinées) ; déplacer (les fils raccordés suivent), décaler un tronçon, raccrocher un bout ; sélection par rectangle ; textes ; dupliquer ; Annuler / Rétablir et enregistrement comme le reste du projet. En mode Apple Pencil, le doigt déplace la feuille ; deux doigts zooment.
- **Calculé automatiquement** : repères (Q1, KM1, S2, X1…), un contact prend le repère de la dernière bobine ; numéros des bornes des contacts (13-14, 21-22…) ; équipotentielles et numéros de fils (folio × 100 + rang, ou nom de potentiel L1, N, 24V… reliant tous les folios) ; renvois croisés bobine ↔ contacts en « folio.colonne » ; renvois de folio.
- **Listes** : nomenclature (repère, appareil, désignation, composition, référence saisie, folios, quantités), borniers, liste des fils de borne à borne, contrôles du schéma (bobines en double, contacts sans appareil, bornes en double, renvois sans correspondant, symboles non raccordés).
- **Modèles** : démarrage direct d'un moteur (puissance, commande, auto-maintien, bornier), inverseur de sens de marche (verrouillage électrique), télérupteur, va-et-vient ; repères renumérotés s'ils sont déjà pris dans le projet.
- **Depuis le tableau du plan** : folios de distribution modifiables (différentiels, un disjoncteur 1P+N par circuit avec repère, calibre, section et désignation).
- **Exports** : dossier PDF (folios, nomenclature, borniers, liste des fils), folio en SVG et en DXF en vraie grandeur (millimètres, un calque par nature d'élément).
- **Format des plans v14** (`schemas`) avec migration et copie de sécurité. Sur iPad, l'onglet « Tableau électrique » s'affiche « Tableau » pour faire de la place.
- Plan d'exemple : les quatre modèles et la distribution de son tableau.
- Service Worker : cache `calque-v44`. Tests : **175/175** (nouveau : `tests/schemas.test.mjs`, 4 tests).

## 2026-11-13 — Demandes de l'utilisateur sur les gaines (après la fusion n°11)
- **Gaine encastrée dans la cloison** : nouvelle pose « Cloison » (fiche de la gaine, 3D, outil Câbler, raccordement automatique), à la hauteur indiquée. Les verticales jusqu'aux appareils sont comptées ; un angle de mur n'est pas compté comme un percement ; un tronçon tracé hors de l'épaisseur des murs est signalé (point d'attention) ; l'itinéraire ne passe pas par une porte.
- **Masquer les gaines** : interrupteur « Gaines et chemins de câbles » dans le menu Affichage. L'outil Conduit les fait réapparaître.
- **Sortie de câble radiateur** (famille Chauffage) : rattachée au circuit de chauffage, puissance du radiateur à saisir, fil pilote compté par le moteur de câblage.
- **Boîte de dérivation murale** (famille Tableau et énergie) : au mur, hauteur réglable (220 cm proposés) ; comme la boîte de plafond, c'est un point de passage des circuits (sans circuit propre), comptée dans le matériel.
- **Longueur d'une gaine** : champ « Longueur horizontale du tracé » dans la fiche ; le bout libre avance ou recule dans le prolongement du tracé (coudes retirés si on raccourcit au-delà) ; si les deux bouts sont libres, on choisit celui qui bouge ; une gaine raccordée aux deux bouts l'explique.
- **Format des plans v13** (pose « cloison », nouveaux symboles) avec migration et copie de sécurité.
- Plan d'exemple : boîte de dérivation murale et gaine dans le mur du local technique jusqu'à une sortie de câble radiateur.
- Service Worker : cache `calque-v43`. Tests : **171/171** (nouveau : `tests/gaines.test.mjs`, 2 tests).

## 2026-11-13 — Module « Plans électriques » : câblage, calques, circuits, tableau, exports
Évolution majeure demandée par l'utilisateur, intégrée à Calque sans rien reconstruire (audit et architecture : `docs/MODULE_ELECTRIQUE.md`). Branche `claude/calque-electrical-plans-module-tbt1ea`.
- **Moteur de câblage** (`js/cablage.js`, sans écran) : pour chaque circuit, l'arbre des gaines du tableau à chaque point, et **les conducteurs de chaque tronçon** : phase, neutre, terre, retours de lampe, navettes des va-et-vient (et permutateurs), fil de commande des télérupteurs, fil pilote du chauffage, montée et descente des volets, triphasé. Désignation « 3G1,5 », « 5G2,5 », « 2 × 1,5 » ; longueurs par fonction de conducteur. Valeurs **estimées** (schéma de câblage usuel).
- **Calques** : Architecture, Mobilier, Éclairage, Prises, Équipements spécialisés, Courants faibles, Tableau et distribution, Gaines, Chemins de câbles, Circuits et câblage, Annotations, Cotations. Masquer, **verrouiller** (les objets ne se sélectionnent plus, ni au doigt, ni au Pencil, ni avec l'outil Groupe), couleur, opacité, nom. Pastille « Calques et vues » en haut à droite du plan.
- **Plans électriques** (vues) : Synthèse, Architecture, Implantation, Câblage, Éclairage, Prises, Spécialisés, Courants faibles, et **vues enregistrées** dans le plan. Une seule base de données : aucune copie du plan.
- **Plan de câblage** : traits obliques (nombre de conducteurs) sur chaque tronçon de gaine et désignation par circuit (« C14 · 3G1,5 »), sans chevauchement des textes.
- **Gestionnaire de circuits** (bouton « Circuits ») : liste par différentiel, afficher un, plusieurs ou tous les circuits, sélection mise en évidence (appareils, arbre du circuit, points non raccordés), toutes les propriétés : désignation, **couleur**, fonction, calibre, **courbe**, section, **type de conducteur**, différentiel, commande ; valeurs calculées (puissance, intensité, longueurs, conducteurs) ; équipements raccordés (retrouvés sur le plan) ; constats de câblage. Les mêmes champs dans l'onglet Tableau.
- **Outil « Câbler »** (touche K) : relier deux équipements, piquer une dérivation sur une gaine, enchaîner plusieurs points ; le tracé (itinéraire ou direct) est **proposé**, rien n'est créé avant « Créer la gaine » ; le point sans circuit rejoint le circuit de départ s'il l'accepte.
- **Raccordement automatique** : les gaines proposées s'affichent sur le plan, « Valider » ou « Refuser » (avant : créées tout de suite). Le routage évite de croiser les gaines existantes.
- **Contrôles de câblage** dans le moteur de règles (groupe « Câblage et cohérence », 10 règles `cb_…`) et **gravité** affichée partout : erreur, avertissement, suggestion. Jamais de conformité globale.
- **Tableau** : **nomenclature du tableau** (onglet Coffret et dossier PDF) : arrivée, différentiels, disjoncteurs par calibre / courbe / pôles avec repères, options, coffret, peignes, bornier ; contrôles d'incohérence (triphasé sur installation monophasée, courbe D, câble souple).
- **Matériel et quantitatif** : conducteurs comptés par le moteur de câblage (navettes, retours, fil pilote compris), câbles R2V en mètres de câble ; bouton **« Voir »** sur chaque ligne du quantitatif (appareils mis en évidence sur le plan, circuits protégés).
- **Exports** : choix du plan (vue) dans la fenêtre d'export pour PNG, PDF, DXF et le nouvel **export SVG** vectoriel (1 unité = 1 cm, éléments rangés par calque) ; **chapitre « Plans électriques »** du dossier PDF (implantation, câblage, éclairage, prises, spécialisés, courants faibles, par niveau) avec **légende automatique** (symboles, circuits et désignations, traits de conducteurs).
- **Symboles redimensionnables** (75 à 200 %) ; bouton « Câbler depuis ici » dans l'inspecteur.
- **Format des plans v12** (`calques`, `vues`, `col`, `courbe`, `cond`, `sc`) avec migration et copie de sécurité.
- Plan d'exemple complété (calques personnalisés, vue enregistrée, couleurs, courbes, conducteurs, télérupteur, va-et-vient de la mezzanine, fil pilote, symboles agrandis).
- Service Worker : cache `calque-v42`. Tests : **169/169** (nouveaux : `tests/cablage.test.mjs` (5), `tests/planselec.test.mjs` (7), `tests/exemple.test.mjs` porté à 2).

## 2026-11-13 — Import DXF essayé sur de vrais plans d'architecte
Essais sur deux vrais plans publics (maison américaine AutoCAD 2004 en pouces ; bâtiment Ceco.NET en mètres ; fichiers gardés hors du dépôt). Défauts trouvés et corrigés :
- **Unité fausse dans le fichier** : le plan américain annonce des millimètres alors qu'il est dessiné en pouces (Calque proposait un bâtiment de 87 cm). L'unité du fichier n'est plus retenue quand elle donne une taille invraisemblable (moins de 2 m ou plus de 3 km) : Calque le dit (« cette indication est sans doute fausse ») et propose l'unité d'après la taille du dessin, ou les **pouces / pieds** quand le dessin porte des cotes en pieds et pouces (13'8 x 14') ; ces deux unités sont alors proposées dans la fenêtre. Toujours « à vérifier ».
- **Résultat de « Créer aussi les murs » différent selon l'endroit où l'écran était centré** : la reconnaissance se fait maintenant dans le repère du fichier, puis le résultat est déplacé ; les axes se regroupent sans dépendre de la position du dessin. Même résultat en paysage et en portrait.
- **Porte près d'un angle** : un mur qui s'arrête à une largeur de porte d'un mur en travers, avec un arc de débattement dessiné à cet endroit, est prolongé jusqu'à ce mur et l'interruption devient une porte (avant : le mur restait ouvert et la pièce n'était pas fermée). Sans arc, rien n'est deviné.
- **Petits vides fermés** (creux entre deux parois, poteaux creux, gaines : moins de 1 m², nom automatique « Pièce 3 ») : ce ne sont pas des pièces. Ni l'équipement minimal ni les contrôles de pièce n'y demandent plus de prise ni d'éclairage. Leur donner un nom suffit pour qu'ils soient de nouveau contrôlés.
- Fenêtre d'import : l'aperçu du dessin ne recouvre plus le choix de l'unité ; les calques d'une référence externe s'affichent par leur nom court (« A-WALL » au lieu de « xref-Bishop-Overland-08$0$A-WALL »).
- Service Worker : cache `calque-v40`. Tests : 156/156 (`tests/dxfmurs.test.mjs` porté à 4 ; `dxfimport`, `equipement` complétés).

## 2026-11-12 — Suite de la mission (après la fusion n°9) : saisie des prix, import IFC sur de vraies maquettes
- **Quantitatif plus réactif sur les très gros plans** : saisir un prix, un temps de pose, le taux horaire ou la TVA ne recalcule plus que les totaux (avant : pièces, gaines, contrôles et dessin du plan étaient refaits à chaque saisie). Mesure sur 100 logements (600 appareils) : environ 35 ms par saisie → environ 1 ms. Annuler/rétablir et l'enregistrement fonctionnent comme avant (une étape par saisie).
- **Import IFC essayé sur six vraies maquettes publiques** (Revit 2011, 2015 et 2021 ; ArchiCAD 11 et 18 ; IFC 2x3 et IFC 4 ; fichiers gardés hors du dépôt). Quatre défauts trouvés et corrigés :
  - **murs décrits « en facettes »** (Revit en IFC 4, ArchiCAD récent) : ils n'étaient pas lus. Ils sont repris par leur rectangle au sol quand ils le remplissent (mur droit) ; un mur courbe ou en L reste « non repris » (compté, jamais deviné). Maison Revit IFC 4 : 5 murs sur 5 (avant : 2) ; institut ArchiCAD : 119 sur 119 (avant : 117) ; Duplex Revit : 57 sur 57 (avant : 56) ;
  - **portes et fenêtres sans réservation** dans la maquette : placées dans le mur qui les contient d'après leur propre volume (annoncées « à vérifier » dans le résumé de l'import) ;
  - **morceaux d'un même mur empilés** (soubassement + élévation) : regroupés en un seul mur au lieu d'être dessinés l'un sur l'autre ; **murs posés en hauteur** (retombées sous plafond, « décalage de la base » de Revit) : plus dessinés au sol du niveau (comptés dans « non repris »), ou rangés dans le niveau où ils reposent ;
  - **nom des pièces** : quand plusieurs locaux de la maquette tombent dans une même pièce du plan (séjour, cuisine et entrée ouverts), elle prend le nom du plus grand (avant : le premier venu, par exemple « Bathroom ») ; le point repère d'un local en L est maintenant toujours à l'intérieur.
  - Résultat dans l'application : institut ArchiCAD (5 niveaux) : 82 pièces nommées sur 82 ; maison ArchiCAD « FZK-Haus » : conforme au plan connu ; maison Revit de 53 Mo lue en 1 s.
  - Limite connue : une maquette « de construction » très détaillée (murs en plusieurs peaux séparées, menuiseries modélisées comme des murs) donne un plan chargé, à nettoyer à la main.
- Service Worker : cache `calque-v39`. Tests : 155/155 (`tests/quantitatif.test.mjs` porté à 6, `tests/ifc.test.mjs` à 7).

## 2026-11-12 — Retours des essais iPad (après la fusion n°8)
- **Outil Groupe, bouton « Actions… »** : en paysage, le panneau de droite affiche déjà toutes les actions du groupe ; le bouton n'y faisait donc rien de visible. Il disparaît en paysage (le bandeau indique « autres actions dans le panneau de droite ») ; en portrait et sur téléphone, il s'appelle « Actions du groupe », ouvre le panneau, puis devient « Fermer les actions ».
- **Puissance souscrite** : les paliers s'affichent sur plusieurs lignes ; en triphasé, 6 à 36 kVA sont tous visibles sans faire défiler (avant : il fallait faire glisser la liste pour atteindre 36 kVA).
- Tests : 153/153 (`tests/multi.test.mjs` porté à 4).

## 2026-11-12 — Suite de la mission (après la fusion n°7)
- **Rappel de la sauvegarde complète** : Calque note la date de la dernière « Sauvegarder tous mes plans » réussie (fichier enregistré ou envoyé). Si des plans ont changé depuis plus de 7 jours, ou n'ont jamais été sauvegardés, un bandeau discret propose « Sauvegarder maintenant » ou « Plus tard » (reporté de 3 jours), quelques secondes après l'ouverture, seulement dans la vue Plan (il ne recouvre ni la 3D ni le tableau) ; il disparaît seul après 45 secondes. Le menu indique la date (« jamais faite », « faite hier », « il y a 9 jours »). Sur iPad, c'est la seule protection contre un effacement des données de Safari ou la perte de l'appareil. Modules `js/sauvegarde.js` (sans écran) et `js/rappelui.js`.
- **« Relier les appareils sans circuit »** (Tableau électrique, bouton affiché quand il y en a) : chaque appareil sans circuit rejoint un circuit existant compatible du même niveau (même pièce d'abord, puis le plus proche), sans dépasser le maximum du circuit (8 points d'éclairage ; 12 socles en 2,5 mm², 8 en 1,5 mm², 6 en cuisine ; 3 500 / 4 500 W de chauffage) ; les commandes suivent l'éclairage qu'elles commandent ; un circuit n'est créé que si aucun ne convient, rattaché à un différentiel de type admis (extrait Legrand, p. 13) qui protège moins de 8 circuits. **Les circuits existants ne changent jamais** (noms, puissances et longueurs saisies, phases, différentiels, gaines). Une seule étape d'« Annuler ». Le bouton est aussi dans la section « Équipement minimal » de la pièce, juste après « Poser l'équipement manquant ». Module `js/affectation.js` (sans écran).
- **Sauvegarde complète avec beaucoup de photos (iPad)** : le fichier est maintenant assemblé photo par photo au lieu d'être construit d'un seul tenant en mémoire. Mesure avec 150 photos (fichier de 219 Mo) : mémoire maximale pendant la sauvegarde 10 Mo au lieu de 239 Mo, ce qui écarte le risque de fermeture de l'onglet par Safari. Le contenu du fichier est identique (relu par toutes les versions). La fenêtre indique la taille en Mo.
- **Import IFC essayé sur une vraie maquette** (fournie par l'utilisateur : maison exportée d'Allplan 2016, IFC 2x3, unité mm) : 34 murs lus sur 34, 30 ouvertures (17 portes, 9 fenêtres, 4 réservations), 13 locaux nommés ; plan créé avec 3 niveaux et les pièces détectées avec leur nom (SÉJOUR 24 m², CHAMBRE 1 13,4 m², GARAGE 40,8 m²…), en 0,1 s de lecture. Deux ajustements : un niveau sans mur ni local (« Semelle », fondations) n'est plus repris (il est signalé) ; une hauteur de murs inférieure à 1,80 m (murets des combles) n'est plus prise comme hauteur sous plafond (2,50 m par défaut, indiqué ; les murs gardent leur hauteur réelle).
- **Accrochage aux traits d'un plan DXF importé** : en redessinant par-dessus un fond DXF, les outils **Mur** et **Pièce** s'accrochent aux **axes** des murs du dessin (un plan d'architecte dessine les faces : s'accrocher à un coin de face décalerait le mur d'une demi-épaisseur) ; les autres outils (cote, mesure, conduit…) s'accrochent aussi aux extrémités des traits. Repère carré sur un point, croix sur un axe. L'accrochage suit le fond si on le déplace, le tourne ou change son échelle. Les traits sont gardés sur l'appareil, à part du plan (sur un autre appareil : réimporter le DXF ; l'inspecteur l'indique). Essai : en visant à quelques centimètres près les coins extérieurs d'une maison de 8 × 6 m (murs de 20 cm), les murs tombent exactement sur les axes et la pièce mesure 7,60 × 5,60 m. Module `js/fondtraits.js`.
- **Correction (fond DXF)** : l'échelle du fond était calculée avant l'arrondi de la taille de l'image ; le fond était décalé d'environ 1 mm sur 8 m. Il est maintenant exact.
- **Import d'une sauvegarde complète par morceaux** : « Importer un fichier » lit une sauvegarde complète par tranches de 4 Mo et enregistre les photos au fil de la lecture, au lieu de lire tout le fichier d'un coup. Mesure sur 225 Mo : mémoire maximale 111 Mo au lieu de 377 Mo. Un fichier incomplet ou abîmé est refusé sans rien importer de ses plans. Les anciennes sauvegardes se lisent de la même façon. Module `js/lecture.js` (sans écran).
- Mesures (gros projets) : dossier PDF complet d'un plan de 100 logements (65 circuits) : 115 pages en 0,7 s, 0,4 Mo ; enregistrement d'une photo de 12 Mpx : 0,2 s.
- **Vérifications de la phase 8 (migrations, hors ligne)** : nouveau test de bout en bout : un plan v1 complet, enregistré comme le faisait la première version, s'ouvre en v11 **sans aucune donnée perdue ni modifiée** ; sa copie de sécurité est identique à l'original ; contrôles, bilan, quantitatif, export PDF et DXF et dossier PDF fonctionnent sur le plan migré ; l'aller-retour « Envoyer le fichier du plan » puis « Importer un fichier » redonne tout le plan. Un plan de chaque version de v2 à v10 s'ouvre aussi, avec sa copie de sécurité, sans lien cassé, données de calcul, chantier et variantes gardés. Le test hors ligne couvre maintenant les modules chargés à la demande (assistant, import IFC) et les outils récents.
- **Outil « Mesurer »** (barre d'outils, touche U) : toucher des points (accrochés aux angles, aux murs et à la grille) ; longueur de chaque tronçon sur le plan, total, et surface quand le contour est fermé (toucher le premier point). Rien n'est ajouté au plan ; « Transformer en cotes » enregistre les tronçons comme des cotes (une étape d'« Annuler »). Module `js/mesure.js`.
- Barre d'outils : boutons un peu resserrés sur les écrans de moins de 860 px de haut, pour que les 15 outils tiennent sans défilement sur l'iPad 11 pouces en paysage (avant : « Texte » était coupé et il fallait faire défiler la barre sans le savoir).
- **Correction (cheminements après « Régénérer depuis le plan »)** : les gaines gardaient le circuit d'avant ; les nouveaux circuits ne pouvaient plus les emprunter (sur le plan d'exemple raccordé : 17 circuits sur 35 redevenaient « non raccordés », 56 gaines orphelines). Désormais chaque ancien circuit est suivi par le nouveau circuit qui reprend la plupart de ses appareils : ses gaines et sa case « posé » du chantier le suivent ; un circuit reformé à l'identique garde son nom et ses données saisies (puissance, longueur, phase, DDA, calibre, section). Une copie du plan est gardée dans l'historique des versions avant la régénération (bouton « Remplacer tous les circuits ? »). Par sécurité, une gaine attachée à un circuit qui n'existe plus redevient commune à tous les circuits.
- **Correction (suppression d'un circuit)** : ses gaines redeviennent communes et sa case « posé » du chantier est retirée (avant : les gaines restaient réservées à un circuit disparu).
- **Correction d'un conseil risqué** : après « Équiper la pièce », Calque conseillait « Régénérer depuis le plan », qui remplace tous les circuits (données saisies perdues, récupérables par « Annuler »). Il conseille maintenant « Relier les appareils sans circuit » ; de même dans le contrôle « symboles sans circuit » et l'assistant.
- Équipement minimal : l'inspecteur du niveau reste rapide sur les gros plans (289 → 23 ms sur 100 logements).
- Service Worker : cache `calque-v38`. Nouveaux fichiers de tests `tests/sauvegarde.test.mjs` (3), `tests/affectation.test.mjs` (3), `tests/regeneration.test.mjs` (3), `tests/mesure.test.mjs` (2) ; `tests/affectation.test.mjs` porté à 4, `tests/migrations.test.mjs` (2) ; `tests/sauvegarde.test.mjs` porté à 5, `tests/fondtraits.test.mjs` (2) ; `tests/ifc.test.mjs` porté à 6. Tests : 152/152.

## 2026-11-09 — Mission « développement autonome » : export DXF, quantitatif et chiffrage, disjoncteur d'abonné triphasé
- **Export DXF (AutoCAD)** : bouton Exporter › « DXF (AutoCAD) ». Le plan est écrit en vraie grandeur (unité au choix : mm, cm, m), rangé par calques (`PIECES`, `ESCALIERS`, `MOBILIER`, `MURS`, `OUVERTURES`, `ELEC_CHEMINEMENTS`, `ELEC_LIAISONS`, `ELEC_APPAREILS`, `COTES`, `TEXTES`, `CHANTIER`). Format R12, relu par AutoCAD, DraftSight, LibreCAD, QCAD, ArchiCAD, Revit. Le dessin est celui du moteur 2D (même contenu que le PNG et le PDF) ; un ou plusieurs niveaux côte à côte. Nouveau module sans écran `js/dxf.js`. Vérifié avec un lecteur DXF indépendant (ezdxf : 0 erreur).
- **Onglet « Quantitatif »** (Tableau électrique) : appareillage compté sur le plan, protections lues dans le tableau (disjoncteurs, différentiels, DDA, parafoudre), cheminements, conducteurs, boîtes et percements (estimés) ; vues **Global**, **Par pièce** et **Par circuit**.
- **Chiffrage** : prix unitaire HT et temps de pose saisis par ligne, taux horaire et TVA saisis ; totaux fournitures, main-d'œuvre, HT, TTC. Aucun prix n'est fourni ni deviné : une ligne sans prix est « non chiffrée » et le total est « partiel ». Les prix saisis sont gardés dans le plan et mémorisés sur l'appareil (« mes prix ») ; dans un autre plan ils ne sont repris qu'à la demande (bouton « Reprendre mes prix »).
- **Export tableur (CSV)** du quantitatif chiffré, avec les quantités par pièce et par circuit (Numbers, Excel, LibreOffice).
- **Dossier PDF** : nouveau chapitre « Quantitatif et chiffrage ».
- **Format des plans v11** (`chiffrage`) : migration v10 → v11 avec copie de sécurité ; rien n'est deviné.
- **Correction** : le disjoncteur d'abonné est maintenant le bon en triphasé (10/30 A ou 30/60 A tétrapolaire, réglage par phase) ; puissances souscrites proposées selon le réseau (monophasé 3 à 18 kVA, triphasé 6 à 36 kVA). Le réglage reste une valeur « estimée », à vérifier sur le contrat.
- **Sélection multiple : nouvel outil « Groupe »** (barre d'outils, sous Sélection). Tracer un rectangle autour des objets ou les toucher un par un, puis : déplacer tout le groupe (au doigt, au Pencil, d'une distance exacte en cm, ou aux flèches du clavier), tourner de 90°, dupliquer, **copier au même endroit sur un autre niveau** (étages identiques), supprimer ; pour les appareils électriques : hauteur de pose et circuit en une fois. Types pris : appareils, mobilier, textes, cotes, conduits et murs (les portes et fenêtres suivent leur mur, les pièces gardent leur nom). Chaque action = une seule étape d'« Annuler ».
- **Import d'un plan d'architecte en DXF** (Menu › Importer un fond de plan, ou inspecteur du niveau) : le dessin devient le fond de plan du niveau, **directement à l'échelle exacte** (plus besoin de la régler par 2 points). Choix de l'unité (celle du fichier quand il l'indique, sinon proposée d'après la taille du dessin, avec les dimensions annoncées pour vérifier), choix des calques à garder (retirer mobilier, cotes…), aperçu. Blocs, arcs, polylignes courbes, ellipses, splines et textes sont lus ; les objets isolés très loin du dessin sont écartés ; ce qui n'est pas repris (hachures, cotes…) est annoncé. Un fichier **DWG** est refusé avec la marche à suivre (l'enregistrer en DXF). Nouveau module sans écran `js/dxfimport.js`. Les DXF écrits par Calque notent leur unité et se relisent.
- **Raccordement automatique des circuits** : onglet Cheminements › « Raccorder les circuits incomplets » (ou « Raccorder » sur une ligne, ou « Raccorder tout le circuit » dans l'inspecteur d'un appareil). Calque propose les gaines manquantes : chaque point est relié au point déjà raccordé le plus proche (les prises se suivent), en évitant les zones interdites, en passant par les passages entre étages, avec le type et la pose de gaine choisis en dernier. Ce sont des propositions à vérifier ; tout est créé en une seule étape d'« Annuler ». Les points sans itinéraire sont comptés, rien n'est inventé. Sur le plan d'exemple sans ses gaines : 35 circuits raccordés en 7 secondes.
- **Reconnaissance des murs d'un plan DXF** : dans la fenêtre d'import, option « Créer aussi les murs (proposition) ». Calque cherche les murs dessinés par deux traits parallèles (4 à 50 cm), leur donne leur épaisseur (mur ou cloison), ferme les angles, et propose les **portes** (arc de débattement), les **fenêtres** (traits de menuiserie dans l'épaisseur) et les passages libres ; les **pièces** sont alors détectées avec leur surface et prennent le **nom écrit dans le dessin**. Tout est créé en une seule étape d'« Annuler » et annoncé comme une proposition à vérifier sur le fond. Nouveau module sans écran `js/dxfmurs.js` (21 000 traits analysés en 0,2 s).
- **Import d'une maquette IFC (BIM)** : Menu › « Importer une maquette IFC (BIM) ». Fichiers IFC 2x3 et IFC 4 (.ifc). Un **nouveau plan** est créé (le plan en cours est enregistré et gardé) avec les **niveaux** (nom, altitude, hauteur, plancher), les **murs** (axe, épaisseur, hauteur), les **portes et fenêtres** (largeur, hauteur, allège) et le **nom des locaux**. Ce qui n'est pas repris (dalles, poteaux, mobilier, réseaux…) et les murs non lisibles (courbes, facettes) sont comptés et annoncés, jamais inventés. Fichiers .ifczip / .ifcxml refusés avec la marche à suivre. Nouveaux modules `js/ifcimport.js` (sans écran) et `js/ifcui.js`.
- **Assistant « Où en est mon projet ? »** (Menu) : la liste des étapes du projet déduite du plan (bâtiment, implantation, tableau, contrôles, données de calcul, cheminements, chiffrage, dossier, réserves du chantier), avec ce qui est fait, ce qui manque (compté sur le plan), l'étape « à faire maintenant » et un bouton qui mène à la bonne page. Ce n'est pas une intelligence artificielle et il n'annonce jamais de conformité. Modules `js/assistant.js` (sans écran) et `js/assistantui.js`.
- Raccordement automatique : un **chemin de câbles ou une goulotte commune** (sans circuit attitré) déjà reliée au tableau sert de départ : le point s'y pique au plus près au lieu de repartir du tableau. Sur le plan d'exemple tel quel : les 17 circuits incomplets sont raccordés en 4 secondes (35/35).
- **Correction (longueurs des circuits)** : un bout de gaine qui touchait à la fois le sommet d'une gaine d'un autre circuit et le milieu d'un chemin de câbles n'était relié qu'à la première : le circuit paraissait « non raccordé ». Les deux jonctions sont maintenant prises.
- **Équipement minimal d'une pièce** : dans l'inspecteur d'une pièce, la section « Équipement minimal » liste ce qui manque (socles de prise, prises du plan de travail, sortie 32 A, point d'éclairage et sa commande) et le pose d'un geste ; dans l'inspecteur du niveau, « Équiper toutes les pièces du niveau ». Les positions sont le long des murs, tournées vers la pièce, hors portes, fenêtres et angles, hors volumes de la salle de bain, jamais à l'aplomb de l'évier ou de la plaque ; prises réparties ; interrupteur à 20 cm de la porte, relié au point lumineux ; sortie 32 A à côté de la plaque. Une seule étape d'« Annuler ». Les besoins sont ceux des règles de contrôle de Calque (une seule définition, partagée avec le contrôle) : proposition à vérifier, règles pas encore rattachées à un extrait Legrand. Modules `js/equipement.js` (sans écran) et `js/equipementui.js`. Sur le plan d'exemple : le local technique manque d'une prise.
- Plan d'exemple : prix et temps de pose fictifs (marqués « saisie », origine « valeur d'exemple fictive »), total partiel.
- Service Worker : cache `calque-v33`. Nouveaux tests : `tests/dxf.test.mjs` (3), `tests/quantitatif.test.mjs` (5), `tests/multi.test.mjs` (3), `tests/dxfimport.test.mjs` (3), `tests/routage.test.mjs` (3), `tests/dxfmurs.test.mjs` (3), `tests/ifc.test.mjs` (5), `tests/assistant.test.mjs` (2), `tests/equipement.test.mjs` (4). Tests : 133/133.

## 2026-11-06 — Phase 7, étape 2 : variantes (fin de la phase 7)
- Nouveau **Menu › Variantes** : la version actuelle devient « Standard » (principale), puis « Nouvelle variante » en crée d'autres (économique, standard, haut de gamme, autre), copies de la variante affichée.
- Une variante est une autre version de l'**électricité du même bâtiment** : symboles, circuits, différentiels, liaisons, gaines, études d'éclairage et installation lui sont propres ; murs, pièces, mobilier, photométries et suivi de chantier sont communs. Le plan, la 3D, le tableau et le dossier montrent la variante affichée.
- **Afficher** une variante, la **renommer**, changer sa gamme, la **dupliquer**, la **choisir comme version principale** (★).
- **Jamais de variante perdue** : la variante affichée et la principale ne peuvent pas être supprimées ; avant toute suppression, une copie du plan est gardée dans l'historique des versions ; annuler/rétablir revient aussi en arrière sur les variantes.
- **Comparaison** : appareils (et ceux qui diffèrent), circuits, différentiels, puissance installée et appelée, points d'éclairage, puissance des luminaires connus, éclairement moyen estimé de chaque étude, matériel estimé, nombre de contrôles du moteur de règles par statut (jamais de conformité globale affirmée). Les lignes qui diffèrent sont surlignées.
- Puce « ★ Standard » en haut à gauche du plan (iPad) : variante affichée, ouvre la fenêtre.
- **Dossier PDF** : nouveau chapitre « Comparaison des variantes » ; la variante (principale ou non) est écrite sur la page de garde et dans le cartouche.
- **Format des plans v10** (`variantes`) : migration v9 → v10 avec copie de sécurité ; une variante n'est jamais jetée par le nettoyage. L'annuler/rétablir réutilise le texte des variantes d'une étape à l'autre (pas de recopie).
- Plan d'exemple : variantes « Standard » (principale), « Économique » (sans climatisation, caméra ni multimédia, réglettes moins puissantes, sans parafoudre) et « Haut de gamme » (réglettes plus puissantes), valeurs d'exemple fictives.
- Service Worker : cache `calque-v25`. Nouveau fichier de tests `tests/variantes.test.mjs` (4 tests). Tests : 100/100.

## 2026-11-06 — Phase 7, étape 1 : mode chantier
- Nouvel onglet **« Chantier »** (à côté de Plan, 3D, Tableau électrique) : plan simplifié (sans mobilier, grille, cotes ni surfaces ; les réglages du mode Plan ne sont pas modifiés) et barre d'outils du chantier : Consulter, Posé, Annoter, Réserve, Photo, Suivi, retour au Plan.
- **Cases « posé »** par appareil (pastille verte cochée sur le plan) et par circuit (câble tiré et raccordé), avec leur date ; avancement global, par niveau et par circuit.
- **Annotations au Pencil** (4 couleurs, 3 épaisseurs, gomme) : le stylet écrit, le doigt déplace le plan ; traits simplifiés pour rester légers.
- **Réserves** numérotées : titre, description, statut de suivi (ouverte, en cours, levée — jamais un statut de conformité), dates de création, de modification et de levée, échéance facultative (dépassée signalée), appareil concerné, photos liées.
- **Photos localisées** sur le plan, prises avec l'appareil photo ou choisies dans Photos ; ou simple emplacement « photo à prendre ». Les images restent sur l'iPad, dans une base IndexedDB à part (`calque-photos`) : jamais dans le plan, jamais dans l'annuler/rétablir, rien n'est envoyé en ligne. Elles sont ajoutées à la **sauvegarde complète** et au fichier du plan, et réimportées sans rien écraser. « Libérer l'espace » efface seulement les images qu'aucun plan ni aucune version n'utilise.
- **Historique du chantier** (2000 derniers événements).
- **Dossier PDF** : nouveau chapitre « Suivi de chantier » (avancement, réserves, plans annotés par niveau, photos, historique). Le moteur PDF sait maintenant intégrer des images JPEG.
- **Format des plans v9** (`chantier`) : migration v8 → v9 avec copie de sécurité ; rien n'est deviné.
- Plan d'exemple : appareils et circuits posés, 4 réserves (les trois statuts, une échéance dépassée), 2 « photos à prendre » (aucune photo inventée), 2 annotations, historique.
- Service Worker : cache `calque-v24`. Nouveau fichier de tests `tests/chantier.test.mjs` (6 tests). Tests : 96/96.

## 2026-11-05 — Suivi
- Demande n°5 (phase 6 + plan d'exemple) fusionnée dans `main` ; essais iPad de la phase 6 validés par l'utilisateur.

## 2026-11-05 — Nouveau plan d'exemple « maison et atelier »
- Essais iPad de la phase 4 **validés** par l'utilisateur.
- Le plan d'exemple (Menu › Ouvrir le plan d'exemple, et premier démarrage) devient **« Exemple : maison et atelier »** : la maison d'origine (inchangée) et un **atelier industriel de 40 × 20 m**. L'atelier comprend un hall de 625 m², une bande de locaux (local technique, vestiaires, sanitaires, bureau d'atelier) et une **mezzanine de bureaux** à l'étage (open space, salle de réunion).
- Il montre une fonction de chaque phase :
  - composants personnalisés (tour CN, fraiseuse, rayonnages, établis), articles de la bibliothèque technique, poteaux, escalier, porte sectionnelle, issue de secours ;
  - installation triphasée 36 kVA avec parafoudre, ks et réserve de câble saisis ; tableau divisionnaire alimenté depuis le tableau de la maison ; prises triphasées, arrêts d'urgence, BAES, bornes de recharge, projecteurs, contrôle d'accès, caméra, Wi-Fi ; données de calcul sur plusieurs circuits (phases L1/L2/L3 et triphasé) ;
  - 94 gaines : ICTA enterrée, chemins de câbles au plafond, goulotte à 1,10 m, IRL ; passage entre étages vers la mezzanine ; zone interdite (rayonnages) ; tout l'atelier est raccordé, donc ses longueurs, son remplissage et sa liste de matériel sont calculés ;
  - 4 études d'éclairage (atelier, bureau, open space, séjour) avec des réglettes et des dalles LED ;
  - cartouche du dossier PDF et indice A ; rapport de contrôle (plus de 400 contrôles).
- Les valeurs saisies dans l'exemple sont **fictives** et marquées comme telles (« valeur d'exemple de Calque ») : aucune donnée de fabricant, aucune valeur réglementaire.
- Nouveau module `js/exemple.js` (sorti de `demarrage.js`) ; nouveau test `tests/exemple.test.mjs`. Nouvelle règle du projet (CLAUDE.md) : chaque nouvelle fonctionnalité est ajoutée au plan d'exemple.
- Service Worker : cache `calque-v23`. Tests : 90/90.

## 2026-11-05 — Phase 6, étape 2 : moteur de règles versionnées (fin de la phase 6)
- Nouveau **moteur de règles** `js/regles.js` (sans écran, testé avec Node) : catalogue de **51 règles versionnées** (identifiant, version, groupe, source, édition de la norme, origine, données utilisées). Version du jeu de règles : « Calque-règles 2026.11 (1) ».
- Chaque résultat a l'un des **trois statuts** (conforme / non conforme / vérification nécessaire), avec le détail, l'objet concerné (circuit, différentiel, cheminement, symbole, pièce), les **données utilisées** (avec leur statut : vérifiée, saisie, estimée) et les **données manquantes** (dont les tableaux de la norme non fournis).
- **Tous les contrôles existants sont repris** : ceux du moteur de calcul (fiche de chaque circuit, interrupteurs différentiels, remplissage des cheminements) et les 49 contrôles de l'ancien onglet « Contrôle NF C 15-100 » (même message, même objet).
- Règle d'honnêteté : « conforme » n'est possible que pour une règle dont la source est vérifiée (extrait Legrand fourni, ou condition calculée comme IB ≤ In). Une règle de Calque dont la source n'est pas encore rattachée à un extrait est au mieux « vérification nécessaire » (« respecté d'après le contrôle de Calque, à confirmer ») ; un manquement reste « non conforme ». Les recommandations et points d'attention ne sont jamais « non conformes ».
- **Jamais de conformité globale** si tout n'est pas vérifié : l'avis du rapport le dit clairement. La pastille de l'onglet n'affiche plus de coche verte (nombre de non-conformités, sinon nombre de vérifications, en orange).
- Onglet **« Contrôle NF C 15-100 »** refait (`js/reglesui.js`) : trois compteurs, avis, filtre (Tous / Non conformes / À vérifier / Conformes), pour chaque contrôle le statut, le détail, « Règle, source et données » à déplier, bouton « Voir » ; catalogue des règles avec leur version.
- **Dossier PDF** : nouveau chapitre **« Rapport de contrôle »** (version du moteur, synthèse, avis, chaque contrôle avec sa règle, sa source, son édition, ses données). La version des règles est notée dans le cartouche et à chaque indice de révision.
- Service Worker : cache `calque-v22`.
- Nouveau fichier de tests `tests/regles.test.mjs` (5 tests). Tests : 89/89.

## 2026-11-05 — Phase 6, étape 1 : moteur documentaire (dossier PDF)
- Nouveau **Menu › Dossier PDF** : un seul fichier PDF qui regroupe la page de garde (sommaire, tableau des révisions, explication des statuts), les plans techniques (un niveau par page, à une échelle normalisée, avec légende), le schéma unifilaire et le coffret (vectoriels), les nomenclatures (circuits, différentiels, appareils par niveau, références de la bibliothèque technique avec leur fiabilité), le bilan de puissance, les métrés (longueurs, remplissage, matériel) et les études d'éclairage.
- **Cartouche sur chaque page** : projet, client et adresse, entreprise et auteur, n° d'affaire, titre de la page, échelle, **indice de révision**, date, page n / N.
- **Indices de révision** A, B, C… : « Enregistrer l'indice A » avec son objet. L'indice est gardé dans le plan, listé sur la page de garde, et une version de l'historique est enregistrée à chaque indice. Sans indice, le dossier est marqué « non diffusé » (aucun indice inventé).
- Ce qui est **estimé** (longueurs, matériel, éclairage, surfaces) est marqué « Estimée » ; une donnée **manquante** est écrite « Manquante » ; les chapitres des métrés et de l'éclairage commencent par un avertissement.
- Choix des chapitres, papier des plans et des schémas (A4 ou A3).
- Technique : le PDF est écrit sans bibliothèque et sans réseau. Le moteur d'écriture est sorti de `export.js` dans `js/pdf.js` (sans écran) ; `js/svgpdf.js` redessine les SVG du tableau en vectoriel ; `js/documents.js` (sans écran) fait la mise en page ; `js/dossierui.js` gère la fenêtre. `lignesCircuits` a été déplacé de `metres.js` vers `materiel.js` (sans écran).
- **Format des plans v8** : champ `doc` (cartouche et révisions). Migration v7 → v8 avec copie de sécurité dans l'historique ; rien n'est deviné.
- Service Worker : cache `calque-v21`, nouveaux fichiers dans `CORE`.
- Nouveau fichier de tests `tests/documents.test.mjs` (7 tests). Tests : 84/84.

## 2026-11-05 — Suivi
- Demande n°4 (phase 5) fusionnée dans `main` à la demande de l'utilisateur.
- Essais iPad de la phase 5 validés par l'utilisateur (« tout marche »).

## 2026-11-05 — Phase 5, étape 3 : 3D avancée (fin de la phase 5)
- **Chemins de câbles et goulottes** dessinés à leurs vraies dimensions (largeur × hauteur saisies) : goulotte en boîte rectangulaire, chemin de câbles en U ouvert (fond et rebords), gaines ICTA / IRL rondes à leur diamètre. Sans dimensions, dessin indicatif 60 × 40 mm, signalé dans la fiche.
- **Pose réelle** : chaque conduit est à la hauteur de sa pose (sol, plafond, hauteur donnée) ; descentes et remontées jusqu'aux appareils ; le réglage « par le plafond / par le sol » ne s'applique plus qu'aux gaines sans pose précisée. La fiche 3D d'une gaine affiche sa vraie pose, son type, sa taille et ses circuits.
- **Passages entre étages** : conduit vertical entre les deux symboles jumeaux, à travers le plancher.
- **Câbles** (option « Câbles ») : chemin réel de chaque circuit depuis le tableau, déduit des gaines (même calcul que les longueurs de l'onglet Cheminements), verticales et passages compris, un câble coloré par circuit, posé au fond des chemins de câbles et goulottes. Les gaines deviennent transparentes ; toucher un câble ouvre la fiche du circuit (points raccordés, longueurs, bouton « Fiche de calcul »).
- **Coupes** : horizontale (hauteur au-dessus du sol du niveau) ou verticale dans les deux sens, avec un curseur et « Inverser le côté » ; calculée par la carte graphique, sans reconstruire la maquette (fluide). La sélection au doigt ignore la partie coupée.
- **Murs transparents** : murs, cloisons, portes et fenêtres en transparence ; on touche ce qui est derrière.
- **Masquage** : bouton « Masquer » dans la fiche d'un objet, « Tout réafficher (n) » dans le panneau. Réglage de l'affichage seulement : le plan n'est jamais modifié.
- **Modification depuis la 3D** (fiche de l'objet touché), avec annuler / rétablir et enregistrement :
  - gaine : type, pose, hauteur du parcours, diamètre ou largeur × hauteur, suppression ;
  - symbole : hauteur de pose, suppression ; symbole au plafond ou au sol : **« Déplacer »** puis glisser au doigt ou au Pencil (un seul pas d'annulation par geste) ;
  - mur : hauteur ; meuble : hauteur et hauteur de pose, suppression.
- Téléphone : le panneau d'options s'efface pendant qu'une fiche est ouverte.
- Fluidité : reconstruction de la maquette du grand plan de test en 25 à 30 ms (avec ou sans câbles) ; pendant un déplacement, au plus une reconstruction toutes les 70 ms.
- Service Worker : cache `calque-v20`.
- Nouveau fichier de tests `tests/vue3d.test.mjs` (3 tests). Tests : 77/77.

## 2026-11-05 — Phase 5, étape 2 : lecture des fichiers IES et LDT
- `js/photometrie.js` lit, **sans bibliothèque et hors ligne**, les fichiers **IES** (IESNA LM-63, photométrie de type C ; plans 0°, 0–90°, 0–180°, 90–270°, 0–360° ; TILT=NONE ou INCLUDE) et **LDT** (EULUMDAT, les cinq symétries). La répartition est complétée par symétrie sur 360°.
  - **Flux du luminaire** : calculé en intégrant la répartition lue (lumière qui sort réellement du luminaire), « vérifiée », source = nom du fichier et fabricant. Le flux déclaré par le fichier (lampes × rendement) est affiché pour comparaison, avec une alerte au-delà de 5 % d'écart.
  - **Puissance** : celle indiquée par le fichier (« vérifiée »), sinon « non indiquée » (rien n'est deviné).
  - Fichier illisible, incomplet ou de type B / A : message clair, **rien n'est ajouté** au plan.
  - Texte en UTF-8 ou Windows-1252 (fichiers européens), reconnu automatiquement.
- Bouton **« Importer un fichier IES / LDT »** dans la fenêtre Éclairage (pour chaque luminaire étudié) et dans la section « Photométrie » d'un luminaire. Fiche du fichier : luminaire, fabricant, flux, puissance, efficacité (lm/W), **courbe photométrique** (C0–C180 et C90–C270).
- Le concepteur utilise la répartition du fichier (orientation du luminaire comprise) à la place de l'hypothèse lambertienne.
- Les fichiers sont enregistrés **dans le plan** (`photometries[]`) : disponibles hors ligne, envoyés avec le plan ; liste « Fichiers photométriques du plan » (retrait possible s'il n'est plus utilisé).
- Un luminaire relié à un fichier garde une copie du flux et de la puissance (statut et source) : le tableau et le bilan connaissent sa puissance.
- Tests : `tests/eclairage.test.mjs` passe à 6 tests (fichiers de synthèse `tests/synthese.mjs`, répartition au flux connu). Tests : 74/74.

## 2026-11-05 — Phase 5, étape 1 : concepteur d'éclairage (méthode des lumens, estimation)
- Nouveau module sans écran **`js/eclairage.js`** : méthode des lumens (E = N × Φ × U × MF / A), calcul point par point de la composante directe (éclairement minimal, uniformité Emin / Emoy), dispositions régulières jusqu'à 12 × 12, **trois propositions** distinctes (la plus économe, le moins de luminaires, la plus uniforme ; « autre disposition » à égalité).
  - **Aucune valeur d'éclairement réglementaire** : l'éclairement visé est toujours saisi (avec sa source si on veut). Sans lui, ou sans flux du luminaire : « données manquantes », aucune proposition.
  - Valeurs par défaut de Calque marquées « estimées » : plan utile 80 cm, facteur de maintenance 0,8. Facteur d'utilance : saisi (tableau du fabricant) ou, à défaut, calculé (part du flux qui arrive directement sur le plan utile, réflexions ignorées : estimation prudente).
  - Répartition lumineuse supposée lambertienne (« estimée ») tant qu'aucun fichier photométrique n'est associé.
- Nouveau module **`js/photometrie.js`** (sans écran) : intensité I(C, γ) d'une photométrie (interpolation), flux intégré, nettoyage. La lecture des fichiers IES / LDT arrive à l'étape 2.
- Fenêtre **« Éclairage · pièce »** (`js/eclairageui.js`), ouverte depuis l'inspecteur d'une pièce (section « Éclairage ») : objectif, jusqu'à 3 luminaires comparés, 3 propositions avec petit plan de la disposition, formule chiffrée, puissance totale et W/m², bouton **« Implanter sur le plan »**.
  - L'implantation pose des symboles normaux (déplaçables, supprimables, annulables) avec leur photométrie (`lum`) ; une nouvelle implantation remplace seulement les luminaires posés par l'étude. Circuit repris des autres luminaires de la pièce.
  - Section **« Implantation actuelle »** : recalculée à chaque modification du plan (luminaires déplacés, ajoutés, supprimés) ; « objectif atteint / non atteint (estimation) », jamais « conforme ».
- Inspecteur d'un luminaire : section **« Photométrie »** (flux et puissance avec leur fiabilité). La puissance du luminaire (`lum.p`) est reprise par le tableau et le bilan, avec son statut ; une puissance saisie sur le symbole reste prioritaire.
- **Format des plans v7** : `photometries[]`, `etudes[]`, `elec[].lum` ; migration v6 → v7 (listes vides, rien de deviné, valeurs invalides retirées) et copie de sécurité avant mise à jour.
- Service Worker : cache `calque-v19`, `js/eclairage.js`, `js/eclairageui.js`, `js/photometrie.js` ajoutés.
- Nouveau fichier de tests `tests/eclairage.test.mjs` (4 tests, valeurs calculées à la main). Anciens tests de migration rendus indépendants du numéro de version courant. Tests : 72/72.

## 2026-11-05 — Suivi
- Essais iPad de la phase 3 validés par l'utilisateur. Fusion de la demande n°3 (phase 4) demandée par l'utilisateur.

## 2026-11-04 — Phase 4, étape 4 : remplissage des cheminements et liste de matériel (fin de la phase 4)
- Nouveau module sans écran **`js/materiel.js`**.
- **Remplissage** de chaque gaine, goulotte ou chemin de câbles : circuits qui y passent (déclarés ou dont le cheminement l’emprunte, un câble par circuit), occupation de la section nominale si le diamètre extérieur de chaque câble et les dimensions du cheminement sont connus.
  - Statut **toujours « vérification nécessaire »** : le taux maximal admis n’est pas dans l’extrait Legrand fourni (tableau « Remplissage des conduits et goulottes » ajouté à `js/normes.js`, « manquant », reporté en phase 8). Source et édition affichées.
  - Données manquantes listées (type, diamètre ou dimensions, diamètre extérieur des câbles) : aucune valeur devinée.
- **Diamètre extérieur du câble** saisissable dans la fiche de calcul du circuit (`calc.dcab`, facultatif, avec sa fiabilité).
- **Liste de matériel (estimation)** dans l’onglet Cheminements : cheminements par type et taille (longueur verticales comprises + réserve), conducteurs par section (phase, neutre, terre ; navettes non comptées) pour les circuits entièrement raccordés, boîtes d’encastrement, boîtiers DCL, boîtes de dérivation, passages entre étages, traversées de murs et de cloisons. Toutes les quantités sont « estimées », sans référence fabricant.
- Remplissage aussi dans l’inspecteur d’une gaine.
- Service Worker : cache `calque-v18`, `js/materiel.js` ajouté.
- `tests/cheminement.test.mjs` : 9 tests. Tests : 68/68.

## 2026-11-04 — Phase 4, étape 3 : recherche d’itinéraire, zones interdites et conflits
- Nouveau module sans écran **`js/itineraire.js`** : recherche d’itinéraire sur une grille du niveau (quatre directions, virages limités), conflits d’une gaine et de tout le plan.
  - Les traversées de murs et de cloisons coûtent cher (chacune = un percement) ; les zones interdites sont infranchissables (avec une marge) ; les conduits de VMC sont évités ; pour une gaine posée « à une hauteur donnée », les portes sont infranchissables.
  - Aucun itinéraire possible → message, rien n’est inventé.
- **Zones interdites** (trémie, conduit de fumée, zone humide…) : outil depuis la barre de l’outil Conduit (gaine électrique) ou depuis l’inspecteur d’un symbole ; angles touchés au doigt ou au Pencil ; zone hachurée en rouge, sélectionnable (nom, suppression), enregistrée dans le plan (`zones[]`, format v6).
- **Proposer un itinéraire** : dans l’inspecteur d’un appareil relié à un circuit et pas encore raccordé. Départ : le point déjà raccordé au tableau le plus proche sur le même niveau (tableau, appareil du même circuit, passage entre étages, boîte de dérivation). Aperçu sur le plan, puis « Créer la gaine » (type et pose repris du dernier choix) ; la gaine reste modifiable et « Annuler » la retire.
- **Conflits** (points d’attention de Calque, pas des règles de la norme) : gaine qui coupe une porte ou une fenêtre (selon sa pose), passe dans une zone interdite, croise un conduit de VMC ; traversées de murs et de cloisons (percements à prévoir). Affichés dans l’inspecteur de la gaine et dans l’onglet Cheminements (avec « Voir »).
- La liste « Autres circuits » d’une gaine simple est repliée (toujours ouverte pour une goulotte ou un chemin de câbles).
- Toucher l’intérieur d’une zone interdite la sélectionne (le nom de la pièce reste prioritaire).
- Service Worker : cache `calque-v17`, `js/itineraire.js` et `js/routeui.js` ajoutés.
- `tests/cheminement.test.mjs` : 7 tests (dont une zone dessinée au doigt et un itinéraire créé depuis l’inspecteur).

## 2026-11-04 — Phase 4, étape 2 : longueurs des circuits et longueur L de la fiche de calcul
- **Réseau des gaines** (`js/cheminement.js`, sans écran) : tronçons, verticales jusqu’aux appareils, jonctions entre gaines (une extrémité libre posée sur une autre gaine s’y raccorde), passages entre étages (différence d’altitude entre les parcours des deux niveaux).
  - Un circuit n’emprunte que ses gaines et les gaines sans circuit ; il ne traverse pas l’appareil d’un autre circuit (seuls le tableau, les boîtes de dérivation, la GTL et les passages se traversent).
- **Trois longueurs par circuit**, depuis le tableau principal : à vol d’oiseau (comparaison), le long des gaines jusqu’au point le plus éloigné, et longueur de câble pour desservir tous les points ; **à commander** = câble + réserve, arrondi au mètre supérieur.
  - Réserve : 10 % par défaut (« estimée », valeur de Calque), modifiable (`install.reserve`).
- **Fiche de calcul** : sans longueur saisie, la longueur L vient du plan (« estimée », le long des gaines, verticales comprises, sans réserve) ; une saisie la remplace. Si le circuit n’est pas entièrement raccordé par les gaines, la longueur reste « manquante » (aucune valeur devinée) et la raison est donnée. Verticales non comptées (pose non précisée) : alerte « longueur probablement sous-estimée ».
- Nouvel onglet **Cheminements** dans Tableau électrique (`js/metres.js`) : circuits raccordés, câble à commander, réserve, tableau des longueurs par circuit avec accès à la fiche.
- Service Worker : cache `calque-v16`, `js/metres.js` ajouté.
- `tests/cheminement.test.mjs` : 5 tests (longueurs calculées à la main : 560 / 920 cm, 390 cm de verticales à travers un passage).

## 2026-11-04 — Phase 4, étape 1 : cheminements, verticales et passages entre étages
- Nouveau module sans écran **`js/cheminement.js`** : types de cheminement, pose, hauteurs des symboles, verticales, longueur d’une gaine, passages entre étages, nettoyage des données.
- **Type de cheminement** d’une gaine électrique : gaine ICTA, tube IRL, goulotte, chemin de câbles. Les gaines existantes restent « type non précisé » (rien de deviné) et gardent leur aspect.
  - Diamètres proposés selon le type (ICTA Ø16 à Ø40, IRL Ø16 à Ø50) ; goulotte et chemin de câbles : largeur × hauteur à saisir (aucune dimension par défaut).
  - Dessin 2D : ICTA et non précisé en tirets (comme avant), IRL en trait plein, goulotte en bande, chemin de câbles en échelle. Étiquette « IRL Ø20 », « Goulotte 60 × 40 mm ».
- **Pose** d’une gaine : dans le sol, au plafond ou à une hauteur donnée. Les **verticales** jusqu’à chaque appareil sont comptées (hauteur de pose du symbole) ; sans pose, elles sont signalées « non comptées ».
  - La 3D place la gaine à sa hauteur de pose (sinon, réglage « par le plafond / par le sol » comme avant).
- **Autres circuits** passant dans un cheminement (goulotte, chemin de câbles partagés).
- Le type et la pose choisis en dernier sont repris pour les gaines suivantes ; choix du type aussi dans la barre de l’outil Conduit.
- **Passage entre étages** : nouveau symbole (Électricité › Tableau & énergie). Dans l’inspecteur, on choisit le niveau à relier : un passage jumeau est créé au même endroit sur ce niveau.
- **Format des plans v6** (gaines : `kind`, `pose`, `z`, `lw`, `lh`, `cids` ; passage : `to` ; `zones[]` ; `install.reserve` ; `calc.dcab`). Migration v5 → v6 : rien n’est ajouté ni deviné, les valeurs invalides sont retirées.
- **Copie de sécurité avant mise à jour du format** : à l’ouverture d’un plan d’une version précédente, le plan d’origine est gardé dans l’historique des versions (« Copie de sécurité avant mise à jour du format (v5 → v6) »).
- Correction : l’étiquette d’une gaine sélectionnée sans diamètre n’affiche plus « Øundefined ».
- Service Worker : cache `calque-v15`, `js/cheminement.js` ajouté.
- Ajout de `tests/cheminement.test.mjs` (3 tests) ; `tests/bibliotheque.test.mjs` compte 177 symboles (un ajouté, aucun perdu).

## 2026-11-04 — Phase 3 : tableaux Legrand manquants reportés en phase 8
- Décision de l’utilisateur : les tableaux absents du guide « Points clés » (Iz, modes de pose, facteurs de correction, chutes de tension maximales, constantes, simultanéité) sont reportés à la toute fin (phase 8), car les documents sont payants.
- Interface : « extrait à fournir » remplacé par « non couvert par l’extrait Legrand fourni ». Les contrôles concernés restent « vérification nécessaire » (aucune valeur inventée).

## 2026-11-04 — Phase 3, étape 4 : tableaux Legrand et fichiers de passage entre sessions
- **Extrait Legrand reçu** (« NF C 15-100 — Révision 23 août 2024 — Points clés & solutions Legrand », réf. MM224003). Deux tableaux recopiés dans `js/normes.js`, avec source, édition et pages :
  - section mini / calibre maxi / nombre de points par circuit du logement, et tableau du chauffage (p. 16-17, 24-29) ;
  - interrupteurs différentiels : 2 au moins dont 1 de type A, 8 circuits maxi, types admis par appareil, calcul du calibre par la règle de l’amont ou de l’aval (p. 12-15).
- Nouveaux contrôles (3 statuts, source et édition affichées) : section et calibre du circuit, nombre de points ou de prises, type du différentiel du circuit (fiche de calcul) ; nombre de différentiels, lumières et prises sur 2 différentiels, 8 circuits maxi, calibre de chaque différentiel (onglet Bilan, section « Interrupteurs différentiels »).
- La règle de l’amont s’appuie sur le réglage estimé du disjoncteur d’abonné : elle donne au mieux « vérification nécessaire ».
- **Correction** : le sèche-linge et la pompe à chaleur demandent un différentiel de type A au moins (extrait p. 13). Le générateur du tableau les place désormais sous un type A et le contrôle du tableau le signale. Les plans existants ne changent pas tant qu’on ne régénère pas le tableau.
- Les valeurs du contrôle actuel de Calque (1,5 mm² → 16 A, 2,5 → 20, 4 → 25, 6 → 32, 8 points, 12/8/6 prises, chauffage 3 500/4 500/5 750/7 250 W) sont **confirmées** par l’extrait ; 10 mm² → 40 A et 16 mm² → 63 A ne sont pas couverts.
- Toujours absents de l’extrait : courants admissibles Iz, modes de pose, facteurs de correction, chutes de tension maximales, constantes de calcul, coefficients de simultanéité.
- Nouveaux fichiers de suivi : `PROJECT_STATE.md` (état du projet), `TECHNICAL_DECISIONS.md` (choix techniques), `NEXT_SESSION.md` (consignes pour la session suivante).
- Service Worker : cache `calque-v14`.
- `tests/calcul.test.mjs` : 15 tests (valeurs de l’extrait, dont l’exemple 20 + 8 + 5 = 33 A → 40 A).

## 2026-11-04 — Phase 3, étape 3 : bilan de puissance et équilibrage des phases
- Nouvel onglet **Bilan** dans Tableau électrique : puissance installée, puissance apparente et cos φ global, puissance appelée (avec le coefficient de simultanéité ks, s’il est saisi), puissance souscrite.
- Bilan **partiel** signalé quand des circuits n’ont pas de puissance ou de cos φ (les totaux sont alors des minimums). Aucun coefficient ks par défaut : le tableau Legrand des coefficients est attendu ; une valeur peut être saisie, avec sa fiabilité et son origine.
- Tableau des circuits : puissance (avec son badge), cos φ, S, IB, phase, statut et accès direct à la fiche de calcul.
- **Équilibrage** (installation triphasée) : intensité par phase, déséquilibre, répartition proposée (du plus fort au plus faible courant, sur la phase la moins chargée) et bouton « Appliquer la répartition proposée » (Annuler pour revenir). Circuits sans phase et sans intensité listés.
- Liste des 8 tableaux NF C 15-100 attendus, avec leur état (tous « manquants » pour l’instant).
- Barre d’onglets du tableau : défile sur elle-même sur un petit écran au lieu de décaler toute la page.
- Ajout d’un test dans `tests/fiche.test.mjs` (4 tests au total).

## 2026-11-04 — Phase 3, étape 2 : fiche de calcul d’un circuit
- **Fiche de calcul** : bouton « Fiche de calcul » dans l’inspecteur d’un symbole relié à un circuit (plan) et dans l’éditeur d’un circuit (onglet Tableau électrique), avec le statut du circuit à côté.
- La fiche affiche : le statut (conforme / non conforme / vérification nécessaire), les alertes (moteur de calcul et contrôle actuel du tableau, marqué « indicatif »), les données manquantes, les données du circuit à saisir, les résultats et les formules (avec les nombres utilisés), les contrôles avec leur source et l’édition, les données utilisées avec leur badge (vérifiée, saisie, estimée, manquante), les hypothèses et les tableaux NF C 15-100 manquants.
- Saisie : puissance prévue, cos φ (raccourcis 1 ; 0,95 ; 0,9 ; 0,85 ; 0,8), longueur du câble, métal, raccordement (phase L1, L2, L3 ou triphasé, en installation triphasée). Pour chaque valeur : fiabilité et origine. « Vérifiée » exige une origine.
- Sans saisie, la puissance est la somme des symboles reliés (puissance saisie dans l’inspecteur, ou valeur par défaut de Calque marquée « estimée »). Une prise n’a jamais de puissance devinée.
- Tableau › Arrivée et installation : réglage **Réseau** (monophasé 230 V / triphasé 400 V). Non précisé : le calcul retient le monophasé, marqué « estimé ». Le cartouche du schéma unifilaire indique « Triphasé 400 V » si choisi.
- La fiche suit les modifications, Annuler et Rétablir. Boutons de 44 px pour le doigt et le Pencil.
- **Format des plans v5** : `circuits[].calc` et `install.reseau`, `install.ks` (facultatifs). Migration v4 → v5 : rien n’est ajouté ni deviné, les valeurs invalides sont retirées.
- Service Worker : cache `calque-v13`.
- Ajout de `tests/fiche.test.mjs` (3 tests).

## 2026-11-04 — Phase 3, étape 1 : moteur de calcul électrique (sans écran)
- **`js/calcul.js`** (JavaScript pur, testable avec Node) : intensité d’emploi en monophasé `IB = P / (U0 × cos φ)` et en triphasé `IB = P / (√3 × U × cos φ)`, puissances P, Q, S et cos φ, chute de tension `ΔU = b (ρ L / S cos φ + λ L sin φ) IB` (b = 2 en mono, 1 en tri), bilan de puissance (`S = √(ΣP² + ΣQ²)`, coefficient de simultanéité facultatif), équilibrage des phases (déséquilibre et répartition proposée).
- **Données marquées** : chaque donnée porte un statut « vérifiée » (source obligatoire), « saisie » ou « estimée », et son origine. Une donnée absente est listée dans « données manquantes » et le résultat qui en dépend n’est pas calculé. Aucune puissance ni aucun cos φ n’est deviné pour une prise ; seule exception, signalée comme « estimée » : cos φ = 1 pour le chauffage et le chauffe-eau (charges résistives).
- **Trois statuts de contrôle** : conforme, non conforme, vérification nécessaire. Un circuit n’est jamais « conforme » tant qu’un de ses contrôles n’a pas pu être vérifié. Chaque contrôle cite sa source et l’édition de la norme.
- **`js/normes.js`** : emplacement des 8 tableaux de la NF C 15-100 attendus (courants admissibles, modes de pose, facteurs de correction, sections et calibres du logement, chutes de tension maximales, constantes de calcul, simultanéité, différentiels), avec source, édition et page à remplir. **Tous « manquants »** : les contrôles qui en dépendent restent « vérification nécessaire ».
- **`js/elecdonnees.js`** : partie sans écran sortie de `electricite.js` (classement des symboles, types de circuits, valeurs du contrôle actuel). `electricite.js` la réexporte : le tableau et les contrôles donnent exactement le même résultat qu’avant (comparaison automatique de l’ancienne et de la nouvelle version sur le plan d’exemple).
- Service Worker : cache `calque-v12`.
- Ajout de `tests/calcul.test.mjs` (13 tests, valeurs calculées à la main).

## 2026-11-04 — Phase 2, étape 5 : préparation de l’import des catalogues fabricants
- `js/catalogue.js` (sans écran) : lecture des fichiers **CSV** (UTF-8 ou Windows-1252, séparateur détecté, guillemets) et **Excel .xlsx** (sans bibliothèque externe), reconnaissance des colonnes usuelles (référence, désignation, marque, EAN, famille, unité, prix), conversion en articles.
- Aucune valeur inventée : une colonne vide reste absente ; doublons et lignes vides comptés ; un article sans référence est signalé.
- Fiabilité : « vérifiée » seulement si l’utilisateur confirme que le fichier vient du fabricant ou du distributeur (source = nom du fichier), sinon « saisie ».
- Pas encore d’écran d’import ni d’enregistrement : ils dépendent des fichiers réels (volume, colonnes FAB-DIS).
- Service Worker : cache `calque-v11`.
- Ajout de `tests/catalogue.test.mjs` (4 tests, avec des données de test évidentes « TEST-… »).

## 2026-11-04 — Phase 2, étape 4 : fond de plan (image ou PDF)
- **Importer un fond de plan** (menu … ou inspecteur du niveau) : photo, image (JPEG, PNG, HEIC sur iPad) ou PDF, placé sous le dessin du niveau courant, à 50 % de transparence.
- **Mise à l’échelle par 2 points** : touchez deux points d’une longueur connue (une cote, un mur), saisissez la longueur réelle (« 350 » ou « 3,50 m »). Le premier point reste en place.
- **PDF à l’échelle connue** : boutons 1:20, 1:50, 1:100, 1:200, 1:500 (si le PDF n’a été ni agrandi ni réduit).
- Réglages : **opacité** (curseur 10 à 100 %), déplacer (glisser au doigt ou au Pencil), tourner d’un quart de tour, masquer, remplacer, retirer (Annuler le rend).
- Le fond aide à dessiner : il n’apparaît **pas** dans les exports PDF et image. Il est enregistré dans le plan (fichier envoyé et sauvegarde complète compris).
- PDF : la première page est lue par Safari sur iPad. Un navigateur qui ne sait pas lire le PDF affiche une explication et ne modifie rien.
- Image réduite si besoin (côté le plus long : 4096 pixels), enregistrée en JPEG.
- **Format des plans v4** : `fonds[]` (réglages) et `fondImg{}` (images, à part pour que l’annulation ne recopie pas l’image à chaque réglage). Migration v3 → v4. Contrôle d’intégrité : « fond de plan sans image ».
- Points d’extension `EXT` (`noyau.js`) pour ajouter un outil, un bandeau d’aide ou un dessin sans modifier les moteurs.
- Service Worker : cache `calque-v10`.
- Ajout de `tests/fond.test.mjs` (4 tests).

## 2026-11-04 — Phase 2, étape 3 : composants personnalisés
- Nouveau domaine **Mes composants** dans la bibliothèque, avec le bouton « + Nouveau composant ».
- Un composant reprend le dessin d’un meuble ou d’un symbole existant, avec **vos** valeurs : nom, dimensions (meuble), hauteur de pose et **marquage** affiché sur le plan (symbole, 8 caractères), rangement, désignation technique, référence fabricant, fabricant, fiabilité et source (facultatifs).
- Sur le plan, il se comporte comme son modèle : circuits, tableau, contrôles, 3D et exports fonctionnent sans changement.
- Inspecteur : « Enregistrer comme composant » depuis un meuble ou un symbole déjà posé ; « Modifier le composant » (le plan ouvert suit la modification) ; « Ajouter à ma bibliothèque » pour un plan reçu d’un autre appareil.
- Marquage modifiable sur tout symbole électrique (inspecteur > Marquage).
- Enregistrés sur l’appareil (hors ligne) et inclus dans « Sauvegarder tous mes plans ». Import sans doublon ni écrasement (un composant différent de même identifiant est ajouté en copie « (importé) »).
- Supprimer un composant de la bibliothèque ne touche à aucun plan : **chaque plan garde une copie** des composants qu’il utilise.
- **Format des plans v3** : `comps[]` (copies), `comp` sur les meubles et symboles, `mark` sur les symboles. Migration v2 → v3.
- Service Worker : cache `calque-v9`.
- Ajout de `tests/composants.test.mjs` (4 tests).

## 2026-11-04 — Phase 2, étape 2 : bibliothèque technique générique
- **Bibliothèque technique** (menu … > Bibliothèque technique) : 110 articles génériques désignés comme sur le chantier : disjoncteurs (courbes B, C, D), interrupteurs et disjoncteurs différentiels, disjoncteurs de branchement, parafoudres, télérupteurs, contacteurs, appareillage, câbles R2V et conducteurs H07V, conduits ICTA/IRL/TPC, boîtes et coffrets.
- **Aucune référence fabricant n’est fournie par Calque.** Chaque article peut recevoir *votre* référence et le fabricant (facultatif), une source et une remarque.
- **Badge de fiabilité** sur chaque article : Vérifiée (source obligatoire), Saisie, Estimée. Les articles génériques sont « Saisie ».
- Recherche de chantier : abréviations (dj, id, ddr, tlr…), « 20a courbe c », « 3G2,5 ».
- Inspecteur d’un symbole électrique : section **Matériel** pour choisir l’article correspondant (ex. prise → « Prise de courant 2P+T 16 A ») et saisir sa référence.
- Les références sont enregistrées sur l’appareil (IndexedDB + copie de secours) et incluses dans « Sauvegarder tous mes plans ». À l’import, une référence déjà saisie n’est jamais remplacée.
- **Format des plans v2** : champ facultatif `art` sur les symboles électriques. Migration v1 → v2 (les anciens plans s’ouvrent sans changement). `PLAN_VERSION` est désormais défini dans `noyau.js`.
- Service Worker : cache `calque-v8`.
- Ajout de `tests/technique.test.mjs` (5 tests).

## 2026-11-04 — Phase 2, étape 1 : bibliothèque par catégories
- Les outils Mobilier, Escalier et Électricité ouvrent une seule **Bibliothèque** en quatre domaines : Mobilier, Équipements du bâtiment, Électricité, Tertiaire, chacun avec ses sous-catégories.
- Les 71 meubles et les 176 symboles sont tous conservés et rangés (`js/bibliotheque.js`). « Tertiaire » regroupe des éléments existants (postes de travail, salle de réunion, éclairage, courants faibles, sécurité incendie, contrôle d’accès, locaux techniques) sans nouveau dessin.
- La recherche porte sur toute la bibliothèque et affiche le chemin de chaque résultat (« Électricité › Tableau & énergie »).
- Pastilles plus grandes (38 et 34 px), sur plusieurs lignes, pour le doigt et le Pencil.
- Service Worker : cache `calque-v7`.
- Ajout de `tests/bibliotheque.test.mjs` (3 tests).

## 2026-11-03 — Phase 0 : audit
- Ajout de `AUDIT.md` : état des lieux complet de l'application.
- Ajout des fichiers de suivi `CLAUDE.md`, `ROADMAP.md`, `PROGRESS.md` et `CHANGELOG.md`.
- Aucune modification du code de l'application.

## 2026-11-03 — Phase 1a : protection des données
- **Correction du bug critique** : quand le stockage était plein, « Enregistré » s'affichait alors que rien n'était sauvegardé. Désormais, chaque écriture est vérifiée, et un échec affiche « Non enregistré » avec une alerte et un bouton « Exporter le plan ».
- Les plans sont enregistrés dans **IndexedDB**, qui offre bien plus d'espace. Les plans existants sont repris automatiquement au démarrage, et l'ancienne copie (`localStorage`) est conservée comme secours.
- **Historique des versions** (menu … > Historique des versions) : une copie à l'ouverture, une toutes les 10 minutes de travail, une avant chaque restauration et avant chaque suppression, avec 40 copies par plan. Boutons « Restaurer », « Copie » et « Enregistrer une version maintenant ».
- **Plans supprimés récupérables** (Mes plans > Plans supprimés récemment).
- **Envoyer le fichier du plan** : menu de partage de l'iPad (AirDrop, Mail, Fichiers) quand il est disponible, sinon enregistrement. Fichier `nom.calque.json` ; les anciens `.json` restent importables.
- **Sauvegarder tous mes plans** : un seul fichier pour tout retrouver. L'import ne remplace jamais un plan existant (doublon ignoré, sinon copie « (importé) »).
- Contrôle d'intégrité à l'ouverture (empreinte du contenu, liens cassés signalés sans rien modifier) et cadre de migration du format.
- Demande de stockage persistant au système, et espace utilisé affiché dans « Mes plans ».
- Enregistrement aussi à la fermeture de l'app (`pagehide`, plus fiable sur iPad).
- Service Worker : cache `calque-v4`.
- Ajout de `tests/stockage.test.mjs` (7 tests).

## 2026-11-04 — Phase 1c : performances et iPad
- **Gros plans plus fluides** : à l'écran, seuls les objets visibles sont dessinés (30 ms → 10 ms par image sur un plan de 25 logements zoomé). Les exports PDF et image contiennent toujours tout le plan.
- **Image mémorisée du plan** : pendant le tracé d'un mur ou d'une pièce, et au survol, seul l'aperçu est redessiné (23 ms → 0,4 ms par image). Elle n'est utilisée que pour les plans lourds.
- **Annuler/rétablir économe** : les parties du plan qui n'ont pas changé sont partagées entre les étapes au lieu d'être recopiées. Limite de 150 étapes, et désormais aussi de mémoire.
- **Apple Pencil** : le stylet dessine et le doigt déplace le plan (activé automatiquement au premier contact du stylet, réglable dans Affichage). La paume posée pendant le dessin est ignorée. La précision est plus fine au stylet. L'aperçu s'affiche au survol du stylet, sans toucher l'écran, sur les iPad compatibles.
- **Téléphone** : la barre du haut passe sur deux lignes et ne déborde plus.
- Service Worker : cache `calque-v5`.
- Ajout de `tests/ipad.test.mjs` (7 tests) et `tests/outils.mjs` (outils communs).
- `CLAUDE.md` corrigé (nom du cache, numéros de ligne).

## 2026-11-04 — Phase 1b : architecture en modules
- Le code (8 500 lignes) quitte `index.html` pour **15 modules JavaScript natifs** dans `js/`, un par moteur, chargés par `js/main.js`. Aucun changement de comportement : contenu vérifié ligne à ligne, export PDF identique à l'octet près.
- Système d'événements « le plan a changé » (`js/evenements.js`) : ouverture, modification, annuler, rétablir.
- Avis « nouvelle version disponible » avec bouton Recharger (le plan est enregistré d'abord) ; vérification des mises à jour au retour de l'application au premier plan.
- Service Worker : cache `calque-v6`, tous les modules disponibles hors ligne dès l'installation.
- Documentation de l'architecture et du modèle de données : `docs/ARCHITECTURE.md`.
- `package.json` (type module) pour tester les modules sans écran avec Node.
- Ajout de `tests/architecture.test.mjs` (6 tests). Mise à jour depuis l'ancienne version simulée : plans conservés.
