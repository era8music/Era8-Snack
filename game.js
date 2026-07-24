const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('bestScore');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlayText = document.getElementById('overlayText');
const startBtn = document.getElementById('startBtn');
const settingsBtn = document.getElementById('settingsBtn');
const backToMenuBtn = document.getElementById('backToMenuBtn');
const pauseBtn = document.getElementById('pauseBtn');
const difficultySelect = document.getElementById('difficultySelect');
const difficultyLabel = document.getElementById('difficultyLabel');
const settingsPanel = document.getElementById('settingsPanel');
const languageSelect = document.getElementById('languageSelect');
const languageLabel = document.getElementById('languageLabel');
const upKeySelect = document.getElementById('upKeySelect');
const downKeySelect = document.getElementById('downKeySelect');
const leftKeySelect = document.getElementById('leftKeySelect');
const rightKeySelect = document.getElementById('rightKeySelect');
const pauseKeySelect = document.getElementById('pauseKeySelect');
const upKeyLabel = document.getElementById('upKeyLabel');
const downKeyLabel = document.getElementById('downKeyLabel');
const leftKeyLabel = document.getElementById('leftKeyLabel');
const rightKeyLabel = document.getElementById('rightKeyLabel');
const pauseKeyLabel = document.getElementById('pauseKeyLabel');
const scoreboardBody = document.getElementById('scoreboardBody');
const padButtons = document.querySelectorAll('[data-dir]');

const TILE = 18;
const GRID_COLS = canvas.width / TILE;
const GRID_ROWS = canvas.height / TILE;
const bestStoreKey = 'era8-snake-best';
const scoreStoreKey = 'era8-snake-top-scores';
const difficultySettings = {
  easy: 185,
  normal: 135,
  hard: 90
};

const defaultKeyBindings = {
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
  pause: 'Escape'
};

const defaultSettings = {
  language: 'fr',
  keyBindings: { ...defaultKeyBindings }
};

const translations = {
  fr: {
    title: 'Era8 Snake',
    intro: 'Votre course commence ici.',
    play: 'Jouer',
    settings: 'Paramètres',
    back: 'Retour',
    difficulty: 'Difficulté',
    language: 'Langue',
    up: 'Haut',
    down: 'Bas',
    left: 'Gauche',
    right: 'Droite',
    pause: 'Pause',
    start: 'Start'
  },
  en: {
    title: 'Era8 Snake',
    intro: 'Your run starts here.',
    play: 'Play',
    settings: 'Settings',
    back: 'Back',
    difficulty: 'Difficulty',
    language: 'Language',
    up: 'Up',
    down: 'Down',
    left: 'Left',
    right: 'Right',
    pause: 'Pause',
    start: 'Start'
  }
};

let bestScore = Number(localStorage.getItem(bestStoreKey) || 0);
bestEl.textContent = bestScore;

function loadTopScores() {
  try {
    const stored = JSON.parse(localStorage.getItem(scoreStoreKey) || '[]');
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

function loadSettings() {
  try {
    const stored = JSON.parse(localStorage.getItem('era8-snake-settings') || '{}');
    return {
      ...defaultSettings,
      ...stored,
      keyBindings: {
        ...defaultSettings.keyBindings,
        ...(stored.keyBindings || {})
      }
    };
  } catch {
    return { ...defaultSettings, keyBindings: { ...defaultSettings.keyBindings } };
  }
}

function saveSettings() {
  localStorage.setItem('era8-snake-settings', JSON.stringify(settings));
}

function normalizeKeyValue(value) {
  return String(value || '').toLowerCase();
}

function getBoundKey(action) {
  return settings.keyBindings[action] || defaultKeyBindings[action];
}

function setLanguageText() {
  const t = translations[settings.language] || translations.fr;
  document.documentElement.lang = settings.language;
  difficultyLabel.textContent = t.difficulty;
  languageLabel.textContent = t.language;
  upKeyLabel.textContent = t.up;
  downKeyLabel.textContent = t.down;
  leftKeyLabel.textContent = t.left;
  rightKeyLabel.textContent = t.right;
  pauseKeyLabel.textContent = t.pause;
  settingsBtn.textContent = t.settings;
  backToMenuBtn.textContent = t.back;
  startBtn.textContent = t.start;
}

let topScores = loadTopScores();

function saveTopScores() {
  localStorage.setItem(scoreStoreKey, JSON.stringify(topScores.slice(0, 5)));
}

function renderScoreboard() {
  scoreboardBody.innerHTML = '';
  if (!topScores.length) {
    const row = document.createElement('tr');
    row.innerHTML = '<td colspan="2">Aucun score enregistré</td>';
    scoreboardBody.appendChild(row);
    return;
  }

  topScores.slice(0, 5).forEach((entry, index) => {
    const row = document.createElement('tr');
    row.innerHTML = `<td>${index + 1}</td><td>${entry}</td>`;
    scoreboardBody.appendChild(row);
  });
}

renderScoreboard();

let state = null;
let lastTime = 0;
let tick = 0;
let moveDelay = difficultySettings.normal;
let touchStart = null;
let gamepadStartWasPressed = false;
let settings = loadSettings();

function createInitialState() {
  return {
    snake: [
      { x: 8, y: 18 },
      { x: 7, y: 18 },
      { x: 6, y: 18 }
    ],
    dir: { x: 1, y: 0 },
    nextDir: { x: 1, y: 0 },
    food: { x: 14, y: 10 },
    score: 0,
    running: false,
    gameOver: false,
    foodBurst: [],
    lastMoveAt: 0,
    paused: false,
    pulse: 0
  };
}

function resetGame() {
  state = createInitialState();
  moveDelay = difficultySettings[difficultySelect.value] || difficultySettings.normal;
  tick = 0;
  scoreEl.textContent = '0';
  overlay.classList.add('hidden');
  overlayTitle.textContent = 'Era8 Snake';
  overlayText.textContent = 'Mange les orbes et grimpe dans le classement local.';
  pauseBtn.textContent = 'Pause';
}

function registerScore(score) {
  if (!score || score <= 0) return;
  topScores.push(String(score));
  topScores = topScores.sort((a, b) => Number(b) - Number(a)).slice(0, 5);
  saveTopScores();
  renderScoreboard();
}

function setOverlay(mode, title, text) {
  overlay.classList.remove('hidden');
  overlayTitle.textContent = title;
  overlayText.textContent = text;
  const t = translations[settings.language] || translations.fr;
  startBtn.textContent = mode === 'play' ? (settings.language === 'en' ? 'Replay' : 'Rejouer') : t.play;
}

function showTitleMenu() {
  settingsPanel.classList.add('hidden');
  const t = translations[settings.language] || translations.fr;
  setOverlay('menu', t.title, t.intro);
}

function showSettingsMenu() {
  settingsPanel.classList.remove('hidden');
  const t = translations[settings.language] || translations.fr;
  setOverlay('menu', t.settings, '');
  overlayText.textContent = t.settings;
}

function togglePause() {
  if (!state || state.gameOver) return;

  if (state.paused) {
    state.paused = false;
    pauseBtn.textContent = 'Pause';
    overlay.classList.add('hidden');
    state.running = true;
    return;
  }

  if (!state.running) return;
  state.paused = true;
  pauseBtn.textContent = 'Reprendre';
  setOverlay('pause', 'Pause', 'Appuie sur reprendre pour continuer.');
}

function placeFood() {
  const freeCells = [];
  for (let y = 0; y < GRID_ROWS; y++) {
    for (let x = 0; x < GRID_COLS; x++) {
      const isBody = state.snake.some(seg => seg.x === x && seg.y === y);
      if (!isBody) freeCells.push({ x, y });
    }
  }
  if (!freeCells.length) {
    state.gameOver = true;
    return;
  }
  state.food = freeCells[Math.floor(Math.random() * freeCells.length)];
}

function growBurst() {
  for (let i = 0; i < 12; i++) {
    state.foodBurst.push({
      x: state.food.x + (Math.random() - 0.5) * 0.5,
      y: state.food.y + (Math.random() - 0.5) * 0.5,
      vx: (Math.random() - 0.5) * 0.12,
      vy: (Math.random() - 0.5) * 0.12,
      life: 1,
      hue: Math.random() > 0.5 ? 180 : 280
    });
  }
}

function updateFoodBurst() {
  state.foodBurst = state.foodBurst.filter(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.life -= 0.03;
    return p.life > 0;
  });
}

function changeDirection(dx, dy) {
  if (!state || state.gameOver) return;
  const isOpposite = state.dir.x === -dx && state.dir.y === -dy;
  if (!state.running) {
    state.running = true;
    state.paused = false;
    overlay.classList.add('hidden');
  }
  if (!isOpposite) {
    state.nextDir = { x: dx, y: dy };
  }
}

function canMove() {
  return state.running && !state.paused && !state.gameOver;
}

function stepGame() {
  if (!canMove()) return;

  state.dir = { ...state.nextDir };
  const head = { ...state.snake[0] };
  head.x += state.dir.x;
  head.y += state.dir.y;

  const wallHit = head.x < 0 || head.y < 0 || head.x >= GRID_COLS || head.y >= GRID_ROWS;
  const selfHit = state.snake.some(seg => seg.x === head.x && seg.y === head.y);

  if (wallHit || selfHit) {
    state.gameOver = true;
    setOverlay('play', 'Partie terminée', 'Rejoue pour battre ton meilleur score.');
    if (state.score > bestScore) {
      bestScore = state.score;
      localStorage.setItem(bestStoreKey, String(bestScore));
      bestEl.textContent = bestScore;
    }
    registerScore(state.score);
    return;
  }

  state.snake.unshift(head);
  const ateFood = head.x === state.food.x && head.y === state.food.y;

  if (ateFood) {
    state.score += 10;
    scoreEl.textContent = state.score;
    growBurst();
    placeFood();
    moveDelay = Math.max(65, moveDelay - 3);
    if (state.score > bestScore) {
      bestScore = state.score;
      localStorage.setItem(bestStoreKey, String(bestScore));
      bestEl.textContent = bestScore;
    }
  } else {
    state.snake.pop();
  }
}

function drawGrid() {
  ctx.save();
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i <= GRID_COLS; i++) {
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.moveTo(i * TILE, 0);
    ctx.lineTo(i * TILE, canvas.height);
    ctx.stroke();
  }

  for (let i = 0; i <= GRID_ROWS; i++) {
    ctx.beginPath();
    ctx.moveTo(0, i * TILE);
    ctx.lineTo(canvas.width, i * TILE);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFood() {
  const pulse = 1 + Math.sin(performance.now() / 150) * 0.1;
  const radius = TILE * 0.38 * pulse;

  ctx.save();
  ctx.shadowBlur = 18;
  ctx.shadowColor = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(state.food.x * TILE + TILE / 2, state.food.y * TILE + TILE / 2, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSnake() {
  state.snake.forEach((seg, index) => {
    const x = seg.x * TILE + 3;
    const y = seg.y * TILE + 3;
    const w = TILE - 6;
    const h = TILE - 6;

    ctx.save();
    ctx.shadowBlur = 12;
    ctx.shadowColor = index === 0 ? '#ffffff' : '#d9d9d9';
    ctx.fillStyle = index === 0 ? '#ffffff' : '#d9d9d9';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();

    if (index === 0) {
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(x + TILE * 0.35, y + TILE * 0.35, 3, 0, Math.PI * 2);
      ctx.arc(x + TILE * 0.65, y + TILE * 0.35, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}

function drawBurst() {
  state.foodBurst.forEach(p => {
    ctx.save();
    ctx.globalAlpha = p.life;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc((state.food.x + p.x) * TILE, (state.food.y + p.y) * TILE, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function draw() {
  if (!state) return;
  drawGrid();
  drawBurst();
  drawFood();
  drawSnake();
}

function loop(ts) {
  if (!state) resetGame();
  const delta = ts - lastTime;
  lastTime = ts;

  if (state.running && !state.gameOver && ts - state.lastMoveAt >= moveDelay) {
    state.lastMoveAt = ts;
    stepGame();
  }

  updateGamepad();
  updateFoodBurst();
  draw();
  requestAnimationFrame(loop);
}

function handleKeyboard(e) {
  const key = normalizeKeyValue(e.key);
  const boundKeys = Object.values(settings.keyBindings).map(normalizeKeyValue);
  if (boundKeys.includes(key)) {
    e.preventDefault();
  }

  if (key === normalizeKeyValue(getBoundKey('up'))) changeDirection(0, -1);
  if (key === normalizeKeyValue(getBoundKey('down'))) changeDirection(0, 1);
  if (key === normalizeKeyValue(getBoundKey('left'))) changeDirection(-1, 0);
  if (key === normalizeKeyValue(getBoundKey('right'))) changeDirection(1, 0);

  if (key === normalizeKeyValue(getBoundKey('pause'))) {
    togglePause();
    return;
  }

  if (key === ' ') {
    if (state?.gameOver) resetGame();
    else if (state?.paused) togglePause();
    else if (state?.running) togglePause();
  }
}

function handleTouchStart(e) {
  if (!state) return;
  const t = e.changedTouches[0];
  touchStart = { x: t.clientX, y: t.clientY };
}

function handleTouchEnd(e) {
  if (!touchStart) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - touchStart.x;
  const dy = t.clientY - touchStart.y;
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  if (Math.max(absX, absY) < 26) return;

  if (absX > absY) changeDirection(dx > 0 ? 1 : -1, 0);
  else changeDirection(0, dy > 0 ? 1 : -1);
}

function updateGamepad() {
  const pads = navigator.getGamepads?.() || [];
  for (const pad of pads) {
    if (!pad) continue;

    const leftX = pad.axes[0];
    const leftY = pad.axes[1];
    const startPressed = pad.buttons[9]?.pressed;

    if (Math.abs(leftX) > 0.5 || Math.abs(leftY) > 0.5) {
      if (Math.abs(leftX) > Math.abs(leftY)) changeDirection(leftX > 0 ? 1 : -1, 0);
      else changeDirection(0, leftY > 0 ? 1 : -1);
    }

    if (pad.buttons[12]?.pressed) changeDirection(0, -1);
    if (pad.buttons[13]?.pressed) changeDirection(0, 1);
    if (pad.buttons[14]?.pressed) changeDirection(-1, 0);
    if (pad.buttons[15]?.pressed) changeDirection(1, 0);

    if (startPressed && !gamepadStartWasPressed) {
      if (overlay.classList.contains('hidden') && state?.running) {
        togglePause();
      } else if (!state?.running || state?.paused) {
        startBtn.click();
      }
    }

    gamepadStartWasPressed = startPressed;
  }
}

padButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    const dir = btn.dataset.dir;
    if (dir === 'up') changeDirection(0, -1);
    if (dir === 'down') changeDirection(0, 1);
    if (dir === 'left') changeDirection(-1, 0);
    if (dir === 'right') changeDirection(1, 0);
  });
});

startBtn.addEventListener('click', () => {
  settingsPanel.classList.add('hidden');
  if (state?.paused) {
    togglePause();
    return;
  }

  resetGame();
  state.running = true;
});

settingsBtn.addEventListener('click', () => {
  showSettingsMenu();
});

backToMenuBtn.addEventListener('click', () => {
  showTitleMenu();
});

languageSelect.addEventListener('change', () => {
  settings.language = languageSelect.value;
  saveSettings();
  setLanguageText();
  showTitleMenu();
});

const keySelects = [
  { select: upKeySelect, action: 'up' },
  { select: downKeySelect, action: 'down' },
  { select: leftKeySelect, action: 'left' },
  { select: rightKeySelect, action: 'right' },
  { select: pauseKeySelect, action: 'pause' }
];

keySelects.forEach(({ select, action }) => {
  select.addEventListener('change', () => {
    settings.keyBindings[action] = select.value;
    saveSettings();
  });
});

pauseBtn.addEventListener('click', togglePause);

difficultySelect.addEventListener('change', () => {
  moveDelay = difficultySettings[difficultySelect.value] || difficultySettings.normal;
});

window.addEventListener('keydown', handleKeyboard);
canvas.addEventListener('touchstart', handleTouchStart, { passive: true });
canvas.addEventListener('touchend', handleTouchEnd, { passive: true });

setLanguageText();
languageSelect.value = settings.language;
upKeySelect.value = getBoundKey('up');
downKeySelect.value = getBoundKey('down');
leftKeySelect.value = getBoundKey('left');
rightKeySelect.value = getBoundKey('right');
pauseKeySelect.value = getBoundKey('pause');
resetGame();
showTitleMenu();
requestAnimationFrame(loop);
