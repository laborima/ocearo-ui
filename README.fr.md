[![Licence](https://img.shields.io/badge/Licence-Apache%202.0-blue.svg)](LICENSE)
[![npm](https://img.shields.io/npm/v/ocearo-ui.svg)](https://www.npmjs.com/package/ocearo-ui)
[![Signal K](https://img.shields.io/badge/Signal%20K-webapp-0a7ea4.svg)](https://signalk.org)
[![GitHub Issues](https://img.shields.io/github/issues/laborima/ocearo-ui.svg)](https://github.com/laborima/ocearo-ui/issues)

[English 🇬🇧](README.md)

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo/ocearo-logo-dark.svg">
    <img src="docs/logo/ocearo-logo-light.svg" alt="Ocearo" width="360">
  </picture>
</p>

# Ocearo UI

**L’affichage de navigation open source pour Signal K.** Une image 3D claire et en temps réel du bateau, de la mer et du trafic autour — réglage des voiles, règles de barre, homme à la mer, veille au mouillage, bathymétrie et météo — dans une interface sobre inspirée de la visualisation de conduite Tesla. Il tourne comme webapp Signal K sur le serveur du bord (un Raspberry Pi suffit) et dans n’importe quel navigateur à bord : écran de table à cartes, tablette de cockpit ou téléphone.

![Sous spi à la sortie de La Rochelle : mer réaliste issue du vent réel, bandes de creux et penons, compas et marée](docs/screenshots/hero.jpg)

> Toutes les images de cette page sont des captures d’Ocearo 2.2 avec un bateau, un vent, un courant et un trafic AIS simulés, le plus souvent au large de La Rochelle ; les cartes, les fonds, les marées, le soleil et les étoiles sont les vrais.

▶ **Visite en vidéo (2:33) :** [en français](https://youtu.be/gu08pE906Ms) · [in English](https://youtu.be/ZDUoifu3cdI) — sortie de La Rochelle, règles de barre, homme à la mer, bathymétrie, météo, moteur et journal de bord.

---

## Sommaire

- [Points forts](#points-forts)
- [La vue 3D](#la-vue-3d)
- [Trafic et règles de barre](#trafic-et-règles-de-barre)
- [Sécurité : homme à la mer et mouillage](#sécurité--homme-à-la-mer-et-mouillage)
- [Instruments et systèmes du bord](#instruments-et-systèmes-du-bord)
- [Hors-ligne en mer](#hors-ligne-en-mer)
- [À bord](#à-bord)
- [Installation](#installation)
- [Configuration](#configuration)
- [Développement](#développement)
- [Sources de données et crédits](#sources-de-données-et-crédits)
- [Contribuer](#contribuer) · [Licence](#licence) · [Avertissement](#avertissement-de-navigation)

---

## Points forts

- **Un bateau qu’on règle depuis l’écran.** Grand-voile, voiles d’avant et spi asymétrique dessinés d’après le vent (creux, vrillage, ris, changements de voile), avec bandes de creux, penons, chariot de grand-voile et chariots de foc à leur place.
- **La mer autour de vous, en couches.** Trois bases — une mer réaliste construite à partir du vent réel (ou mesurée par une centrale inertielle), une grille épurée façon FSD pour la régate, ou la carte 3D avec les fonds en relief — et des couches par-dessus : trafic AIS, prévision de vent et de courants, laylines, polaire, bouées et balises en 3D, et le vrai ciel de nuit. Cartes NOAA dans les eaux américaines, des fonds plus fins partout dans le monde.
- **Du cockpit au globe.** Dézoomez : la mer devient la carte de la région, puis la Terre, avec le vent et la pluie prévus et vos sorties enregistrées. Rezoomez pour revenir à bord.
- **Un trafic lisible d’un coup d’œil.** Les cibles AIS dessinées selon leur type et leur taille réels, qui glissent entre deux messages, colorées selon qui doit manœuvrer d’après le RIPAM — avec la manœuvre à faire.
- **La tactique.** Laylines vers le waypoint, la polaire posée sur l’eau tout autour du bateau (où chaque cap vous mène en 5, 10, 15 et 20 minutes), le meilleur cap à suivre et bateau fantôme à la vitesse polaire.
- **La sécurité d’abord.** Repère homme à la mer avec dérive estimée, veille au mouillage avec la vraie trace d’évitage, alerte de petits fonds selon votre tirant d’eau.
- **Tout le reste du bord.** Tableau de bord, moteur et entretien, énergie, réservoirs, journal de bord avec rejeu des sorties, pilote automatique, médias et documents — en 12 langues, unités métriques, impériales ou nautiques, thèmes jour, sombre et nuit rouge.
- **Pensé pour le bateau.** Fonctionne hors-ligne une fois la zone téléchargée, s’adapte au Raspberry Pi, ne lit que des chemins Signal K standard.

---

## La vue 3D

Le cœur d’Ocearo est une scène 3D en direct centrée sur votre bateau. Un bouton choisit la base — la mer, une grille ou la carte 3D — et le menu des couches ajoute ce qu’il faut par-dessus : trafic AIS, vent, courants, laylines, polaire, bouées et balises. Le même menu règle la quantité de texte sur la vue : complet, essentiel ou minimal ; les alarmes et les risques de collision restent toujours affichés.

| | |
|---|---|
| ![Carte 3D : les fonds en relief, la carte par-dessus](docs/screenshots/bathymetry.jpg) | ![Courants : l’eau colorée par le courant, flèches façon traceur](docs/screenshots/currents.jpg) |
| **Carte 3D.** Les fonds en relief, colorés selon la profondeur, avec la carte en transparence par-dessus : isobathes, sondes à la marée du moment, ligne de sondeur depuis la quille, et l’eau trop peu profonde pour votre tirant d’eau hachurée en orange. Relevés SHOM de 5 à 20 m en France, EMODnet (~115 m) en Europe, grilles NOAA ailleurs (quelques mètres le long des côtes américaines). | **Courants.** L’eau, de la surface au fond, colorée par le courant (prévision Mercator via Open-Meteo, marée comprise) : claire à l’étale et sur les hauts-fonds, pleine couleur là où il porte. De fins filets montrent où il porte, et quelques flèches façon traceur de cartes donnent la direction et la vitesse en nœuds, avec un liseré rouge quand il forcit et bleu quand il faiblit. |
| ![Prévision de vent en 3D : filets d’air au-dessus de la mer et courbe sur 48 h](docs/screenshots/weather.jpg) | ![La polaire sur l’eau autour du bateau, avec le meilleur cap vers le waypoint](docs/screenshots/polars.jpg) |
| **Vent.** La prévision à 48 h autour du bateau (Open-Meteo) aux couleurs de Windy : une masse d’air en mouvement, en fins filets étagés, et des risées qui courent sur l’eau. La barre de prévision a un curseur de temps et la courbe du vent et du courant au bateau sur les deux jours ; déplacez-le, et les voiles se règlent, prennent un ris ou changent pour le vent de cette heure. | **Polaire et laylines.** Jusqu’où chaque cap vous mène en 5, 10, 15 et 20 minutes, du plus lent (rouge) au plus rapide (vert), hachuré face au vent ; le meilleur cap vers le waypoint avec le virage à faire, et les laylines avec l’heure du virement. |
| ![L’air autour des voiles : filets ralentis au vent, accélérés sous le vent](docs/screenshots/sails.jpg) | ![La carte de la région avec le vent et la pluie prévus et les sorties enregistrées](docs/screenshots/globe-weather.jpg) |
| **Le vent autour des voiles.** Des filets d’air suivent les deux faces des voiles : ralentis au vent (orange), accélérés sous le vent (vert), puis l’air lent et brassé laissé derrière. Calculé d’après les voiles dessinées et le vent apparent : il change avec le réglage, les ris et l’allure. Calculé, pas mesuré. | **En dézoomant.** Passé l’horizon, la vue 3D se fond dans la carte de la région : le vent prévu en filets, la pluie en cellules, sur quelque deux mille kilomètres et jusqu’à 47 heures, et les sorties enregistrées sur l’écran. Un interrupteur pour chaque. |
| ![Carte marine NOAA sur les fonds aux Narrows, New York](docs/screenshots/chart.jpg) | ![Menu des couches, barre de prévision et cartes des coins](docs/screenshots/layers.jpg) |
| **Cartes.** Dans les eaux américaines, la carte marine officielle de la NOAA (sondes, bouées, feux, tirants d’air des ponts) ; ailleurs OpenStreetMap avec le balisage OpenSeaMap, ou vos propres MBTiles via un fournisseur de cartes Signal K. | **Couches et cartes des coins.** Le menu des couches active ou coupe l’AIS, le vent, les courants, les laylines, la polaire et le balisage sur n’importe quelle base. En plein écran, une carte dans chaque coin du bas — fond, vent, vitesse ou marée, changée d’un tap — avec ses 10 dernières minutes. |
| ![Ciel de nuit : la Lune et Mars au-dessus de l’entrée de La Rochelle, feux des bouées allumés](docs/screenshots/night-sky.jpg) | ![Bouées cardinales au crépuscule, feu allumé](docs/screenshots/seamarks.jpg) |
| **Ciel de nuit.** Les 57 étoiles de navigation et la Polaire, Vénus, Mars, Jupiter, Saturne et la Lune avec sa phase, à leur vraie place d’après votre position et l’heure GPS (à quelques minutes d’arc près) ; les plus brillantes sont nommées. 5 octobre 2026, 2 h 45, au large de La Rochelle. | **Bouées et balises.** Cardinales, latérales, danger isolé, eaux saines et marques spéciales en 3D d’après OpenSeaMap, avec leurs couleurs, leur voyant et leur feu qui clignote à son vrai rythme la nuit, et les balises AIS reçues (les virtuelles en fantôme), aussi sur le radar. Téléchargées une fois, gardées hors-ligne ; désactivables. |

![La Terre vue de l’espace, le jour et la nuit à leur place, avec le bateau](docs/screenshots/globe.jpg)

**Globe.** Plus loin encore, la Terre, avec le jour et la nuit à leur vraie place, le bateau, les autres navires et la route. Faites-la tourner du doigt, zoomez n’importe où, et le bouton bateau vous ramène à bord. La Terre est dans l’application et s’affiche hors-ligne ; les niveaux plus fins demandent une connexion.

La **mer** elle-même est générée à partir du vent réel : hauteur, longueur et direction d’une mer de vent côtière plus une houle, moutons à partir d’environ 7 nœuds, reflet du ciel et soleil à sa vraie place, et votre propre sillage qui suit la route réellement parcourue. Avec une centrale inertielle dans Signal K (par exemple [ocean-imu](https://github.com/bareboat-necessities/ocean-imu)), les vagues prennent la hauteur et la période mesurées, et le bateau roule, tangue et pilonne avec elles. Les voiles sont dessinées d’après le vent apparent avec leur réglage : bandes de creux avec la profondeur et la position du creux maximum, penons au guindant et à la chute, et chariots d’écoute sur leurs rails.

Bateaux : un racer de 10,8 m (par défaut), un catamaran de 14 m et des modèles plus simples, au choix dans les réglages, ou le modèle 3D de votre type de bateau tiré du catalogue [Bomea](https://bomea.app) quand il existe.

---

## Trafic et règles de barre

| | |
|---|---|
| ![À nous de laisser passer un chalutier en pêche](docs/screenshots/colregs.jpg) | ![Un voilier bâbord amures doit s’écarter](docs/screenshots/standon.jpg) |
| **À nous de manœuvrer.** Un navire en pêche croise devant : d’après la règle 18, le voilier s’en écarte. Le bateau et le bandeau passent en rouge orangé, la cible en rouge avec les pointillés vers le point de rapprochement maximal, et le conseil nomme la règle et la manœuvre. | **À lui de manœuvrer.** Un voilier bâbord amures qui se rapproche doit s’écarter (règle 12) : il passe en violet avec la manœuvre attendue de lui. S’il n’agit pas, le conseil de la règle 17 b) apparaît. |
| ![Trafic dense : chalutier, cargo et voiliers, chacun avec son rôle](docs/screenshots/traffic.jpg) | ![Au moteur, un cargo sur tribord : règle 15, venir sur tribord](docs/screenshots/crossing.jpg) |
| **Trafic dense.** Chaque cible porte son rôle et sa règle : le cargo doit s’écarter d’un voilier sous voiles (18), et le voilier au vent sur les mêmes amures aussi (12 a-ii), tous deux en violet ; le chalutier, en rouge, est prioritaire. Quand aucun changement de cap ne dégage tout le monde, le conseil le dit et propose de ralentir. | **Au moteur.** Moteur en route, le voilier est un navire à propulsion mécanique : un cargo sur tribord est prioritaire (règle 15). Le conseil passe sur son arrière (« Éviter : 80° sur tribord ») et la ligne pointillée marque le point de rapprochement maximal. |

**Les règles appliquées par Ocearo**, d’après le statut AIS et le type de chaque cible, et d’après le nôtre (un voilier moteur en route est un navire à propulsion mécanique) :

| Règle | Situation | Qui s’écarte |
|-------|-----------|--------------|
| 13 | Rattrapage — arrivée à plus de 22,5° sur l’arrière du travers | Le navire qui rattrape |
| 18 | Navires de catégories différentes | Moteur ⟶ voilier ⟶ pêche ⟶ capacité de manœuvre restreinte |
| 12 | Deux voiliers | Bâbord amures s’écarte de tribord amures ; mêmes amures, le navire au vent |
| 14 | Routes opposées entre navires à moteur | Les deux viennent sur tribord |
| 15 | Routes qui se croisent entre navires à moteur | Celui qui voit l’autre sur tribord, en passant sur son arrière |
| 17 | Nous sommes privilégiés | Maintenir cap et vitesse ; peut manœuvrer si l’autre ne le fait pas, doit manœuvrer quand l’abordage ne peut plus être évité par la seule manœuvre de l’autre |

Chenaux étroits et dispositifs de séparation du trafic (règles 9–10) ne sont pas modélisés : le conseil est une aide à la veille, jamais une décision. Avec **[ocearo-core](https://github.com/laborima/ocearo-core)** sur le serveur, les mêmes règles sont aussi annoncées à voix haute — *« Danger collision : LE PERTUIS à 0,5 milles, CPA 0,1 milles dans 6 minutes. Navire en pêche, à nous de nous écarter, règle 18. Passez derrière lui, en abattant ou en ralentissant. »* — y compris la règle 19 par visibilité réduite, et le bouton de la couche AIS coupe le bandeau et les conseils avec les cibles.

Les couleurs ont partout le même sens : **rouge** — risque de collision et c’est à nous de manœuvrer ; **violet** — risque de collision et c’est à lui ; **orange** — proche mais sans route de collision ; gris — rien à signaler. CPA et TCPA viennent du cap et de la vitesse des deux navires ; les seuils se règlent dans les réglages. Les cibles AIS sont dessinées par type et longueur (voiliers, catamarans, ferries, cargos, remorqueurs, chalutiers, vedettes SNSM…) et estimées entre deux messages, si bien qu’elles glissent au lieu de sauter.

---

## Sécurité : homme à la mer et mouillage

| | |
|---|---|
| ![Homme à la mer](docs/screenshots/mob.jpg) | ![Veille au mouillage](docs/screenshots/anchor.jpg) |
| **Homme à la mer.** Un bouton (ou toute notification MOB Signal K) déclenche l’alarme : point de chute, position estimée de la personne maintenant d’après courant et dérive, ligne de dérive, relèvement et distance à suivre. | **Veille au mouillage.** Rayon d’alarme et anneau de veille à 80 % centrés sur l’ancre, la ligne de mouillage, et la trace réellement décrite par le bateau : une renverse ou une ancre qui chasse se voient à sa forme bien avant l’alarme. Gardée par [ocearo-core](https://github.com/laborima/ocearo-core), elle survit à un rechargement. |

![Aide au port](docs/screenshots/parking.jpg)

**Aide au port.** Choisissez la place (cul à quai, pointe avant, à couple, coffre) et suivez la trajectoire prévue avec le vent et le courant.

---

## Instruments et systèmes du bord

| | |
|---|---|
| ![Tableau de bord](docs/screenshots/dashboard.jpg) | ![Tableau de bord, thème sombre](docs/screenshots/dashboard-dark.jpg) |
| **Tableau de bord.** Radar AIS, météo, route vers le waypoint, réservoirs… à côté de la vue 3D, en thème jour… | …et en thème sombre, dans l’esprit de l’affichage FSD de Tesla : anthracite, formes claires, accents lumineux. |
| ![Moteur](docs/screenshots/engine.jpg) | ![Énergie](docs/screenshots/energy.jpg) |
| **Moteur.** Régime, heures, températures, pressions, inverseur et alarmes (les 24 notifications moteur NMEA 2000), plus un calendrier d’entretien. | **Énergie.** Batteries, charge et consommation, solaire, et l’état du Raspberry Pi qui fait tourner l’ensemble. |
| ![Journal de bord](docs/screenshots/logbook.jpg) | ![Réglages](docs/screenshots/settings.jpg) |
| **Journal de bord.** Entrées automatiques et manuelles, chronologie, et sorties enregistrées à rejouer dans la vue 3D ou à revoir en traces sur le globe. | **Réglages.** Bateau, unités, langue, thèmes, qualité 3D (dont un profil Raspberry Pi), seuils d’alarme et données hors-ligne. |

![Thème nuit](docs/screenshots/dashboard-night.jpg)

**Thème nuit.** Uniquement du rouge et du rouge orangé, pour préserver la vision de nuit, avec des valeurs plus lumineuses que les libellés pour rester facile à lire. Le thème peut changer tout seul avec le soleil.

---

## Hors-ligne en mer

En mer, internet est rare. Dès qu’il y en a (Wi-Fi du port, 4G), Ocearo garde ce dont il aura besoin :

- Les **tuiles de carte** déjà affichées, les **prévisions de vent** et la **bathymétrie** sont gardées dans le navigateur de l’écran ; *Réglages → Données hors-ligne* télécharge d’un coup la bathymétrie et la prévision sur 5, 10 ou 20 NM autour du bateau.
- Avec **[ocearo-core](https://github.com/laborima/ocearo-core)** sur le serveur, les **relevés SHOM** (modèles numériques de terrain de 5 à 20 m des côtes françaises, données ouvertes) sont téléchargés par le serveur lui-même et partagés avec tous les écrans du bord.
- Les serveurs de tuiles OpenStreetMap interdisent le téléchargement en masse : pour une carte complète hors-ligne, ajoutez des cartes MBTiles au serveur Signal K, qu’Ocearo utilise alors automatiquement.

---

## À bord

L’installation sur laquelle Ocearo est développé : derrière un panneau de la table à cartes, un Raspberry Pi équipé d’une carte MacArthur HAT (interface NMEA 0183 et NMEA 2000) fait tourner Signal K et pilote deux écrans : un grand sur la cloison affiche la vue 3D, un petit écran tactile encastré au-dessus du tableau électrique affiche les instruments KIP. Tablettes et téléphones se connectent au même serveur par le Wi-Fi du bord.

| | |
|---|---|
| ![Le Raspberry Pi et sa carte MacArthur HAT, câblés derrière le panneau de la table à cartes](docs/screenshots/onboard-1.jpg) | ![Les deux écrans de la table à cartes : KIP sur le petit, au-dessus du tableau électrique, Ocearo sur le grand](docs/screenshots/onboard-2.jpg) |
| **Derrière le panneau.** Le Raspberry Pi, sa carte MacArthur HAT et le câblage vers les instruments, à l’abri mais facile d’accès. | **À la table à cartes.** Ocearo sur le grand écran, les instruments KIP sur le petit, encastré au-dessus du tableau électrique et de la VHF. |

![Ocearo sur l’écran de la table à cartes](docs/screenshots/onboard-3.jpg)

*Photos prises avec une version antérieure d’Ocearo.*

---

## Installation

Ocearo UI est une **webapp** Signal K.

1. Sur votre serveur Signal K (≥ 2.x), ouvrez **Appstore → Available**, cherchez **ocearo-ui** et installez-le (ou `npm install ocearo-ui` dans `~/.signalk`).
2. Redémarrez le serveur et ouvrez `http://<serveur-signalk>:3000/ocearo-ui/` sur n’importe quel écran du bord.
3. Recommandé : installez **[ocearo-core](https://github.com/laborima/ocearo-core)** pour le journal de bord, la veille au mouillage, la bathymétrie SHOM, les métriques système et le copilote IA.

Site web : <https://ocearo.leslaborie.org/fr/> · démo en ligne avec des données simulées : <https://ocearo.leslaborie.org/fr/demo/>

### Prérequis Signal K

Ocearo lit des chemins Signal K standard ; quand un chemin manque, son affichage est vide plutôt que faux. Sur un bateau NMEA 2000 typique, ces plugins publient ce qu’il lui faut :

| Plugin | Fournit | Utilisé par |
|--------|---------|-------------|
| [`signalk-derived-data`](https://www.npmjs.com/package/signalk-derived-data) | Vent réel et cap vrai (activer `heading`, `angleTrueWater`, `directionTrue`) | Vent, réglage des voiles, polaires, compas |
| [`@meri-imperiumi/signalk-autostate`](https://www.npmjs.com/package/@meri-imperiumi/signalk-autostate) | `navigation.state` | Affichage des voiles, priorité des alertes |
| [`@signalk/set-system-time`](https://www.npmjs.com/package/@signalk/set-system-time) | Horloge système depuis le GPS | Marées, jour/nuit, journal |
| [`@signalk/signalk-autopilot`](https://www.npmjs.com/package/@signalk/signalk-autopilot) | API pilote Signal K v2 | Vue pilote |
| [`@signalk/tracks-plugin`](https://www.npmjs.com/package/@signalk/tracks-plugin) (facultatif) | Trace du bateau, gardée par le serveur | Sorties et évitage au mouillage, les mêmes sur tous les écrans ; sans lui, ceux enregistrés par chaque écran |
| [`@meri-imperiumi/signalk-history-sqlite`](https://www.npmjs.com/package/@meri-imperiumi/signalk-history-sqlite) (facultatif) | Valeurs passées : vent, profondeur, vitesse, pression | Courbes remplies dès l’ouverture, vent et profondeur dans le rejeu ; sans lui, elles se remplissent au fil du temps |
| [`ocearo-core`](https://github.com/laborima/ocearo-core) | Journal, mouillage, bathymétrie, métriques système, copilote IA | Journal, veille au mouillage, bathymétrie, onglet Raspberry Pi |

Matériel : un Raspberry Pi 4 ou 5 fait tourner sans peine le serveur et un écran ; choisissez la qualité 3D *Raspberry Pi* sur l’écran du Pi. Tout navigateur récent sert d’écran déporté.

---

## Configuration

Tout se règle dans l’application (**Réglages**) : adresse et authentification du serveur Signal K, Mon bateau (dimensions, tirant d’eau et polaire), le bateau dessiné en 3D, unités, langue, thème (manuel ou selon le soleil), qualité 3D, échelle AIS et seuils de collision (CPA, TCPA), et données hors-ligne. Les réglages sont propres à chaque écran ; Mon bateau est partagé entre tous par Ocearo Core.

Pour installer l’application en plein écran sur une tablette ou un téléphone (PWA), servez Signal K en HTTPS sur le réseau du bord : voir [docs/ssl.md](docs/ssl.md) (en anglais).

---

## Développement

```bash
git clone https://github.com/laborima/ocearo-ui.git
cd ocearo-ui
npm install
npm run dev        # http://localhost:3000 — indiquez votre serveur Signal K dans les réglages
npm run lint
npm test
npm run test:alarms  # essais des alarmes dans Chrome, sans internet
npm run test:display # essais de l'affichage dans Chrome : données incomplètes, plusieurs zones, bateaux, unités et écrans
npm run build      # export statique dans out/
```

Pour essayer un build sur un serveur Signal K, liez-le comme webapp : `npm run link` (lien symbolique de `out/` vers `~/.signalk/node_modules/ocearo-ui`), puis redémarrez le serveur.

Technologies : Next.js 16 (export statique), React 19, Three.js avec React Three Fiber, Tailwind CSS 4, i18next. Les bateaux, les voiles et la flotte AIS sont procéduraux (aucun modèle à télécharger) ; les conventions du projet sont dans [AGENTS.md](AGENTS.md).

Les tables de marée pour le hors-ligne sont dans `public/tides/<port>/<MM>_<aaaa>.json`.

---

## Sources de données et crédits

- Cartes © contributeurs [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL) ; balisage © [OpenSeaMap](https://openseamap.org) (CC BY-SA).
- Bathymétrie : modèles numériques de terrain du [SHOM](https://data.shom.fr) (Licence Ouverte Etalab 2.0), servis par ocearo-core ; relief mondial issu des [tuiles Terrarium](https://registry.opendata.aws/terrain-tiles/) d’AWS Open Data (GEBCO, ETOPO, SRTM et autres).
- Globe : [NASA Blue Marble](https://visibleearth.nasa.gov/collection/1484/blue-marble) avec relief ombré et bathymétrie (domaine public), servi par NASA GIBS ; relief de la carte de la région © [EMODnet Bathymetry](https://emodnet.ec.europa.eu/en/bathymetry).
- Prévisions de vent, de pluie et de courant : [Open-Meteo](https://open-meteo.com) (CC BY 4.0).
- Position du soleil : équations du calculateur solaire de la NOAA.

---

## Contribuer

Rapports de bugs, idées et pull requests sont bienvenus — voir les [issues](https://github.com/laborima/ocearo-ui/issues). Les changements sont listés dans le [CHANGELOG](CHANGELOG.md).

**Comment Ocearo est fait.** Par souci de transparence : la plus grande partie du code a été écrite avec des assistants de programmation IA (« vibe coding »). Je suis développeur et plaisancier ; je décide de ce que fait l’application, je relis les changements et je la teste sur mon bateau, mais elle n’est pas écrite ligne à ligne à la main. Les relectures de code sont particulièrement bienvenues.

[![Buy Me A Coffee](https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png)](https://www.buymeacoffee.com/laborima)

## Licence

[Apache 2.0](LICENSE).

## Avertissement de navigation

Ocearo UI améliore la conscience de la situation ; ce **n’est pas un système de navigation ou de sécurité certifié** et il ne doit pas être la seule source d’information de navigation. Recoupez toujours avec les cartes et instruments officiels, veillez et appliquez les règles de barre. Les auteurs déclinent toute responsabilité en cas d’incident lié à son utilisation.
