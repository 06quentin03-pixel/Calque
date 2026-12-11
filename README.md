# Calque

**Calque** est une application web installable (PWA) qui sert à dessiner des plans de bâtiment, à y implanter l'électricité, à générer le tableau électrique selon la NF C 15-100, à dessiner les schémas électriques et à voir la maquette 3D.
Elle fonctionne **hors ligne**, sans compte, sans abonnement et sans serveur. Elle est pensée d'abord pour l'**iPad et l'Apple Pencil**, et marche aussi sur ordinateur et sur téléphone.

> Les plans restent sur l'appareil (IndexedDB du navigateur). Rien n'est envoyé sur internet.

---

## Ouvrir l'application

- L'application est publiée par **GitHub Pages** depuis la branche `main` : adresse habituelle `https://06quentin03-pixel.github.io/Calque/` (Réglages du dépôt › Pages).
- **Sur iPad** : ouvrir l'adresse dans Safari › bouton Partager › « Sur l'écran d'accueil ». Calque s'ouvre ensuite comme une application, même sans internet.
- **Pour essayer** : Menu › **Ouvrir le plan d'exemple** (maison et atelier). Chaque fonction de Calque y figure.
- **Mises à jour** : quand une nouvelle version est publiée, un bandeau propose « Recharger ». Le plan est enregistré avant le rechargement.

## Ce que fait Calque

En haut de l'écran : quatre onglets (Plan, 3D, Tableau, Schémas). Le **mode chantier** s'allume dans Menu › Réglages (bouton marche/arrêt) : l'onglet Chantier apparaît alors. Les **calculs expliqués** s'ouvrent par Menu › Comprendre les calculs. **Menu › Créer un schéma** crée un schéma électrique seul, sans plan du bâtiment (on peut lui ajouter un plan plus tard).

| Onglet | Contenu |
|---|---|
| **Plan** | Murs, cloisons (composition couche par couche), portes et fenêtres, pièces, mobilier et électroménager intégré, escaliers, toits et terrasses ; symboles électriques, circuits, gaines et cheminements, VMC, câbles RJ45, bus KNX ; calques et vues, cotes, textes, outil Mesurer, sélection multiple ; fond de plan (image, PDF, DXF) et import IFC |
| **3D** | Maquette WebGL construite à partir du même plan : gaines et chemins de câbles, câbles des circuits, toits, coupes, murs transparents |
| **Tableau** | Tableau électrique généré, schéma unifilaire, coffret, fiche de calcul de chaque circuit, bilan de puissance et équilibrage des phases, contrôle NF C 15-100, cheminements et longueurs (raccordement automatique en deux versions : « Lisible » pour lire le plan, « Chantier » au plus court pour commander les câbles ; suppression de tous les cheminements ou d'un circuit), quantitatif et chiffrage |
| **Chantier** (mode à allumer dans le Menu) | Cases « posé », réserves, annotations au Pencil, photos localisées |
| **Schémas** | Folios A3 : environ 1 300 symboles (Calque et collection QElectroTech), repères, renvois croisés, borniers, nomenclature, fiches des composants, contrôles des raccordements, mode « Tester » qui simule le schéma ; **schéma automatique du plan** (« Schéma du plan ») : schéma développé de chaque circuit et schéma de câblage (boîtes, conducteurs en couleur), refaits par « Mettre à jour depuis le plan » |
| **Calculs** (Menu › Comprendre les calculs) | Chaque calcul fait par Calque expliqué : à quoi il sert, la formule, le sens des lettres, un essai en direct |

Sur ordinateur, le pavé tactile (Mac, Windows) est reconnu : glisser à deux doigts déplace la vue (en 3D : tourne autour), pincer zoome. Dans Schémas, un contact s'associe à sa bobine en touchant la bobine.

Autres fonctions : variantes (économique, standard, haut de gamme…), concepteur d'éclairage (fichiers IES / LDT), déperditions thermiques et note de calcul du chauffage, chauffe-eau, piscine, assistant « Où en est mon projet ? ».
Exports : dossier PDF, PDF à l'échelle, PNG, SVG, DXF, CSV.

## Les règles de Calque

- **Aucune fausse donnée.** Chaque valeur porte un statut : « vérifiée » (avec sa source), « saisie » ou « estimée ». Une valeur manquante est signalée, jamais remplacée en silence. Calque ne fournit ni prix, ni référence de fabricant inventée.
- **Réglementation.** Trois statuts : conforme, non conforme, vérification nécessaire. Calque n'affiche jamais de conformité globale. Chaque règle indique sa source et son édition. Seule la NF C 15-100 est appliquée, d'après les extraits publiés par Legrand (guide MM224003, révision du 23 août 2024). Les autres normes sont citées pour information (Schémas › Listes › Normes).
- **Les données de l'utilisateur sont protégées.** Copies de sécurité automatiques, historique des versions, sauvegarde complète dans un fichier (Menu › Sauvegarder tous mes plans), rappel de sauvegarde. Un plan ancien est mis à jour automatiquement à l'ouverture, avec une copie de sécurité.

## Sauvegarder ses plans

- Tout est enregistré automatiquement sur l'appareil. Le bandeau dit « Enregistré » seulement quand l'écriture a réussi.
- **Menu › Sauvegarder tous mes plans** : un fichier avec tous les plans, les photos et les bibliothèques. À garder dans Fichiers ou iCloud Drive, au moins une fois par semaine (Calque le rappelle).
- Menu › **Vérifier le plan** contrôle les liens entre les objets. Menu › **Journal des erreurs** garde la trace des incidents.

## Documentation

| Fichier | Pour qui | Contenu |
|---|---|---|
| [`PROJECT_STATE.md`](PROJECT_STATE.md) | tous | État actuel du projet, ce qui marche, points ouverts |
| [`ROADMAP.md`](ROADMAP.md) | tous | Plan d'ensemble et prochaines étapes |
| [`CHANGELOG.md`](CHANGELOG.md) | tous | Historique détaillé des modifications |
| [`PROGRESS.md`](PROGRESS.md) | tous | Journal des sessions de travail |
| [`GUIDE_DEVELOPPEUR.md`](GUIDE_DEVELOPPEUR.md) | développement | **Pour commencer** : travailler sur Calque avec son propre Claude Code, installer et lancer les tests |
| [`NEXT_SESSION.md`](NEXT_SESSION.md) | développement | Consignes de la prochaine session et essais à faire sur l'iPad |
| [`CLAUDE.md`](CLAUDE.md) | développement | Règles permanentes du projet |
| [`TECHNICAL_DECISIONS.md`](TECHNICAL_DECISIONS.md) | développement | Choix techniques et leurs raisons |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | développement | Modules, règles de code, modèle de données du plan |
| [`docs/MODULE_ELECTRIQUE.md`](docs/MODULE_ELECTRIQUE.md) | développement | Module « Plans électriques » (câblage, calques, circuits) |
| [`docs/BIBLIOTHEQUE_ELECTRIQUE.md`](docs/BIBLIOTHEQUE_ELECTRIQUE.md) | développement | Bibliothèque électrique des schémas, fiches, contrôles, suite prévue |
| [`AUDIT.md`](AUDIT.md) | développement | Audit de départ (phase 0) |
| [`THIRD_PARTY_LICENSES.md`](THIRD_PARTY_LICENSES.md) | tous | Licences des éléments repris (symboles QElectroTech, CC BY 3.0) |

## Pour les développeurs

- **Aucune bibliothèque externe, aucune compilation.** `index.html` contient la page, et le code est écrit en modules JavaScript natifs dans `js/`, chargés par `js/main.js`. La 3D est en WebGL 2 écrit à la main, et le PDF est produit par un module intégré.
- Les moteurs de calcul, de règles, de câblage, de schémas et de documents sont du JavaScript pur, sans écran, testables avec Node.
- Le plan est un seul objet JSON `P`, lu par la 2D, la 3D, le tableau et les exports. Son format est versionné (`PLAN_VERSION` dans `js/noyau.js`, actuellement **21**) et chaque évolution ajoute une migration dans `js/stockage.js`.
- `sw.js` (Service Worker « réseau d'abord ») garde l'application disponible hors ligne. Tout nouveau fichier de `js/` doit être ajouté à sa liste `CORE`, et le nom du cache doit changer.

Guide complet pour un nouveau développeur : [`GUIDE_DEVELOPPEUR.md`](GUIDE_DEVELOPPEUR.md).

Lancer en local :

```sh
python3 -m http.server 8765        # puis ouvrir http://localhost:8765
node --test tests/<fichier>.test.mjs   # tests ciblés
node --test tests/*.test.mjs           # suite complète (Playwright + Chromium)
```

Branches : `main` est la version utilisée tous les jours et publiée. Le travail se fait sur des branches de développement `claude/…`, que le propriétaire du dépôt fusionne lui-même dans `main`.

## Licences

- Symboles électriques de la collection **QElectroTech** : licence CC BY 3.0 (détail et attribution : [`THIRD_PARTY_LICENSES.md`](THIRD_PARTY_LICENSES.md)).
- Tableaux NF C 15-100 : extraits recopiés du guide Legrand MM224003. Le texte de la norme AFNOR n'est pas reproduit.
