// Menu principal (accueil, pause) : régulation du réseau. Colonne latérale sobre (titre, pages, Jouer),
// page courante à droite : plan de lignes (Réseau), flotte, bilan et règlement, réglages.
import { BUS_TYPES, BUS_ORDER } from '../bus/BusStats.js';
import { LINES } from '../lines/Lines.js';
import { LEVEL_XP } from '../economy/Economy.js';
import { SPEED_LIMIT } from '../city/grid.js';
import { Q, save } from '../../../../assets/quality.js';

const eur = (v) => `${Math.round(v).toLocaleString('fr-FR')} €`;
const PAGES = [['service', 'Réseau'], ['garage', 'Flotte'], ['carriere', 'Bilan'], ['reglages', 'Réglages']];
// muted palette: lignes lisibles sur fond sombre, sans saturation vive
const TINT = { L1: '#c9a24f', L2: '#6f96bd', L3: '#7aa383', L4: '#9b84b4', L5: '#bd7a66' };
// tracés du plan (unités du viewBox 1000 x 620) : segments horizontaux, verticaux ou à 45°, arrêts répartis sur le tracé
const ROUTE = {
  L1: [[80, 160], [170, 160], [230, 220], [320, 220], [380, 280], [470, 280], [530, 220], [620, 220], [680, 160], [770, 160], [830, 160]],
  L2: [[250, 360], [330, 360], [390, 420], [510, 420], [570, 360], [650, 360], [710, 420], [710, 500], [650, 560], [330, 560], [270, 500], [210, 440], [210, 360], [250, 360]],
  L3: [[60, 470], [150, 470], [210, 530], [300, 530], [360, 590], [450, 590]],
  L4: [[640, 470], [730, 470], [790, 410], [880, 410], [940, 350]],
  L5: [[380, 40], [470, 40], [530, 100], [620, 100], [680, 40], [860, 40], [920, 100]],
};
// n points répartis par longueur d'arc, du premier au dernier point du tracé
function along(pts, n) {
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = len[len.length - 1];
  return Array.from({ length: n }, (_, k) => {
    const t = n > 1 ? (k * total) / (n - 1) : 0;
    let i = 1; while (i < len.length - 1 && len[i] < t) i++;
    const u = (t - len[i - 1]) / (len[i] - len[i - 1] || 1);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u];
  });
}
const seg = (key, opts, cur) => opts.map(([v, n]) => `<button class="${String(cur) === String(v) ? 'on' : ''}" data-act="set:${key}:${v}" aria-pressed="${String(cur) === String(v)}">${n}</button>`).join('');

export class Menu {
  constructor(game) {
    this.g = game; this.open = false; this.tab = 'service'; this.sub = null; this.played = false;
    this.sel = LINES[0].id;
    this.root = document.getElementById('menu');
    this.root.addEventListener('click', (ev) => {
      const t = ev.target.closest('[data-act]');
      if (t) this.act(t.dataset.act);
    });
    document.getElementById('pause')?.addEventListener('click', (ev) => { ev.currentTarget.blur(); this.toggle(); });
  }
  toggle(force) {
    this.open = force ?? !this.open;
    if (!this.open) this.played = true;
    document.body.classList.toggle('home', this.open); // menu ouvert : HUD masqué, barre du site visible
    this.root.style.display = this.open ? 'block' : 'none';
    if (this.open) this.render();
  }
  act(a) {
    const g = this.g, e = g.economy, [cmd, arg, arg2] = a.split(':');
    let err = null;
    if (cmd === 'tab') { this.tab = arg; this.sub = null; }
    else if (cmd === 'sub') this.sub = arg || null;
    else if (cmd === 'sel') this.sel = arg;
    else if (cmd === 'vol') g.audio.setVolume(+arg);
    else if (cmd === 'close') return this.toggle(false);
    else if (cmd === 'line') { g.service.start(arg); this.toggle(false); return; }
    else if (cmd === 'stop') { g.service.end(); }
    else if (cmd === 'buyline') err = e.buyLine(arg);
    else if (cmd === 'buybus') { err = e.buyBus(arg); }
    else if (cmd === 'usebus') { g.switchBus(arg); this.toggle(false); return; }
    else if (cmd === 'set') {
      if (arg === 'shadows' || arg === 'small') Q[arg] = arg2 === '1';
      else if (arg === 'fps30') Q.fps30 = arg2 === '1';
      else Q[arg] = arg2;
      save(); dispatchEvent(new CustomEvent('gamesettings', { detail: { ...Q } }));
    }
    else if (cmd === 'reset' && confirm('Effacer la sauvegarde ?')) { e.reset(); location.reload(); return; }
    if (err) g.toast(err, 'warn');
    this.render();
  }
  // plan : tracés à 45° et horizontaux ; la ligne choisie est épaisse, ses arrêts numérotés 1 à n
  plan() {
    const sel = this.sel, lk = (l) => this.g.economy.level < l.level;
    const lines = LINES.map((l) => {
      const pts = ROUTE[l.id], stn = along(pts, l.stops.length), c = TINT[l.id], on = l.id === sel;
      const line = `<polyline points="${pts.map((p) => p.join(',')).join(' ')}" class="ln${on ? ' cur' : ''}${lk(l) ? ' lock' : ''}" style="--c:${c}" data-act="sel:${l.id}"/>`;
      const hit = `<polyline points="${pts.map((p) => p.join(',')).join(' ')}" class="hit" data-act="sel:${l.id}"/>`;
      const dots = stn.map(([x, y], i) => on
        ? `<g class="stn cur" data-act="sel:${l.id}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15"/><text x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" text-anchor="middle">${i + 1}</text></g>`
        : `<circle class="stn" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" style="--c:${c}" data-act="sel:${l.id}"/>`).join('');
      return `<g class="${on ? 'on' : ''}" style="--c:${c}">${hit}${line}${dots}</g>`;
    }).join('');
    return `<svg class="plan" viewBox="0 0 1000 620" role="img" aria-label="Plan du réseau">${lines}</svg>`;
  }
  servicePage() {
    const g = this.g, e = g.economy, s = g.service;
    const L = LINES.find((l) => l.id === this.sel) || LINES[0];
    const action = s.line === L ? `<button class="btn" data-act="stop">Arrêter le service</button>`
      : e.ownsLine(L.id) ? `<button class="btn" data-act="line:${L.id}">Démarrer la ligne</button>`
      : e.level < L.level ? `<button class="btn" disabled>Niveau ${L.level} requis</button>`
      : `<button class="btn" data-act="buyline:${L.id}">Acheter la ligne · ${eur(L.price)}</button>`;
    const keys = LINES.map((l) => `<li><button class="key${l === L ? ' on' : ''}" data-act="sel:${l.id}" aria-pressed="${l === L}"><i style="background:${TINT[l.id]}"></i>${l.name}${e.level < l.level ? ` · niveau ${l.level}` : ''}</button></li>`).join('');
    return `<header class="page-h"><h2>Réseau</h2><p>Choisis une ligne sur le plan. Les chiffres sont les arrêts, dans l'ordre de passage.</p></header>
      <div class="net">
        <div class="netplan">${this.plan()}</div>
        <aside class="linep" style="--c:${TINT[L.id]}">
          <p class="kicker">Ligne ${L.id.slice(1)}</p>
          <h3>${L.name}</h3>
          <dl><dt>Arrêts</dt><dd>${L.stops.length}</dd><dt>Longueur</dt><dd>${(L.path.length * 100 / 1000).toFixed(1)} km</dd><dt>Course</dt><dd>≈ ${Math.round(L.lapTime / 60)} min</dd><dt>Niveau</dt><dd>${L.level}</dd></dl>
          <ol class="stops">${L.stops.map((x) => `<li>${x.name}</li>`).join('')}</ol>
          ${action}
        </aside>
        <ul class="legend">${keys}</ul>
      </div>`;
  }
  garagePage() {
    const g = this.g, e = g.economy;
    const cards = BUS_ORDER.map((id) => {
      const b = BUS_TYPES[id], own = e.ownsBus(id), lock = e.level < b.level, cur = g.vehicle.id === id;
      const action = cur ? '<button disabled>En service</button>' : own ? `<button class="btn" data-act="usebus:${id}">Utiliser</button>`
        : lock ? `<button disabled>Niveau ${b.level}</button>` : `<button data-act="buybus:${id}">Acheter ${eur(b.price)}</button>`;
      const en = b.electric ? `autonomie ${b.range} km` : `${b.consumption} L/100 km`;
      return `<div class="card"><div class="grow"><b>${b.name}</b>
        <small>${b.seats} places · ${b.length} m · ${b.power} kW · rayon ${b.turnRadius} m · ${en} · ${b.doors} porte${b.doors > 1 ? 's' : ''}</small></div>${action}</div>`;
    }).join('');
    return `<header class="page-h"><h2>Flotte</h2><p>Changer de bus ramène au dépôt et arrête le service en cours.</p></header><div class="cards">${cards}</div>`;
  }
  carrierePage() {
    const e = this.g.economy, d = e.d;
    if (this.sub === 'code') {
      const lim = SPEED_LIMIT;
      return `<header class="page-h"><h2>Règlement et amendes</h2><p>Barème appliqué par le contrôle.</p></header>
        <table class="rules">
          <tr><td>Excès de vitesse</td><td>45 € + 2 € par km/h au-delà de la limite + 10 km/h</td></tr>
          <tr><td>Feu rouge grillé</td><td>135 €</td></tr>
          <tr><td>Stop non marqué</td><td>90 €</td></tr>
          <tr><td>Piéton percuté</td><td>500 €</td></tr>
          <tr><td>Choc violent</td><td>100 € + 25 € par m/s au-delà de 2,5 m/s</td></tr>
          <tr><td>Panne d'énergie</td><td>remorquage 300 €</td></tr>
          <tr><td>Limites</td><td>gare et centre ${lim.gare} km/h · périphérie et commerce ${lim.peripherie} km/h</td></tr>
        </table>
        <p class="sum">Amendes reçues : ${d.fines} · total ${eur(d.finesTotal)}</p>
        <button data-act="sub:">Retour au bilan</button>`;
    }
    return `<header class="page-h"><h2>Bilan</h2><p>Niveau 2 : périphérie et bus électrique · Niveau 3 : zone commerciale et double étage · Niveau 4 : grande ceinture et bus articulé.</p></header>
      <dl class="stats">
        <div><dt>Niveau</dt><dd>${e.level}</dd><small>XP ${d.xp}${e.maxLevel ? '' : ` / ${LEVEL_XP[e.level]}`}</small></div>
        <div><dt>Caisse</dt><dd>${eur(d.money)}</dd></div>
        <div><dt>Courses</dt><dd>${d.runs}</dd><small>${d.stopsDone} arrêts</small></div>
        <div><dt>Voyageurs</dt><dd>${d.pax}</dd></div>
        <div><dt>Amendes</dt><dd>${d.fines}</dd><small>${eur(d.finesTotal)}</small></div>
      </dl>
      <div class="row-btns"><button data-act="sub:code">Règlement et amendes</button><button class="quiet" data-act="reset">Effacer la sauvegarde</button></div>`;
  }
  reglagesPage() {
    const g = this.g;
    return `<header class="page-h"><h2>Réglages</h2><p>Enregistrés sur cet appareil. Le détail des bâtiments change au prochain chargement.</p></header>
      <div class="settings">
        <div class="row"><span>Qualité graphique</span><div class="seg">${seg('mode', [['auto', 'Auto'], ['haut', 'Haute'], ['moyen', 'Moyenne'], ['bas', 'Basse']], Q.mode)}</div></div>
        <div class="row"><span>Ombres</span><div class="seg">${seg('shadows', [[1, 'Oui'], [0, 'Non']], +Q.shadows)}</div></div>
        <div class="row"><span>Portée de vue</span><div class="seg">${seg('dist', [['court', 'Courte'], ['normal', 'Normale'], ['long', 'Longue']], Q.dist)}</div></div>
        <div class="row"><span>Petits détails au loin</span><div class="seg">${seg('small', [[1, 'Oui'], [0, 'Non']], +Q.small)}</div></div>
        <div class="row"><span>Images par seconde</span><div class="seg">${seg('fps30', [[0, '60'], [1, '30']], +Q.fps30)}</div></div>
        <div class="row"><span>Son</span><div class="seg">${[[0, 'Coupé'], [0.5, 'Moyen'], [1, 'Fort']].map(([v, n]) => `<button class="${g.audio.vol === v ? 'on' : ''}" data-act="vol:${v}" aria-pressed="${g.audio.vol === v}">${n}</button>`).join('')}</div></div>
        ${['1', 'sol'].includes(document.documentElement.dataset.guide) ? `<div class="row"><span>Guidage</span><div class="seg">${seg('guide', [['haut', 'Flèche'], ['sol', 'Tracé au sol'], ['both', 'Les deux'], ['none', 'Rien']], Q.guide)}</div></div>` : ''}
      </div>`;
  }
  render() {
    const g = this.g, e = g.economy, d = e.d;
    const page = this.tab === 'service' ? this.servicePage() : this.tab === 'garage' ? this.garagePage()
      : this.tab === 'carriere' ? this.carrierePage() : this.reglagesPage();
    this.root.innerHTML = `<div class="term">
      <aside class="side">
        <div class="sign"><h1>Terminus</h1></div>
        <p class="sub">Régulation du réseau</p>
        <nav class="nav" aria-label="Pages">${PAGES.map(([k, n]) => `<button class="${this.tab === k ? 'on' : ''}" aria-current="${this.tab === k ? 'page' : 'false'}" data-act="tab:${k}">${n}</button>`).join('')}</nav>
        <div class="side-foot">
          <p class="cash">Caisse ${eur(d.money)} · niveau ${e.level}</p>
          <button class="play go" data-act="close">Jouer</button>
          <p class="keys">Échap : menu · C : vue · I : aide</p>
        </div>
      </aside>
      <main class="main">${page}</main>
    </div>`;
  }
}
