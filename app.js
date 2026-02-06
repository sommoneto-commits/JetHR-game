/* KILL BUREAUCRACY — Jet HR Onboarding Game
   Vanilla JS, no dependencies. localStorage persistence. */

(function () {
  'use strict';

  // ── Character data ──
  var CHARACTERS = {
    account:    { emoji: '🚀', title: 'ACCOUNT',            power: 'ACCELERATE' },
    payroll:    { emoji: '⚙️', title: 'PAYROLL SPECIALIST',  power: 'AUTOMATE' },
    onboarding: { emoji: '🤝', title: 'ONBOARDING MANAGER', power: 'CONNECT' },
    sales:      { emoji: '💪', title: 'SALES',              power: 'CLOSE' },
    developer:  { emoji: '🔗', title: 'SOFTWARE DEVELOPER', power: 'INTEGRATE' },
    designer:   { emoji: '✨', title: 'PRODUCT DESIGNER',   power: 'SIMPLIFY' }
  };

  // ── Quiz answers (Game 1) ──
  var QUIZ_ANSWERS = ['SI', 'NO', 'NO', 'NO', 'SI'];

  // ── State ──
  var state = {
    currentPage: 'welcome',
    playerName: '',
    character: null,
    scores: { game1: 0, game2: 0, game3: 0 },
    totalPoints: 0,
    saved: false
  };

  // ── DOM helpers ──
  function $(sel) { return document.querySelector(sel); }
  function $$(sel) { return document.querySelectorAll(sel); }

  var pages = {
    welcome:         $('#page-welcome'),
    character:       $('#page-character'),
    'game1-intro':   $('#page-game1-intro'),
    game1:           $('#page-game1'),
    'game1-results': $('#page-game1-results'),
    'game2-intro':   $('#page-game2-intro'),
    game2:           $('#page-game2'),
    'game2-results': $('#page-game2-results'),
    'game3-intro':   $('#page-game3-intro'),
    game3:           $('#page-game3'),
    results:         $('#page-results')
  };

  // ══════════════════════════════════════
  // NAVIGATION
  // ══════════════════════════════════════
  function goTo(pageId) {
    // Stop any running game timers when leaving
    stopGame1Timer();
    stopGame2Timer();
    if (state.currentPage === 'game3' && pageId !== 'game3') {
      game3Running = false;
    }

    Object.values(pages).forEach(function (p) { p.classList.remove('active'); });
    var target = pages[pageId];
    if (target) {
      target.classList.add('active');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    state.currentPage = pageId;

    var showTopbar = pageId !== 'welcome' && pageId !== 'character';
    $('#topbar').classList.toggle('hidden', !showTopbar);

    saveState();
  }

  function updateTopbar() {
    if (state.playerName) {
      $('#topbar-name').textContent = state.playerName;
    }
    if (state.character) {
      var c = CHARACTERS[state.character];
      $('#topbar-char').textContent = c.emoji + ' ' + c.power;
    }
    var ptsEl = $('#topbar-points');
    if (ptsEl) {
      var valEl = ptsEl.querySelector('.topbar-points-value');
      if (valEl) valEl.textContent = state.totalPoints;
      else ptsEl.textContent = state.totalPoints + ' PTS';
    }
  }

  // ══════════════════════════════════════
  // PERSISTENCE
  // ══════════════════════════════════════
  function saveState() {
    try {
      localStorage.setItem('jethr_state', JSON.stringify(state));
    } catch (e) { /* quota exceeded, ignore */ }
  }

  function loadState() {
    try {
      var raw = localStorage.getItem('jethr_state');
      if (raw) {
        var saved = JSON.parse(raw);
        Object.assign(state, saved);
        return true;
      }
    } catch (e) { /* ignore */ }
    return false;
  }

  // ══════════════════════════════════════
  // LEADERBOARD
  // ══════════════════════════════════════
  var SEED_ENTRY = { name: 'Alice Chiello', character: 'account', points: 180, date: '2025-01-15' };

  function getLeaderboard() {
    try {
      var raw = localStorage.getItem('jethr_leaderboard');
      if (raw) return JSON.parse(raw);
    } catch (e) { /* ignore */ }
    return [Object.assign({}, SEED_ENTRY)];
  }

  function saveLeaderboard(lb) {
    localStorage.setItem('jethr_leaderboard', JSON.stringify(lb));
  }

  function addToLeaderboard(entry) {
    var lb = getLeaderboard();
    lb.push(entry);
    lb.sort(function (a, b) { return b.points - a.points; });
    var top10 = lb.slice(0, 10);
    saveLeaderboard(top10);
    return top10;
  }

  function renderLeaderboard(tbodyId, highlightName) {
    var lb = getLeaderboard();
    var tbody = document.getElementById(tbodyId);
    tbody.innerHTML = '';
    lb.forEach(function (entry, i) {
      var c = CHARACTERS[entry.character] || { emoji: '?', title: entry.character, power: '?' };
      var tr = document.createElement('tr');
      if (entry.name === highlightName) tr.classList.add('highlight');
      tr.innerHTML =
        '<td>' + (i + 1) + '</td>' +
        '<td>' + escHtml(entry.name) + '</td>' +
        '<td>' + c.emoji + ' ' + c.title + '</td>' +
        '<td>' + entry.points + '</td>' +
        '<td>' + entry.date + '</td>';
      tbody.appendChild(tr);
    });
  }

  function escHtml(s) {
    var d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }

  // ══════════════════════════════════════
  // WELCOME PAGE
  // ══════════════════════════════════════
  $('#btn-start').addEventListener('click', function () {
    goTo('character');
  });

  // ══════════════════════════════════════
  // CHARACTER SELECT
  // ══════════════════════════════════════
  var charCards = $$('.char-card');
  var nameInput = $('#player-name');
  var startMissionBtn = $('#btn-start-mission');

  function updateMissionBtn() {
    var hasName = nameInput.value.trim().length > 0;
    var hasChar = state.character !== null;
    startMissionBtn.disabled = !(hasName && hasChar);
  }

  charCards.forEach(function (card) {
    card.addEventListener('click', function () {
      charCards.forEach(function (c) { c.classList.remove('selected'); });
      card.classList.add('selected');
      state.character = card.dataset.char;
      updateMissionBtn();
    });
  });

  nameInput.addEventListener('input', function () {
    state.playerName = nameInput.value.trim();
    updateMissionBtn();
  });

  startMissionBtn.addEventListener('click', function () {
    if (!state.playerName || !state.character) return;
    updateTopbar();
    goTo('game1-intro');
  });

  // ══════════════════════════════════════
  // GAME 1: SPOT THE BUREAUCRACY
  // ══════════════════════════════════════
  var game1Timer = null;
  var game1Seconds = 0;

  function startGame1Timer() {
    stopGame1Timer();
    game1Seconds = 0;
    updateGame1TimerDisplay();
    game1Timer = setInterval(function () {
      game1Seconds++;
      updateGame1TimerDisplay();
    }, 1000);
  }

  function stopGame1Timer() {
    if (game1Timer) {
      clearInterval(game1Timer);
      game1Timer = null;
    }
  }

  function updateGame1TimerDisplay() {
    var m = String(Math.floor(game1Seconds / 60)).padStart(2, '0');
    var s = String(game1Seconds % 60).padStart(2, '0');
    $('#game1-timer').textContent = m + ':' + s;
  }

  $('#btn-game1-start').addEventListener('click', function () {
    goTo('game1');
    $('#game1-form').reset();
    startGame1Timer();
  });

  $('#game1-form').addEventListener('submit', function (e) {
    e.preventDefault();
    // Validate all answered
    for (var i = 1; i <= 5; i++) {
      if (!document.querySelector('input[name="q' + i + '"]:checked')) {
        alert('Rispondi a tutte le domande!');
        return;
      }
    }
    stopGame1Timer();

    var correct = 0;
    for (var j = 1; j <= 5; j++) {
      var val = document.querySelector('input[name="q' + j + '"]:checked').value;
      if (val === QUIZ_ANSWERS[j - 1]) correct++;
    }

    var basePoints = correct * 10;
    var speedBonus = 0;
    if (game1Seconds < 60) {
      speedBonus = Math.min(Math.floor((60 - game1Seconds) / 5) * 5, 20);
    }
    var total = basePoints + speedBonus;

    state.scores.game1 = total;
    state.totalPoints = state.scores.game1 + state.scores.game2 + state.scores.game3;
    updateTopbar();

    $('#game1-recap').innerHTML =
      '<div class="recap-row"><span>Risposte corrette</span><span>' + correct + ' / 5</span></div>' +
      '<div class="recap-row"><span>Punti base</span><span>' + basePoints + '</span></div>' +
      '<div class="recap-row"><span>Tempo</span><span>' + game1Seconds + 's</span></div>' +
      '<div class="recap-row"><span>Bonus velocità</span><span>+' + speedBonus + '</span></div>' +
      '<div class="recap-row recap-total"><span>TOTALE GAME 1</span><span>' + total + '</span></div>';

    goTo('game1-results');
  });

  $('#btn-game2').addEventListener('click', function () { goTo('game2-intro'); });

  // ══════════════════════════════════════
  // GAME 2: FAST TRACK CHALLENGE
  // ══════════════════════════════════════
  var G2_NODES = [
    { id: 'S', label: 'START',        x: 60,  y: 210 },
    { id: 'A', label: 'Richiesta',    x: 190, y: 80 },
    { id: 'B', label: 'Approvazione', x: 190, y: 210 },
    { id: 'C', label: 'Verifica',     x: 190, y: 340 },
    { id: 'D', label: 'Firma tripla', x: 360, y: 80 },
    { id: 'E', label: 'Review',       x: 360, y: 210 },
    { id: 'F', label: 'Archivio',     x: 360, y: 340 },
    { id: 'G', label: 'Validazione',  x: 510, y: 140 },
    { id: 'H', label: 'Esecuzione',   x: 510, y: 290 },
    { id: 'Z', label: 'END',          x: 640, y: 210 }
  ];

  var G2_EDGES = [
    ['S','A'], ['S','B'], ['S','C'],
    ['A','D'], ['A','E'],
    ['B','E'],
    ['C','F'], ['C','E'],
    ['D','G'],
    ['E','G'], ['E','H'],
    ['F','H'],
    ['G','Z'],
    ['H','Z']
  ];

  // Optimal: 4 edges (5 nodes). S->B->E->G->Z or S->B->E->H->Z
  var OPTIMAL_PATHS = [
    'S,B,E,H,Z',
    'S,B,E,G,Z'
  ];

  var game2SelectedPath = [];
  var game2Timer = null;
  var game2Seconds = 0;

  function nodeById(id) {
    for (var i = 0; i < G2_NODES.length; i++) {
      if (G2_NODES[i].id === id) return G2_NODES[i];
    }
    return null;
  }

  function hasEdge(fromId, toId) {
    for (var i = 0; i < G2_EDGES.length; i++) {
      if (G2_EDGES[i][0] === fromId && G2_EDGES[i][1] === toId) return true;
    }
    return false;
  }

  function isOptimal(path) {
    return OPTIMAL_PATHS.indexOf(path.join(',')) !== -1;
  }

  function isValidComplete(path) {
    if (path.length < 2 || path[0] !== 'S' || path[path.length - 1] !== 'Z') return false;
    for (var i = 0; i < path.length - 1; i++) {
      if (!hasEdge(path[i], path[i + 1])) return false;
    }
    return true;
  }

  function drawGame2() {
    var svg = $('#game2-svg');
    var ns = 'http://www.w3.org/2000/svg';
    svg.innerHTML = '';

    // Edges
    G2_EDGES.forEach(function (edge) {
      var from = nodeById(edge[0]);
      var to = nodeById(edge[1]);
      var line = document.createElementNS(ns, 'line');
      line.setAttribute('x1', from.x);
      line.setAttribute('y1', from.y);
      line.setAttribute('x2', to.x);
      line.setAttribute('y2', to.y);
      line.setAttribute('stroke', '#ccc');
      line.setAttribute('stroke-width', '2');
      line.setAttribute('data-from', edge[0]);
      line.setAttribute('data-to', edge[1]);
      svg.appendChild(line);
    });

    // Highlight selected edges
    for (var i = 0; i < game2SelectedPath.length - 1; i++) {
      var fId = game2SelectedPath[i];
      var tId = game2SelectedPath[i + 1];
      var hl = svg.querySelector('line[data-from="' + fId + '"][data-to="' + tId + '"]');
      if (hl) {
        hl.setAttribute('stroke', '#111');
        hl.setAttribute('stroke-width', '4');
      }
    }

    // Nodes
    G2_NODES.forEach(function (node) {
      var g = document.createElementNS(ns, 'g');
      g.style.cursor = 'pointer';

      var isSel = game2SelectedPath.indexOf(node.id) !== -1;
      var isTerminal = node.id === 'S' || node.id === 'Z';
      var dark = isSel || isTerminal;

      var circle = document.createElementNS(ns, 'circle');
      circle.setAttribute('cx', node.x);
      circle.setAttribute('cy', node.y);
      circle.setAttribute('r', 28);
      circle.setAttribute('fill', dark ? '#111' : '#fff');
      circle.setAttribute('stroke', '#111');
      circle.setAttribute('stroke-width', '2');
      g.appendChild(circle);

      var text = document.createElementNS(ns, 'text');
      text.setAttribute('x', node.x);
      text.setAttribute('y', node.y - 3);
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('font-size', '10');
      text.setAttribute('font-weight', '700');
      text.setAttribute('font-family', 'sans-serif');
      text.setAttribute('fill', dark ? '#fff' : '#111');
      text.textContent = node.label;
      g.appendChild(text);

      // Show A/B labels for START/END
      if (node.id === 'S' || node.id === 'Z') {
        var sub = document.createElementNS(ns, 'text');
        sub.setAttribute('x', node.x);
        sub.setAttribute('y', node.y + 12);
        sub.setAttribute('text-anchor', 'middle');
        sub.setAttribute('font-size', '9');
        sub.setAttribute('fill', '#ccc');
        sub.textContent = node.id === 'S' ? '(A)' : '(B)';
        g.appendChild(sub);
      }

      g.addEventListener('click', function () { handleNodeClick(node.id); });
      svg.appendChild(g);
    });
  }

  function handleNodeClick(nodeId) {
    if (game2SelectedPath.length === 0) {
      if (nodeId !== 'S') {
        showGame2Msg('Devi partire da START!');
        return;
      }
      game2SelectedPath.push('S');
    } else {
      var last = game2SelectedPath[game2SelectedPath.length - 1];
      if (last === 'Z') {
        showGame2Msg('Hai già raggiunto END. Conferma o resetta.');
        return;
      }
      if (!hasEdge(last, nodeId)) {
        showGame2Msg('Non puoi andare a "' + nodeById(nodeId).label + '" da qui!');
        return;
      }
      if (game2SelectedPath.indexOf(nodeId) !== -1) {
        showGame2Msg('Nodo già selezionato!');
        return;
      }
      game2SelectedPath.push(nodeId);
    }
    drawGame2();
    updateGame2PathDisplay();
    $('#btn-game2-confirm').disabled = game2SelectedPath[game2SelectedPath.length - 1] !== 'Z';
  }

  function showGame2Msg(msg) {
    $('#game2-path-display').textContent = msg;
    setTimeout(updateGame2PathDisplay, 1500);
  }

  function updateGame2PathDisplay() {
    if (game2SelectedPath.length === 0) {
      $('#game2-path-display').textContent = 'Percorso: —';
    } else {
      $('#game2-path-display').textContent = 'Percorso: ' +
        game2SelectedPath.map(function (id) { return nodeById(id).label; }).join(' → ');
    }
  }

  function startGame2Timer() {
    stopGame2Timer();
    game2Seconds = 0;
    updateGame2TimerDisplay();
    game2Timer = setInterval(function () {
      game2Seconds++;
      updateGame2TimerDisplay();
    }, 1000);
  }

  function stopGame2Timer() {
    if (game2Timer) {
      clearInterval(game2Timer);
      game2Timer = null;
    }
  }

  function updateGame2TimerDisplay() {
    var m = String(Math.floor(game2Seconds / 60)).padStart(2, '0');
    var s = String(game2Seconds % 60).padStart(2, '0');
    $('#game2-timer').textContent = m + ':' + s;
  }

  $('#btn-game2-start').addEventListener('click', function () {
    game2SelectedPath = [];
    goTo('game2');
    drawGame2();
    updateGame2PathDisplay();
    $('#btn-game2-confirm').disabled = true;
    startGame2Timer();
  });

  $('#btn-game2-reset').addEventListener('click', function () {
    game2SelectedPath = [];
    drawGame2();
    updateGame2PathDisplay();
    $('#btn-game2-confirm').disabled = true;
  });

  $('#btn-game2-confirm').addEventListener('click', function () {
    if (!isValidComplete(game2SelectedPath)) {
      showGame2Msg('Percorso non valido!');
      return;
    }
    stopGame2Timer();

    var opt = isOptimal(game2SelectedPath);
    var pathPts = opt ? 80 : 40;
    var timeBonus = 0;
    if (game2Seconds < 30) timeBonus = 20;
    else if (game2Seconds <= 60) timeBonus = 10;

    var total = pathPts + timeBonus;
    state.scores.game2 = total;
    state.totalPoints = state.scores.game1 + state.scores.game2 + state.scores.game3;
    updateTopbar();

    $('#game2-recap').innerHTML =
      '<div class="recap-row"><span>Percorso</span><span>' + (opt ? 'OTTIMALE' : 'Valido (non ottimale)') + '</span></div>' +
      '<div class="recap-row"><span>Punti percorso</span><span>' + pathPts + '</span></div>' +
      '<div class="recap-row"><span>Tempo</span><span>' + game2Seconds + 's</span></div>' +
      '<div class="recap-row"><span>Bonus velocità</span><span>+' + timeBonus + '</span></div>' +
      '<div class="recap-row recap-total"><span>TOTALE GAME 2</span><span>' + total + '</span></div>';

    goTo('game2-results');
  });

  $('#btn-game3').addEventListener('click', function () { goTo('game3-intro'); });

  // ══════════════════════════════════════
  // GAME 3: JET SPEED ESCAPE (Canvas runner)
  // ══════════════════════════════════════
  var canvas = $('#game3-canvas');
  var ctx = canvas.getContext('2d');

  var CANVAS_W = 800;
  var CANVAS_H = 360;
  var LANE_COUNT = 3;
  var LANE_H = CANVAS_H / LANE_COUNT;
  var GAME3_DURATION = 30;
  var OBSTACLE_SPEED = 220;
  var SPAWN_INTERVAL = 0.85;
  var PLAYER_W = 36;
  var PLAYER_H = 50;
  var OBS_W = 50;
  var OBS_H = 40;
  var HITBOX_SHRINK = 8;

  var game3Running = false;
  var game3AnimFrame = null;
  var game3StartTs = 0;
  var game3LastTs = 0;
  var game3TimeLeft = GAME3_DURATION;
  var game3Attempts = 1;
  var game3HadCollision = false;
  var game3Completed = false;
  var playerLane = 1;
  var obstacles = [];
  var obstacleSpawnAccum = 0;
  var game3ContinueHandler = null; // track for cleanup

  function laneY(lane) {
    return lane * LANE_H + (LANE_H - PLAYER_H) / 2;
  }

  function resetGame3State() {
    playerLane = 1;
    obstacles = [];
    game3TimeLeft = GAME3_DURATION;
    obstacleSpawnAccum = 0;
    game3HadCollision = false;
    game3Completed = false;
    game3StartTs = 0;
    game3LastTs = 0;
    updateGame3HUD();
  }

  function updateGame3HUD() {
    $('#game3-timer').textContent = Math.ceil(game3TimeLeft) + 's';
    $('#game3-attempts').textContent = 'Tentativo ' + game3Attempts;
  }

  function spawnObstacle() {
    obstacles.push({
      x: CANVAS_W + 10,
      lane: Math.floor(Math.random() * LANE_COUNT),
      label: Math.random() > 0.5 ? 'FORM' : '📄'
    });
  }

  function drawGame3Frame() {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Lane dividers
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    ctx.setLineDash([8, 8]);
    for (var i = 1; i < LANE_COUNT; i++) {
      ctx.beginPath();
      ctx.moveTo(0, i * LANE_H);
      ctx.lineTo(CANVAS_W, i * LANE_H);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Player
    var px = 80;
    var py = laneY(playerLane);
    ctx.fillStyle = '#fff';
    ctx.fillRect(px, py, PLAYER_W, PLAYER_H);
    ctx.fillStyle = '#111';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('JET', px + PLAYER_W / 2, py + PLAYER_H / 2);

    // Obstacles
    obstacles.forEach(function (obs) {
      var oy = obs.lane * LANE_H + (LANE_H - OBS_H) / 2;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.strokeRect(obs.x, oy, OBS_W, OBS_H);
      ctx.fillStyle = '#fff';
      ctx.font = obs.label === 'FORM' ? 'bold 12px sans-serif' : '20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(obs.label, obs.x + OBS_W / 2, oy + OBS_H / 2);
    });

    // HUD on canvas
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(Math.ceil(Math.max(0, game3TimeLeft)) + 's', CANVAS_W - 16, 12);
  }

  function checkCollisions() {
    var px = 80;
    var py = laneY(playerLane);
    for (var i = 0; i < obstacles.length; i++) {
      var obs = obstacles[i];
      var oy = obs.lane * LANE_H + (LANE_H - OBS_H) / 2;
      if (
        px + PLAYER_W - HITBOX_SHRINK > obs.x + HITBOX_SHRINK &&
        px + HITBOX_SHRINK < obs.x + OBS_W - HITBOX_SHRINK &&
        py + PLAYER_H - HITBOX_SHRINK > oy + HITBOX_SHRINK &&
        py + HITBOX_SHRINK < oy + OBS_H - HITBOX_SHRINK
      ) {
        return true;
      }
    }
    return false;
  }

  function game3Loop(timestamp) {
    if (!game3Running) return;

    if (game3StartTs === 0) game3StartTs = timestamp;
    var dt = game3LastTs === 0 ? 0.016 : Math.min((timestamp - game3LastTs) / 1000, 0.1);
    game3LastTs = timestamp;

    // Timer based on elapsed since start
    var elapsed = (timestamp - game3StartTs) / 1000;
    game3TimeLeft = Math.max(0, GAME3_DURATION - elapsed);
    updateGame3HUD();

    // Spawn
    obstacleSpawnAccum += dt;
    if (obstacleSpawnAccum >= SPAWN_INTERVAL) {
      obstacleSpawnAccum -= SPAWN_INTERVAL;
      spawnObstacle();
    }

    // Move
    for (var i = 0; i < obstacles.length; i++) {
      obstacles[i].x -= OBSTACLE_SPEED * dt;
    }

    // Cull off-screen
    obstacles = obstacles.filter(function (o) { return o.x + OBS_W > -10; });

    // Collision
    if (checkCollisions()) {
      game3HadCollision = true;
      game3Running = false;
      showGame3Over(false);
      return;
    }

    // Win
    if (game3TimeLeft <= 0) {
      game3Completed = true;
      game3Running = false;
      showGame3Over(true);
      return;
    }

    drawGame3Frame();
    game3AnimFrame = requestAnimationFrame(game3Loop);
  }

  function startGame3() {
    game3Running = true;
    game3StartTs = 0;
    game3LastTs = 0;
    game3AnimFrame = requestAnimationFrame(game3Loop);
  }

  function showGame3Over(won) {
    drawGame3Frame();

    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (won) {
      ctx.fillText('SEI USCITO!', CANVAS_W / 2, CANVAS_H / 2 - 30);
      ctx.font = '16px sans-serif';
      ctx.fillText('Premi qualsiasi tasto per continuare', CANVAS_W / 2, CANVAS_H / 2 + 20);
    } else {
      ctx.fillText('COLPITO!', CANVAS_W / 2, CANVAS_H / 2 - 30);
      ctx.font = '16px sans-serif';
      ctx.fillText('Premi qualsiasi tasto per riprovare', CANVAS_W / 2, CANVAS_H / 2 + 20);
    }

    // Remove any existing continue handler
    removeContinueHandler();

    game3ContinueHandler = function (e) {
      e.preventDefault();
      removeContinueHandler();
      if (won) {
        finishGame3();
      } else {
        game3Attempts++;
        resetGame3State();
        drawGame3Frame();
        setTimeout(startGame3, 300);
      }
    };

    document.addEventListener('keydown', game3ContinueHandler);
    canvas.addEventListener('click', game3ContinueHandler);
  }

  function removeContinueHandler() {
    if (game3ContinueHandler) {
      document.removeEventListener('keydown', game3ContinueHandler);
      canvas.removeEventListener('click', game3ContinueHandler);
      game3ContinueHandler = null;
    }
  }

  function finishGame3() {
    var points = 0;
    if (game3Completed) {
      points = 120;
      if (!game3HadCollision && game3Attempts === 1) {
        points += 30;
      }
    }
    state.scores.game3 = points;
    state.totalPoints = state.scores.game1 + state.scores.game2 + state.scores.game3;
    updateTopbar();
    showFinalResults();
    goTo('results');
  }

  // Lane controls
  function moveLane(dir) {
    if (!game3Running) return;
    if (dir === -1 && playerLane > 0) playerLane--;
    if (dir === 1 && playerLane < LANE_COUNT - 1) playerLane++;
  }

  document.addEventListener('keydown', function (e) {
    if (state.currentPage !== 'game3') return;
    if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); moveLane(-1); }
    if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); moveLane(1); }
  });

  $('#btn-lane-up').addEventListener('click', function (e) { e.preventDefault(); moveLane(-1); });
  $('#btn-lane-down').addEventListener('click', function (e) { e.preventDefault(); moveLane(1); });

  // Touch swipe on canvas
  var touchStartY = 0;
  canvas.addEventListener('touchstart', function (e) {
    touchStartY = e.touches[0].clientY;
  }, { passive: true });
  canvas.addEventListener('touchend', function (e) {
    var diff = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(diff) > 20) moveLane(diff > 0 ? 1 : -1);
  }, { passive: true });

  $('#btn-game3-start').addEventListener('click', function () {
    goTo('game3');
    game3Attempts = 1;
    resetGame3State();
    drawGame3Frame();
    setTimeout(startGame3, 500);
  });

  // ══════════════════════════════════════
  // FINAL RESULTS & LEADERBOARD
  // ══════════════════════════════════════
  function showFinalResults() {
    var c = CHARACTERS[state.character];
    $('#final-results').innerHTML =
      '<div class="result-line"><span>Game 1 — Spot the Bureaucracy</span><span>' + state.scores.game1 + ' pts</span></div>' +
      '<div class="result-line"><span>Game 2 — Fast Track Challenge</span><span>' + state.scores.game2 + ' pts</span></div>' +
      '<div class="result-line"><span>Game 3 — Jet Speed Escape</span><span>' + state.scores.game3 + ' pts</span></div>' +
      '<div class="result-total"><span>TOTALE</span><span>' + state.totalPoints + ' PTS</span></div>' +
      '<div class="result-char">' + c.emoji + ' ' + c.title + ' — Superpower: ' + c.power + '</div>';

    renderLeaderboard('leaderboard-body', state.playerName);
    state.saved = false;
    $('#btn-save-result').disabled = false;
    $('#btn-save-result').textContent = 'SALVA RISULTATO';
  }

  $('#btn-save-result').addEventListener('click', function () {
    if (state.saved) return;
    addToLeaderboard({
      name: state.playerName,
      character: state.character,
      points: state.totalPoints,
      date: new Date().toISOString().split('T')[0]
    });
    state.saved = true;
    saveState();
    renderLeaderboard('leaderboard-body', state.playerName);
    this.disabled = true;
    this.textContent = 'SALVATO ✓';
  });

  $('#btn-reset-leaderboard').addEventListener('click', function () {
    if (confirm('Sei sicuro di voler resettare la leaderboard?')) {
      saveLeaderboard([Object.assign({}, SEED_ENTRY)]);
      renderLeaderboard('leaderboard-body', state.playerName);
    }
  });

  $('#btn-replay').addEventListener('click', function () {
    state.scores = { game1: 0, game2: 0, game3: 0 };
    state.totalPoints = 0;
    state.saved = false;
    updateTopbar();
    goTo('game1-intro');
  });

  // Leaderboard overlay
  $('#topbar-leaderboard-btn').addEventListener('click', function () {
    renderLeaderboard('leaderboard-overlay-body', state.playerName);
    $('#leaderboard-overlay').classList.remove('hidden');
  });

  $('#btn-close-leaderboard').addEventListener('click', function () {
    $('#leaderboard-overlay').classList.add('hidden');
  });

  $('#leaderboard-overlay').addEventListener('click', function (e) {
    if (e.target === this) this.classList.add('hidden');
  });

  // ══════════════════════════════════════
  // INIT — restore state on page load
  // ══════════════════════════════════════
  function init() {
    var hasState = loadState();

    if (hasState && state.playerName) {
      nameInput.value = state.playerName;

      if (state.character) {
        var card = document.querySelector('.char-card[data-char="' + state.character + '"]');
        if (card) card.classList.add('selected');
      }

      updateTopbar();
      updateMissionBtn();

      // Can't resume mid-game, redirect to intro
      var page = state.currentPage;
      if (page === 'game1') page = 'game1-intro';
      if (page === 'game2') page = 'game2-intro';
      if (page === 'game3') page = 'game3-intro';

      var valid = Object.keys(pages);
      if (valid.indexOf(page) !== -1) {
        goTo(page);
      } else {
        goTo('welcome');
      }
    } else {
      goTo('welcome');
    }
  }

  init();

})();
