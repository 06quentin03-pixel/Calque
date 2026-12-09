
## Schéma seul sans migration (9 décembre 2026)
Un « schéma seul » est un plan ordinaire avec le champ facultatif `seulSchemas: true`. Absent, rien ne change : les plans existants ne sont pas touchés, donc aucune migration ni changement de `PLAN_VERSION` (`normalizePlan` garde les champs inconnus). Les schémas restent dans `P.schemas`, avec l'enregistrement, l'historique et « Annuler » communs. Ajouter un plan du bâtiment retire simplement le champ.

## 14 novembre 2026 — déperditions thermiques (format v17)
- **Méthode simplifiée** inspirée de la NF EN 12831 (parois U·A·ΔT·b, ponts thermiques ΔU forfaitaire, air 0,34·n·V·ΔT), Rsi/Rse conventionnels de l'EN ISO 6946. Présentée comme une aide au dimensionnement, jamais comme une étude réglementaire.
- **Valeurs estimées affichées comme telles** : λ des matériaux (ordres de grandeur, λ équivalent pour les blocs creux), coefficients b, 19 °C (22 °C en salle de bain), 0,5 vol/h, ΔU 0,1, Uw 1,5 / Ud 2,0. La température extérieure de base n'est **jamais** estimée : sans elle, résultat par degré (W/K) et statut « partiel ».
- Dimensions : longueur d'axe des murs × hauteur ; plancher et plafond à la surface de la pièce ; pertes entre pièces seulement si la voisine est plus froide ; terre-plein traité par un coefficient b (calcul EN ISO 13370 non fait).
- **Élargissement d'un mur** : le mur entier (tronçons alignés, même épaisseur, même composition) ; les angles bougent, les ouvertures des murs voisins sont recalées (`t`) pour rester en place ; le sens choisi est gardé pour la session seulement.

## 14 novembre 2026 — composition des murs (format v16)
- **Couches rangées sur le mur** (`w.couches`, du côté 1 = normale +n vers le côté 2) et sur le niveau (`L.sol`, `L.plafond`) ; aucune seconde copie : `w.th` est recalculé par `appliquerAuMur`, l'ancien champ reste la référence pour toute la géométrie (aucun moteur ne lit les couches pour dessiner les murs en 3D).
- **Épaisseurs proposées** : dimensions nominales courantes, marquées comme telles ; aucune donnée thermique ni référence de fabricant.
- **Logement des gaines** : contrôle géométrique (épaisseur de la couche ≥ diamètre) avec les statuts « place suffisante », « épaisseur insuffisante », « gaine noyée », « saignée à prévoir », « non vérifié » ; jamais « conforme ». Il n'est pas ajouté aux conflits des cheminements (les comptes existants restent inchangés).
- **Plafond** : informatif (plénum non ajouté aux hauteurs du niveau) ; le plancher donne `slab`.

## 13 novembre 2026 — onglet « Schémas »
- **Rangés dans le projet** (choix de l'utilisateur) : `P.schemas` profite de l'enregistrement, des versions, de la sauvegarde complète et d'« Annuler » ; aucune donnée du bâtiment n'y est liée (l'import du tableau crée une copie).
- **Millimètres sur un folio A3** ; bornes des symboles sur la grille de 5 mm : deux fils se relient quand leurs points coïncident (à 0,1 mm près) ou quand un bout de fil tombe sur un tronçon d'un autre fil (jonction dessinée) ; deux fils qui se croisent ne sont pas reliés. Un symbole relie seulement ses bornes aux bouts ou coudes des fils (jamais au milieu d'un tronçon) : sinon il serait court-circuité ; posé sur un fil, il le coupe entre ses bornes.
- **Tout est calculé, rien n'est stocké en double** : équipotentielles, numéros de fils (folio × 100 + rang, dans l'ordre des positions), numéros de contacts, renvois. Un numéro peut être imposé sur un fil ; une étiquette de potentiel nomme le fil et le relie à tous les fils de même nom.
- **Modèles** : une famille de repères dont un repère est déjà pris dans le projet est renumérotée en entier, dans l'ordre du modèle.
- **Dessin unique** (`dessinerFolio`) pour l'écran, le PDF (`PdfCtx`), le SVG (`SvgCtx`, unité mm) et le DXF (`DxfCtx` avec une échelle 0,1, écrit en mm).
- **Symboles « inspirés de la CEI 60617 »** : dessins simplifiés de Calque, présentés comme tels ; aucune référence de matériel n'est proposée (champ « référence » saisi).

## 15 novembre 2026 — fiabilisation
- **Journal des erreurs local** (`localStorage` `calque.incidents`, 50 incidents) : rien n'est envoyé (hors ligne, aucun serveur). Le contexte noté ne contient ni le nom ni le contenu du plan (onglet, outil, nombre d'objets, format).
- **Filet** : en cas d'incident, seules les modifications déjà validées (enregistrement en attente) sont enregistrées ; un état à moitié modifié par l'erreur n'est pas forcé. Le bandeau répète l'état affiché en haut de l'écran, jamais deviné.
- **Réparations à l'ouverture** (`normalizePlan(p, notes)`) limitées à ce qui empêche d'ouvrir : éléments sans aucune donnée retirés, identifiant donné, pièce sans nom nommée « Pièce sans nom », zone sans contour retirée. Toujours dites (fenêtre « Plan réparé à l'ouverture ») avec une copie de sécurité exacte du plan d'origine.
- **Vérifier le plan** (`integrite.js`) : le contrôle ne modifie jamais le plan ; une réparation n'existe que si elle est sûre (lien vers un objet disparu) ; positions, épaisseurs, niveaux manquants, composants manquants et identifiants en double restent « vérification nécessaire » (rien n'est deviné). Ce contrôle ne dit rien de la conformité NF C 15-100.
- **Suppressions** : `cleanLinks()` (`electricite.js`) est le point unique après la suppression de symboles ; il retire aussi passages jumeaux, bouts de gaine, cases « posé » et liens des réserves vers les symboles disparus. Un nouveau type de référence vers un objet doit avoir sa règle dans `integrite.js` et être nettoyé à la suppression.
- **Démarrage** : `body[data-demarrage]` bloque les touchers jusqu'à l'ouverture du plan enregistré, levé dans tous les cas (`finally` dans `main.js`).
- **Calibre et section** : affichage par `txtCal` / `txtSec` (`noyau.js`) ; une valeur manquante est dite, jamais remplacée.

## 8 décembre 2026 — symboles QElectroTech
- **Reprise de la collection QElectroTech** (demande de l'utilisateur) plutôt que des dessins originaux : licence CC BY 3.0 pour la redistribution (attribution et mention des modifications dans `THIRD_PARTY_LICENSES.md`, l'en-tête des fichiers générés, la bibliothèque et le panneau du symbole). Les schémas dessinés n'ont aucune obligation.
- **Conversion hors de l'application** (`outils/qet2calque.mjs`) en modules JavaScript plutôt qu'en lecture des `.elmt` à l'exécution : pas de lecteur XML sur l'iPad, données compactes (catalogue 35 Ko compressés, dessins 73 Ko compressés au total).
- **Catalogue chargé au démarrage, dessins à la demande** : le catalogue (bornes, boîtes) suffit aux équipotentielles, renvois, nomenclatures et au nettoyage du format ; un plan s'ouvre donc correctement même avant le chargement des dessins (dessin d'attente). Tout export appelle `chargerPourSchemas` avant de dessiner.
- **Symboles dont les bornes ne tombent pas sur la grille de 5 mm écartés** (283), ainsi que les symboles sans borne (607) : des fils d'équerre propres comptent plus que le nombre de symboles. Les articles de fabricants (4 250) ne sont pas repris : ce ne sont pas des symboles génériques et ils ne doivent pas être confondus avec des données de fabricant vérifiées.
- **Identifiant** `qet:<chemin du fichier dans la collection>` : stable tant que la collection ne renomme pas le fichier ; une mise à jour de la collection qui renommerait un fichier demandera une table de correspondance (ne jamais supprimer un identifiant déjà utilisable).
- **Format inchangé (v20)** : aucun champ nouveau ; le passage en v21 (validé par l'utilisateur) est réservé aux caractéristiques et composants des symboles posés (phase suivante).

## 8 décembre 2026 (nuit) — références des normes
- **Versions sur les documents, pas dans le plan** : la version des règles est déjà enregistrée à chaque révision du dossier (`doc.revisions[].regles`) ; les versions des contrôles des schémas et des fiches sont imprimées sur le dossier PDF des schémas. Pas de nouveau champ `P.referentiels` (il serait périmé dès que les règles changent) : format inchangé (v21).
- **Statut d'une norme** : « extrait » uniquement pour la NF C 15-100 (extrait Legrand autorisé) ; toute autre norme est « citée, texte non consulté », sans édition affirmée.

## 8 décembre 2026 (soir) — fiches des composants
- **Composant déduit du symbole, pas enregistré** (`composantDe(d)`) : pas de champ `cmp` dans le plan ; une amélioration des règles de rattachement profite aux plans existants. Le format v21 n'ajoute que `car` (caractéristiques saisies).
- **Rattachement des symboles QElectroTech par règles sur le nom et le rôle**, de la plus précise à la plus générale ; un symbole non reconnu n'a pas de fiche plutôt qu'une fiche approximative. Haute tension exclue (fiches de basse tension).
- **Aucune valeur proposée** : les caractéristiques sont des champs vides à remplir d'après la plaque de l'appareil ; seules les listes de choix qui découlent de la définition de l'appareil (courbe B/C/D, type AC/A/F/B, classe gG/aM…) sont proposées.
- **Normes citées pour information** : le texte des normes n'a pas été consulté ; la fiche le dit et n'en tire aucune conformité.
- **Textes chargés à la demande** (`import()` de `bibelecfiches.js`) : la page ne charge que la liste des composants et des caractéristiques (nécessaire à la nomenclature et au nettoyage du format).
