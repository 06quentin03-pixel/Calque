# Ressources de tiers incluses dans Calque

Calque n'utilise aucune bibliothèque logicielle externe. Une seule ressource de tiers est incluse : des **symboles de
schéma** issus de la collection d'éléments QElectroTech.

## Collection d'éléments QElectroTech

| | |
|---|---|
| Origine | https://github.com/qelectrotech/qelectrotech-elements (collection officielle de QElectroTech, https://qelectrotech.org/) |
| Version reprise | commit `661f5e9ce5caa76277cafd3ebf0e0320fc4af229` (20 novembre 2026) |
| Auteurs | l'équipe QElectroTech et les contributeurs de la collection ; l'auteur d'un symbole est conservé quand il est indiqué (`auteur` dans `js/qetindex.js`) |
| Licence | Creative Commons Attribution 3.0 (CC BY 3.0) : http://creativecommons.org/licenses/by/3.0/ |
| Fichiers de Calque concernés | `js/qetindex.js`, `js/qet/*.js` (générés par `outils/qet2calque.mjs`) |
| Parties reprises | `10_electric/10_allpole`, `10_electric/11_singlepole`, `10_electric/91_en_60617` : 1 272 symboles. Les articles de fabricants (`20_manufacturers_articles`) ne sont **pas** repris |

Conditions de la collection (fichier `ELEMENTS.LICENSE` de la collection, vérifié le 8 décembre 2026) :
- l'utilisation, la modification et l'intégration des éléments dans des schémas électriques sont autorisées sans
  condition, quelle que soit la licence des schémas : **les schémas dessinés avec Calque n'ont aucune obligation** ;
- la redistribution de tout ou partie de la collection hors d'un schéma (c'est le cas des fichiers de Calque ci-dessus)
  doit respecter la licence CC BY 3.0 : attribution, lien vers la licence, mention des modifications ;
- la collection est fournie telle quelle, sans garantie ;
- la collection n'autorise pas son utilisation comme données d'exemple pour créer des modèles d'apprentissage
  automatique. Calque n'en fait aucun usage de ce type ; cette restriction s'applique aussi à quiconque reprend ces fichiers.

**Modifications apportées par Calque** (conversion automatique, `outils/qet2calque.mjs`) :
- coordonnées converties en millimètres (1 px = 0,5 mm) et symbole déplacé pour que ses bornes tombent sur la grille de 5 mm ;
- symboles sans borne ou dont les bornes ne peuvent pas être alignées sur cette grille écartés (890), ainsi qu'un symbole sous une autre licence (MIT) ;
- textes dynamiques retirés (repère, numéros de bornes : Calque les dessine lui-même ; les numéros nomment les bornes) ;
- couleur des traits ramenée à l'encre du schéma, hachures supprimées ;
- bornes classées par colonne ; rôle (bobine, contact, borne, renvoi) et préfixe de repère déduits du type et de la catégorie.

Attribution affichée dans l'application : bibliothèque de l'onglet « Schémas » (source « QElectroTech ») et panneau de
chaque symbole de la collection.

Mise à jour : relancer `node outils/qet2calque.mjs <dossier de la collection> <commit>`, puis mettre à jour ce fichier.

## Sources étudiées mais non incluses

| Source | Licence constatée | Utilisation |
|---|---|---|
| QElectroTech (logiciel) | GNU GPL v2 | aucune ligne de code reprise |
| Bibliothèques de symboles KiCad | CC BY-SA 4.0 avec exception pour les schémas produits (https://www.kicad.org/libraries/license/, lu le 8 décembre 2026) ; redistribuer la collection impose la même licence | non reprises (symboles d'électronique) |
| LibreCAD | GNU GPL v2 | non repris |
| Base IEC 60617 (IEC) | site inaccessible aux connexions automatiques (refus du serveur) : conditions non vérifiées | non reprise ; la collection QElectroTech « EN 60617 » est un dessin indépendant de ses auteurs |
| Normes NF C 15-100, IEC… | textes payants (AFNOR, IEC) | non reproduites ; seule source normative : extraits publiés par Legrand (voir `js/normes.js`) |
