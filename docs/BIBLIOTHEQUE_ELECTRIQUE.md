# Bibliothèque électrique professionnelle — Phase 1 : audit et proposition d'intégration

Date : 8 décembre 2026. Branche : `claude/calque-electrical-library-ngjkbr` (fusionnée dans `main`).
Phase 1 validée par l'utilisateur le 8 décembre 2026 (voir § 10 : décisions et premier lot réalisé).

---

## 1. État actuel de Calque (ce qui existe et fonctionne)

Calque ne part pas de zéro : une grande partie de la « bibliothèque électrique » demandée existe déjà, répartie dans
plusieurs moteurs. Chiffres relevés dans le code le 8 décembre 2026 :

| Domaine | Existant | Module(s) | Qualité constatée |
|---|---|---|---|
| Symboles **d'implantation** (plan) | 203 symboles en 14 familles (prises, commandes, éclairage, communication, tableau, chauffage, VMC, moteurs, sécurité, accès, alarme, piscine, KNX…), hauteur de pose, taille, orientation | `symboles.js`, `bibliotheque.js` (domaines, recherche `searchEntries`) | Bonne ; dessin canvas commun à l'écran, au PDF, au SVG et au DXF |
| Symboles **de schéma** (multifilaire / développé) | 48 symboles en 5 catégories (protection, commande, puissance, automate, liaisons) ; bornes nommées sur la grille de 5 mm ; rôle (bobine, contact, borne, potentiel, renvoi) ; préfixe de repère (Q, KM, KA, F, S, H, M…) | `schemasymboles.js` | Correcte, « inspirée de la CEI 60617, représentation simplifiée » ; bornes sans type électrique |
| Éditeur de schémas | Folios A3, fils, équipotentielles (union-find), numéros de fils, repères automatiques, renvois croisés contact ↔ bobine, nomenclature, borniers, liste des fils, 4 modèles (démarrage direct, inversion, télérupteur, va-et-vient), import du tableau, exports PDF/SVG/DXF | `schema.js`, `schemaui.js` | Solide ; c'est le cœur à enrichir |
| Simulation | Mode « Tester » : logique de contacts, potentiels, bobines, télérupteurs, minuteries (aide à la compréhension, pas de calcul) | `simulation.js` | Bonne |
| Contrôles du schéma | Contact sans bobine, bobines en double, symbole non relié, borne en double, renvoi sans correspondant (erreur / avertissement / suggestion) | `controlesSchema` (`schema.js`) | Base saine, à étendre |
| Câblage du plan | Conducteurs par tronçon de gaine (phase, neutre, terre, navettes, retours, fil pilote, volets), désignations `3G1,5`, contrôles | `cablage.js` | Bonne |
| Articles techniques génériques | 110 articles en 6 familles (protection, commande, appareillage, câbles, conduits, boîtes), caractéristiques nominales seulement, badge de fiabilité, référence fabricant saisie par l'utilisateur | `technique.js`, `mabiblio.js` | Bonne ; respecte déjà la règle 4 |
| Composants personnalisés | Composant = apparence d'un symbole + valeurs de l'utilisateur, copié dans le plan | `composants.js` | Bonne |
| Catalogues fabricants | Lecture CSV / XLSX (sans bibliothèque), reconnaissance des colonnes ; **pas d'enregistrement ni d'écran d'import** | `catalogue.js` | Préparation seulement |
| Calcul électrique | Intensités mono/tri, P/Q/S, chute de tension, section/calibre, différentiels, bilan, équilibrage ; statuts vérifiée/saisie/estimée | `calcul.js`, `fiche.js` | Bonne ; **pas de moteur, de démarrage, de court-circuit, de contacteur** |
| Catalogue des calculs | 32 fiches, exemples calculés par les moteurs | `formules.js` | Bonne |
| Règles normatives | 61 règles versionnées (« Calque-règles 2026.11 (2) »), source + édition, 3 statuts, jamais de conformité globale | `regles.js`, `normes.js` | Bonne ; **seuls 2 tableaux sur 9** de la NF C 15-100 sont remplis (extrait Legrand), les autres « manquants » |
| Tableau | Unifilaire, coffret par rangées, nomenclature | `tableau.js`, `nomenclature.js` | Bonne |
| Liens et intégrité | Contrôle des références entre objets, réparation dite | `integrite.js` | Bonne |
| Stockage | IndexedDB + copie localStorage, format `PLAN_VERSION` = 20, migrations testées | `stockage.js` | Bonne |

**Dépendances externes : aucune.** `package.json` ne contient que le script de test. Pas de bibliothèque, pas de
compilation, pas de serveur. Le dessin est fait avec l'API canvas, rejouée dans des contextes PDF (`pdf.js`),
SVG (`svgexport.js`) et DXF (`dxf.js`).

## 2. Fonctionnalités réutilisables (à ne pas reconstruire)

1. **`schemasymboles.js`** devient la couche graphique de la bibliothèque : même format, symboles ajoutés, jamais remplacés.
2. **`schema.js`** reste le seul moteur de topologie (équipotentielles, repères, renvois). Pas de second moteur.
3. **`simulation.js`** pour valider les schémas de test (pas de court-circuit, bobines alimentées).
4. **`regles.js` / `normes.js`** : le moteur normatif existe ; on y ajoute des référentiels, pas un moteur concurrent.
5. **`calcul.js` / `formules.js`** : les calculs industriels s'y ajoutent, avec leur fiche.
6. **`technique.js`** (articles génériques) et **`catalogue.js`** (import) : base du catalogue fabricants.
7. **Contextes PDF / SVG / DXF** : tout nouveau symbole s'exporte sans travail supplémentaire s'il est dessiné avec l'API canvas.
8. **`bibliotheque.js`** (`fold`, `searchEntries`) : recherche insensible aux accents, déjà adaptée à l'iPad.

## 3. Fonctionnalités manquantes

| Demande de la mission | Manque |
|---|---|
| Composant = objet électrique structuré (fiche complète) | Les symboles n'ont qu'un nom. Aucune fiche (fonction, principe, caractéristiques, erreurs courantes, sources) |
| Lien entre les représentations | Aucun lien entre le symbole de plan (`pc`), le symbole de schéma (`prise`) et l'article (`technique.js`) |
| Familles 1 à 12 | Manquent notamment : sources (réseau tri, AC/DC, groupe, onduleur, batterie), jeux de barres, répartiteurs, commutateur de sources, fusibles NH, disjoncteur différentiel, relais bistable, moteurs 2 vitesses / Y-Δ, électrovanne, entrées/sorties analogiques, relais logique, capteurs (inductif, capacitif, optique, pression, niveau, température), mesure (V, A, W, TC, TT, analyseur), courants faibles et sécurité en schéma (centrale, détecteurs, sirène, lecteur de badge), terre (barrette, liaison équipotentielle), connecteurs |
| Représentation **unifilaire** des appareillages dans les schémas | Absente (l'unifilaire du tableau est dessiné à part dans `tableau.js`) |
| Bornes typées (phase, neutre, PE, DC, commande, analogique, communication) | Les bornes n'ont qu'un nom et une position |
| Contrôles de connexion typés | Pas de contrôle « phase reliée à PE », « 24 V = relié à 230 V ~ », « bobine sans contact », « bornier ≠ schéma » |
| Calculs industriels | Courant nominal moteur, courant de démarrage, choix contacteur (catégorie AC-3), protection moteur, Icc, alimentation 24 V |
| Référentiels autres que NF C 15-100 | IEC 60204-1, 60947, 81346, 60445… absents |
| Version des référentiels conservée dans le projet | `REGLES_VERSION` n'est pas enregistrée dans le plan |
| Catalogue fabricants | Pas d'enregistrement, pas de lien produit → composant générique |
| Interface | Pas de favoris, variantes, comparaison, fiche consultable depuis l'éditeur |
| `THIRD_PARTY_LICENSES.md` | Absent (rien de tiers aujourd'hui) |

## 4. Risques techniques

| Risque | Gravité | Parade proposée |
|---|---|---|
| **Ordre des bornes** : les équipotentielles repèrent une borne par `symbole:index` ; changer l'ordre ou la position d'une borne d'un symbole existant casserait les schémas enregistrés | Haute | Les 48 symboles existants sont **figés** (géométrie et ordre des bornes) ; un test compare leur empreinte. Un symbole corrigé = nouveau `t`, l'ancien reste lisible |
| `nettoyerSchemas` ne garde que les champs connus : un ancien Calque effacerait les nouveaux champs | Moyenne | Nouveau format **v21** avec migration et copie de sécurité (règle 7) |
| Volume des données (fiches de centaines de composants) chargé au démarrage sur iPad | Moyenne | Fiches dans des fichiers séparés, chargés à la demande (`import()` dynamique, comme `ifcui.js`) ; ajoutés à `CORE` de `sw.js` pour le hors ligne |
| Exactitude technique des fiches | Haute | Toute valeur porte un statut ; les fiches génériques ne contiennent que ce qui découle de la définition de l'appareil ; une valeur chiffrée sans source n'est pas écrite |
| **Normes payantes** (IEC, NF) : clauses non consultables | Haute | Une règle n'est rattachée à une clause que si l'extrait est fourni (comme pour Legrand) ; sinon « point d'attention, source à rattacher » et jamais « conforme » |
| Droits d'auteur sur les dessins IEC 60617 | Haute | Dessins **originaux** de Calque (comme aujourd'hui), décrits comme « inspirés des conventions », aucune copie de la base IEC |
| Ampleur (12 familles × fiche de 20 champs) | Haute | Priorité à la qualité : un premier lot d'environ 120 composants bien documentés, puis extension |
| Performance de la recherche | Faible | Index plié construit une fois ; test de durée (< 20 ms pour 1 000 composants) |
| Confusion symbole de schéma / symbole d'implantation | Moyenne | Deux représentations distinctes rattachées au même composant, jamais mélangées |

## 5. Sources exploitables et licences

Vérification en ligne faite le 8 décembre 2026. **Le réseau de la session bloque `iec.ch`, `std.iec.ch` et `kicad.org`** :
ces pages n'ont pas pu être lues ; ce qui suit l'indique clairement.

| Source | Statut vérifié | Licence / conditions | Utilisation proposée |
|---|---|---|---|
| IEC 60617 (base en ligne) | **Non consultée** (site inaccessible depuis la session) | Base de l'IEC, à notre connaissance sur abonnement ; conditions de reproduction **non vérifiées** | Aucune copie. Dessins originaux suivant les conventions usuelles (lame, crochet NF, croix disjoncteur, demi-cercle contacteur…), comme le fait déjà `schemasymboles.js`. Le numéro de symbole IEC n'est cité que s'il est vérifié sur un document fourni |
| NF C 15-100, IEC 60364, 60204-1, 60947, 60898-1, 61008/61009, 61439, 61082, 81346, 60445 | Textes payants, non consultés | Droits AFNOR / IEC | Citées comme références (titre, domaine) ; aucune clause présentée comme vérifiée sans extrait. Seule source normative autorisée aujourd'hui : guide Legrand MM224003 |
| QElectroTech — logiciel | Lu (README du miroir GitHub) | GNU GPL v2 | **Aucun code repris** (incompatible avec un code sans licence déclarée ; inutile) ; étude de l'organisation seulement |
| QElectroTech — collection d'éléments | Lu (`ELEMENTS.LICENSE`) | Usage dans des schémas libre ; redistribution de la collection : **CC BY 3.0** ; **interdiction d'utiliser les fichiers pour entraîner des modèles d'apprentissage automatique** | Étude de la classification et des propriétés seulement. Pas de reprise de fichiers d'éléments (attribution à gérer, clause d'usage particulière) |
| KiCad — bibliothèques de symboles | **Non consultée** (site inaccessible) | À notre connaissance CC BY-SA 4.0 avec exception pour les schémas produits — **non vérifié** | Étude des concepts (types de broches, contrôle ERC) ; aucune reprise de symbole |
| LibreCAD | Lu (README GitHub) | GNU GPL v2 | Étude des blocs et propriétés ; aucune reprise |
| MDN (SVG) | Documentation | Documentation publique | Référence technique |
| Fabricants (Schneider, Legrand, Hager, ABB, Siemens…) | Non consultés à ce stade | Documents protégés ; données factuelles de fiches techniques | Catalogue alimenté **par import des fichiers de l'utilisateur** (CSV/XLSX, FAB-DIS) ou saisie avec source et date ; aucune référence fournie par Calque sans document |

Conclusion licences : **on n'intègre aucune ressource tierce**. Tous les symboles et fiches seront originaux.
`THIRD_PARTY_LICENSES.md` sera créé pour l'écrire explicitement (« aucune ressource tierce incluse ; sources étudiées : … »)
et sera tenu à jour si cela change.

Pour aller plus loin sur les sources inaccessibles, deux possibilités (au choix de l'utilisateur) : autoriser
`iec.ch`, `std.iec.ch` et `kicad.org` dans le réseau de l'environnement, ou fournir les documents (comme le guide Legrand).

## 6. Architecture proposée (adaptée à Calque)

Les noms de la mission (`ElectricalLibrary`, …) sont traduits en modules Calque, en français, **sans écran** sauf mention :

| Nom de la mission | Module Calque | Nouveau / existant |
|---|---|---|
| ElectricalSymbols | `schemasymboles.js` (+ variantes unifilaires) | existant, enrichi |
| ElectricalComponents / Library | `bibelec.js` : index des composants, familles, recherche, validation du modèle | nouveau |
| (données) | `bibelec/*.js` : un fichier de fiches par famille, chargé à la demande | nouveau |
| ElectricalTerminals | champ `f` (fonction) ajouté aux bornes de `schemasymboles.js` + table `FONCTIONS_BORNES` dans `bibelec.js` | enrichi |
| ElectricalTopology | `schema.js` (`equipotentielles`) | existant |
| ElectricalValidation | `elecverif.js` : contrôles typés sur les équipotentielles ; résultats repris par `controlesSchema` et `regles.js` | nouveau |
| ElectricalStandards | `regles.js` / `normes.js` : nouveaux référentiels (IEC 60204-1…) en « point d'attention » tant que sans extrait | existant, enrichi |
| ElectricalCalculations | `calcul.js` (moteurs, démarrage, Icc à partir d'impédances saisies, alimentation 24 V) + fiches `formules.js` | existant, enrichi |
| ElectricalDocumentation | `bibelec.js` (fiches) + écran `bibelecui.js` (fiche pédagogique / professionnelle) | nouveau |
| ManufacturerCatalog | `catalogue.js` (lecture) + `fabricants.js` (enregistrement IndexedDB `meta`, lien produit → composant) | enrichi + nouveau |
| ElectricalImportExport | contextes existants PDF/SVG/DXF + export/import JSON de la bibliothèque utilisateur (`mabiblio.js`) | existant, enrichi |

### Modèle d'un composant (`bibelec`)
```js
{
  id: 'protection.disjoncteur.1pn',      // stable, jamais réutilisé
  v: 1,                                   // version de la fiche
  n: 'Disjoncteur 1P+N', nt: 'Disjoncteur modulaire unipolaire + neutre',
  fam: 'protection', sous: 'disjoncteurs_modulaires', domaines: ['batiment', 'tertiaire'],
  mots: ['disjoncteur', 'protection', 'divisionnaire'], rep: 'Q',   // préfixe IEC 81346 usuel
  desc, fonction, principe,               // textes pédagogiques (niveau 1) et professionnels (niveau 2)
  carac: [{ k: 'In', n: 'Courant assigné', u: 'A', type: 'nombre', valeurs: [2, 6, 10, 16, 20, 25, 32, 40, 63] },
          { k: 'courbe', n: 'Courbe', type: 'choix', valeurs: ['B', 'C', 'D'] }, …],
  bornes: [{ n: '1', f: 'L' }, { n: '2', f: 'L' }, { n: 'N', f: 'N' }, …],
  repr: { multifilaire: 'disj2', unifilaire: 'disj_u', implantation: 'disj', physique: 'module' },
  normes: [{ ref: 'IEC 60898-1', objet: 'disjoncteurs domestiques', clause: null, verifie: false }],
  sources: [{ n: 'Guide Legrand MM224003', page: … }],
  exemples, erreurs, statut: 'saisie'
}
```
Les caractéristiques **d'un appareil posé** (calibre choisi, etc.) sont enregistrées sur le symbole du schéma
(`syms[].car`), avec leur statut ; le composant ne porte que la liste des valeurs possibles.
Les produits fabricants sont dans un catalogue séparé et pointent vers `id` du composant.

### Graphisme
Les symboles restent des **fonctions de dessin canvas en millimètres** (source unique pour l'écran, le PDF, le SVG
et le DXF). La mission demande du SVG : il est produit par le contexte SVG existant (`svgexport.js`) et un test
vérifie que chaque symbole donne un SVG valide. Passer à des fichiers SVG statiques casserait les exports PDF/DXF
et la simulation (états des contacts) : ce n'est pas recommandé.

## 7. Migrations nécessaires

| Changement | Format | Migration |
|---|---|---|
| Symboles et composants ajoutés | aucun | aucune (identifiants nouveaux) |
| `syms[].cmp` (composant) et `syms[].car` (caractéristiques saisies) dans les schémas | **v21** | `MIGRATIONS[20]` : rien à deviner (champs absents) ; copie de sécurité automatique ; `nettoyerSchemas` étendu |
| `P.referentiels` : `{ regles: 'Calque-règles …', biblio: 'bibelec …' }` enregistré à chaque contrôle | v21 (même migration) | absent = « version inconnue (avant v21) » |
| Catalogue fabricants | hors plan (IndexedDB `meta`, inclus dans la sauvegarde complète) | aucune sur les plans |
| Bornes typées | dans la bibliothèque, pas dans le plan | aucune |

Les 48 symboles existants gardent leur `t`, leur géométrie et l'ordre de leurs bornes (test d'empreinte).

## 8. Plan de développement priorisé (une phase par session)

| Phase | Objectif | Fichiers | Livrables testés | Complexité |
|---|---|---|---|---|
| 2 | Modèle de données et moteur de bibliothèque | `bibelec.js`, `bibelec/` (1ère famille : protection), `THIRD_PARTY_LICENSES.md`, `sw.js` | Validation du modèle (champs obligatoires, unités, valeurs), unicité des id, lien vers les symboles existants, recherche, test d'empreinte des 48 symboles | Moyenne |
| 3 | Symboles : compléter les 12 familles (multifilaire) + variantes unifilaires | `schemasymboles.js` | ~80 symboles nouveaux, bornes sur la grille de 5 mm, SVG valide, rendu PDF/DXF, captures iPad | **Élevée** |
| 4 | Fiches techniques (2 niveaux de lecture), écran de la bibliothèque dans l'onglet Schémas (familles, recherche, filtres, aperçu, favoris, variantes, comparaison, insertion) | `bibelec/*.js`, `bibelecui.js`, `schemaui.js` | ~120 fiches, ergonomie iPad 1180×820 / 820×1180 / téléphone, plan d'exemple | **Élevée** (rédaction) |
| 5 | Bornes typées et contrôles de connexion (erreur / avertissement / information), cohérence schéma ↔ bornier, format v21 | `schemasymboles.js`, `elecverif.js`, `schema.js`, `stockage.js` | Contrôles sur cas faux et justes, migration v20 → v21 | Moyenne |
| 6 | Référentiel normatif : nouveaux référentiels, version enregistrée dans le plan | `regles.js`, `normes.js` | Chaque règle a source/édition ; aucune « conforme » sans extrait | Moyenne (limitée par l'accès aux textes) |
| 7 | Calculs industriels : In moteur, démarrage (rapport saisi), choix contacteur AC-3 (données saisies), Icc (impédances saisies), alimentation 24 V | `calcul.js`, `formules.js`, `fiche.js` | Fiches dans l'onglet Calculs, exemples calculés, entrées/hypothèses/limites | Moyenne |
| 8 | Catalogue fabricants : import (CSV/XLSX/FAB-DIS), enregistrement, lien vers composant générique, date et source | `catalogue.js`, `fabricants.js`, écran | Aucune référence inventée ; import de fichiers de test fabriqués pour le test et marqués comme tels | Moyenne |
| 9 | Schémas de référence et finalisation | `schema.js` (`MODELES`), `exemple.js`, tests | Les 10 schémas de la mission en modèles, validés par la simulation et les contrôles ; suite complète ; documentation | Moyenne |

Schémas de la mission déjà présents comme modèles : démarrage direct avec auto-maintien et relais thermique (5, 6, 7),
va-et-vient (4), télérupteur ; tableau ID + disjoncteurs via « import du tableau » (3). À créer : éclairage simple (1),
prises (2), automate (8), arrêt d'urgence (9), alarme / contrôle d'accès (10).

## 9. Questions à valider par l'utilisateur
1. Valider l'architecture (enrichir `schemasymboles.js` / `schema.js` / `regles.js` / `calcul.js` plutôt que créer des moteurs parallèles).
2. Valider le passage au format v21 (phase 5) avec migration et copie de sécurité.
3. Valider la politique de licences : aucun symbole ni fichier tiers, dessins originaux.
4. Accès aux sources : autoriser `iec.ch`, `std.iec.ch`, `kicad.org` dans le réseau de l'environnement, et/ou fournir des extraits de normes (IEC 60204-1, 60947…) comme pour le guide Legrand.
5. Catalogue fabricants : préférez-vous fournir vos fichiers de catalogue (CSV/XLSX) plutôt que des saisies à la main ?

## 10. Décisions de l'utilisateur (8 décembre 2026) et premier lot réalisé
1. Architecture : « comme tu veux », avec priorité à la fluidité et au confort d'utilisation → architecture du § 6 retenue.
2. Format v21 : accepté (il sera utilisé pour les caractéristiques des symboles posés).
3. **Réutiliser l'existant : collection QElectroTech.** Vérification de la licence (`ELEMENTS.LICENSE`) : utilisation libre dans les schémas, redistribution sous CC BY 3.0 → possible avec attribution. Fait :
   - conversion `outils/qet2calque.mjs` (commit de la collection `661f5e9`) : **1 272 symboles** sur 9 028 fichiers ; écartés : 4 250 articles de fabricants, 607 symboles sans borne, 283 dont les bornes ne peuvent pas tomber sur la grille de 5 mm, 1 sous une autre licence ;
   - `js/schemaqet.js` : symboles déclarés dans `SYM_BY` (même format que ceux de Calque), dessins chargés à la demande, recherche, attribution ;
   - bibliothèque de l'onglet « Schémas » : sources Calque / QElectroTech / Favoris, catégories, recherche commune, affichage progressif ;
   - simulation (mode « Tester ») des bobines et contacts de la collection ; les autres symboles de la collection sont signalés « non simulés » (à classer avec les fiches : boutons, voyants, lampes, protections) ;
   - `THIRD_PARTY_LICENSES.md`, mention dans l'application, test d'empreinte des 48 symboles de Calque.
   Les 607 symboles sans borne de la catégorie « Schémas et plans d'installation » (EN 60617-11) pourraient enrichir plus tard la bibliothèque du **plan** (implantation) : non fait.
4. Sites débloqués dans l'environnement : la licence KiCad a pu être lue ; **le site de l'IEC refuse toujours les connexions automatiques** (erreur 403 renvoyée par leur serveur) : la base IEC 60617 reste non consultée.
5. Aucun catalogue fabricant disponible : la phase « catalogue » se limitera à l'import des fichiers que l'utilisateur fournira plus tard ; aucune référence ne sera inventée.

### Plan mis à jour
| Phase | Contenu | État |
|---|---|---|
| 1 | Audit | ✅ |
| 3 (avancée) | Symboles : collection QElectroTech | ✅ premier lot (1 272) |
| 3 bis | Bibliothèque unique (familles communes), mode « Tester » des symboles QElectroTech (~280) | ✅ 8 décembre 2026 |
| 2 + 4 | Modèle des composants (`bibelec.js`) relié aux symboles de Calque et de QElectroTech ; 39 fiches (simple / détaillée) ; caractéristiques saisies `syms[].car` (format v21) | ✅ 8 décembre 2026 |
| 4 (suite) | Fiches plus nombreuses (électronique, appareils du bâtiment), comparaison, variantes | à faire |
| 5 | Contrôles des raccordements (`elecverif.js`) : courts-circuits, terre, tension des récepteurs, phases, bornes oubliées | ✅ 8 décembre 2026 |
| 5 (suite) | Fonction de chaque borne dans la bibliothèque, cohérence schéma ↔ bornier, protection en amont de chaque récepteur | à faire |
| 6 | Références des normes (`referentiels.js`) : normes citées et statut, règles des contrôles des schémas, versions imprimées | ✅ 8 décembre 2026 |
| 7 à 9 | Calculs industriels, catalogue (import), schémas de référence | à faire |
