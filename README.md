# Terminus

Ancien nom : Bus City Simulator. Dossier et clés de sauvegarde inchangés.

Simulateur de conducteur de bus dans une ville en grille (10 x 10 carrefours) : on prend des passagers aux arrêts de lignes, on respecte le code de la route, on gagne de l'argent et de l'XP, et on agrandit sa flotte et son réseau.

Three.js seul (copie locale dans `lib/`, r186), aucun npm. La ville est générée par code ; bus, voitures du trafic et piétons sont de vrais modèles .glb.

## Ce qu'on y fait

- **Lignes de bus** : 5 lignes (Gare - Centre, Circulaire Centre, Périphérie Nord-Ouest, Zone commerciale, Grande ceinture). Chacune s'achète et se débloque par niveau. On s'arrête aux arrêts, on ouvre les portes (O), on embarque et débarque les passagers ; la rampe PMR (R) sert pour les personnes à mobilité réduite.
- **Flotte** : minibus, bus standard, bus électrique (batterie à gérer), double étage et bus articulé, chacun avec ses dimensions et son comportement.
- **Code de la route** : limites de vitesse par zone, feux tricolores, stops, piétons qui traversent. Excès de vitesse, feu rouge grillé, stop non marqué ou accrochage = **amendes**.
- **Événements aléatoires** en service : passager PMR, embouteillage, déviation (rues barrées), panne moteur.
- **Trafic et piétons** animés, foule aux arrêts, heure qui avance (jour et nuit).
- **Économie** : le billet rapporte de l'argent, le service de l'XP ; niveaux 1 à 5 ; achats de bus et de lignes ; sauvegarde `localStorage`.
- **Vues** : externe, cabine, passagers. Mini-carte et carte (M). Manette supportée.

## Lancer

Les modules ES exigent un serveur HTTP (le double-clic sur `index.html` ne marche pas) :

```
npx --yes http-server . -p 5180 -c-1 -o
```

puis http://localhost:5180/loisirs/bus-city-simulator/

## Touches

Z S Q D (ou flèches) conduire · Espace frein à main · H klaxon · L phares · A / E clignotants · O portes · R rampe PMR · N sauter l'arrêt · C vue (externe / cabine / passagers) · M carte · Tab menu · I aide. Debug : `window.game` dans la console.

## Arborescence

```
src/bus         physique, stats, modèle, véhicule
src/city        grille, carrefours, feux, collisions
src/lines       lignes et service (arrêts, passagers)
src/traffic     voitures, piétons
src/passengers  foule aux arrêts
src/economy     argent, XP, achats ; code de la route et amendes
src/events      événements aléatoires
src/ui          HUD, menu, mini-carte
src/audio  src/camera.js  src/input.js  src/main.js
game.js         bundle esbuild de src/ (seule exception du site à la règle « sans build »)
```

## Fiche technique

Résumé de ce que fait le code, tenu à jour à chaque modification : le lire suffit pour vérifier une information sans relire tout le jeu.

- **Build** : seul jeu avec build. Après toute modification de `src/`, reconstruire `game.js` : `npx esbuild src/main.js --bundle --minify --format=iife --alias:three=./lib/three.module.js --outfile=game.js`.
- **Bus** : `assets/models/town-bus.glb` (`src/bus/Vehicle.js`) ; trafic `npc/*.glb` (`src/traffic/Kits.js`) ; piétons et voyageurs `proportional_low_poly_man__free_download.glb`.
- **Caméras (C, `src/camera.js`)** : Vue externe, Cabine conducteur, Intérieur passagers.
- **Sauvegarde** : `busCitySimulator.save.v1`.
- **DA passe 2 (2026-12-02, régulation du réseau)** : sobre, une police de texte (IBM Plex Sans) et une de chiffres (IBM Plex Mono), un accent ambre (titre, ligne choisie, bouton Jouer). Menu : colonne latérale (`.side` : titre « Terminus » dans une girouette, pages Réseau / Flotte / Bilan / Réglages, bouton `.play` « Jouer ») et page à droite (`.main`). Réseau : plan à 45° et horizontal (`ROUTE` et `plan()` dans `Menu.js`), arrêts numérotés de la ligne choisie, fiche de ligne et liste des arrêts. Règlement et amendes : sous-page du Bilan (`sub:code`). HUD : girouette en haut (`#topbar`), prochain arrêt, caisse (`#side`), pupitre à trois cases (`#speedbox`) ; les voyants non utilisés sont `hidden`. Menu ouvert : HUD masqué (classe `body.home`), jeu visible en fond. Chargement : titre dans une girouette (`style.css`, `.gl-head`).
- Pages du menu : `window.game.menu.act('tab:service|garage|carriere|reglages')`, puis `window.game.menu.toggle(true)`. Règlement : `window.game.menu.act('tab:carriere')` puis `window.game.menu.act('sub:code')`.
- Son : clé `busCitySimulator.volume.v1`.
- Pause : `#pause` (ou Échap / Tab). Bouton de départ : `#menu .play` (« Jouer »).
- Ancien nom : « Bus City Simulator » (passe 1 et 2). Le nom du dossier, les clés localStorage et les ids sont inchangés.
- Retiré de l'habillage commun : `data-menu` (le bloc de présentation commun), boussole et carte (`data-hk-skip="map compass pause"`), classes `hk-*`.

## Crédits des modèles 3D

Véhicules réels sous licence CC-BY (Sketchfab) : auteurs et licences dans `assets/models/CREDITS.md`.
