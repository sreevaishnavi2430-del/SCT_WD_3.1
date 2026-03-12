// ═══════════════════════════════════════════════════
//  tictactoe.js — SkillCraft Tic-Tac-Toe App
// ═══════════════════════════════════════════════════

// ── WIN CONDITIONS ─────────────────────────────────
const WIN_LINES = [
  [0,1,2], [3,4,5], [6,7,8],  // rows
  [0,3,6], [1,4,7], [2,5,8],  // cols
  [0,4,8], [2,4,6],            // diagonals
];

// Win line SVG coords (center of each cell in a 3x3 grid)
const CELL_CENTERS = [
  [0.5,0.5],[1.5,0.5],[2.5,0.5],
  [0.5,1.5],[1.5,1.5],[2.5,1.5],
  [0.5,2.5],[1.5,2.5],[2.5,2.5],
];

// ── GAME STATE ─────────────────────────────────────
let game = {
  board:      Array(9).fill(null),  // null | 'X' | 'O'
  current:    'X',
  mode:       'pvp',       // 'pvp' | 'pve'
  difficulty: 'hard',
  scores:     { X: 0, O: 0, D: 0 },
  over:       false,
  cpuThinking: false,
};

// ── DOM REFS ───────────────────────────────────────
const screens = {
  mode: document.getElementById('screenMode'),
  game: document.getElementById('screenGame'),
};

const modeEl = {
  btnPvP:   document.getElementById('btnPvP'),
  btnPvE:   document.getElementById('btnPvE'),
  diffRow:  document.getElementById('diffRow'),
  diffBtns: document.querySelectorAll('.diff-btn'),
  btnPlay:  document.getElementById('btnPlay'),
};

const gameEl = {
  nameX:     document.getElementById('nameX'),
  nameO:     document.getElementById('nameO'),
  numX:      document.getElementById('numX'),
  numO:      document.getElementById('numO'),
  numD:      document.getElementById('numD'),
  scoreX:    document.getElementById('scoreX'),
  scoreO:    document.getElementById('scoreO'),
  statusBar: document.getElementById('statusBar'),
  statusInd: document.getElementById('statusIndicator'),
  statusTxt: document.getElementById('statusText'),
  board:     document.getElementById('board'),
  cells:     document.querySelectorAll('.cell'),
  winLineSvg:document.getElementById('winLineSvg'),
  winLine:   document.getElementById('winLine'),
  btnNew:    document.getElementById('btnNew'),
  btnMenu:   document.getElementById('btnMenu'),
};

// ── SCREEN SWITCHER ────────────────────────────────
function showScreen(name) {
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[name].classList.add('active');
}

// ── MODE SELECT LOGIC ──────────────────────────────
let selectedMode = null;

function selectMode(mode) {
  selectedMode     = mode;
  game.mode        = mode;

  modeEl.btnPvP.classList.toggle('selected', mode === 'pvp');
  modeEl.btnPvE.classList.toggle('selected', mode === 'pve');

  modeEl.diffRow.classList.toggle('hidden', mode !== 'pve');
  modeEl.btnPlay.classList.remove('hidden');
}

modeEl.btnPvP.addEventListener('click', () => selectMode('pvp'));
modeEl.btnPvE.addEventListener('click', () => selectMode('pve'));

modeEl.diffBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    modeEl.diffBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    game.difficulty = btn.dataset.diff;
  });
});

modeEl.btnPlay.addEventListener('click', () => {
  if (!selectedMode) return;
  setupNames();
  startNewGame(true);
  showScreen('game');
});

function setupNames() {
  if (game.mode === 'pve') {
    gameEl.nameX.textContent = 'You';
    gameEl.nameO.textContent = 'CPU';
  } else {
    gameEl.nameX.textContent = 'Player X';
    gameEl.nameO.textContent = 'Player O';
  }
}

// ── START / RESET GAME ─────────────────────────────
function startNewGame(resetScores = false) {
  game.board       = Array(9).fill(null);
  game.current     = 'X';
  game.over        = false;
  game.cpuThinking = false;

  if (resetScores) game.scores = { X: 0, O: 0, D: 0 };

  updateScoreUI();
  renderBoard();
  setStatus('turn');
  gameEl.winLineSvg.classList.add('hidden');
}

// ── RENDER BOARD ───────────────────────────────────
function renderBoard() {
  gameEl.cells.forEach((cell, i) => {
    const val = game.board[i];
    cell.textContent = val || '';
    cell.className   = 'cell';
    if (val) {
      cell.classList.add(`${val.toLowerCase()}-cell`, 'taken');
    }
  });
}

// ── CELL HOVER PREVIEW ─────────────────────────────
gameEl.cells.forEach(cell => {
  cell.addEventListener('mouseenter', () => {
    if (game.over || game.cpuThinking) return;
    const i = parseInt(cell.dataset.i);
    if (game.board[i]) return;
    cell.classList.add(`hover-${game.current.toLowerCase()}`);
  });

  cell.addEventListener('mouseleave', () => {
    cell.classList.remove('hover-x', 'hover-o');
  });
});

// ── HANDLE CELL CLICK ──────────────────────────────
gameEl.board.addEventListener('click', (e) => {
  const cell = e.target.closest('.cell');
  if (!cell || game.over || game.cpuThinking) return;

  const i = parseInt(cell.dataset.i);
  if (game.board[i]) return;

  makeMove(i, game.current);

  // If PvE and game not over, trigger CPU
  if (!game.over && game.mode === 'pve' && game.current === 'O') {
    cpuMove();
  }
});

// ── MAKE MOVE ──────────────────────────────────────
function makeMove(index, player) {
  game.board[index] = player;

  const cell = gameEl.cells[index];
  cell.classList.remove('hover-x', 'hover-o');
  cell.textContent = player;
  cell.classList.add(`${player.toLowerCase()}-cell`, 'taken');

  const result = checkWin(game.board);

  if (result.winner) {
    endGame(result.winner, result.line);
  } else if (game.board.every(c => c !== null)) {
    endGame('draw', null);
  } else {
    game.current = game.current === 'X' ? 'O' : 'X';
    setStatus('turn');
  }
}

// ── CHECK WIN ──────────────────────────────────────
function checkWin(board) {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  return { winner: null, line: null };
}

// ── END GAME ───────────────────────────────────────
function endGame(winner, line) {
  game.over = true;

  if (winner === 'draw') {
    game.scores.D++;
    setStatus('draw');
  } else {
    game.scores[winner]++;
    setStatus('win', winner);
    highlightWin(line, winner);
  }

  updateScoreUI();
}

// ── HIGHLIGHT WIN LINE ─────────────────────────────
function highlightWin(line, winner) {
  line.forEach(i => gameEl.cells[i].classList.add('win-cell'));

  // Draw SVG line
  const [a, c] = [line[0], line[2]];
  const [x1, y1] = CELL_CENTERS[a];
  const [x2, y2] = CELL_CENTERS[c];

  const wl = gameEl.winLine;
  wl.setAttribute('x1', x1); wl.setAttribute('y1', y1);
  wl.setAttribute('x2', x2); wl.setAttribute('y2', y2);

  // Stroke color by winner
  wl.style.stroke = winner === 'X' ? 'var(--x-color)' : 'var(--o-color)';

  gameEl.winLineSvg.classList.remove('hidden');

  // Reset animation
  wl.style.animation = 'none';
  void wl.offsetWidth;
  wl.style.animation = '';
}

// ── STATUS ────────────────────────────────────────
function setStatus(type, winner) {
  const bar = gameEl.statusBar;
  bar.className = 'status-bar';

  const isX = game.current === 'X';

  switch (type) {
    case 'turn':
      bar.classList.add(isX ? 'x-turn' : 'o-turn');
      const turnName = game.mode === 'pve' && !isX ? 'CPU' : (isX ? 'X' : 'O');
      gameEl.statusTxt.textContent = game.cpuThinking
        ? 'CPU thinking…'
        : `${turnName}'s turn`;
      gameEl.scoreX.classList.toggle('active-turn', isX);
      gameEl.scoreO.classList.toggle('active-turn', !isX);
      break;

    case 'win':
      bar.classList.add('win');
      const winName = game.mode === 'pve'
        ? (winner === 'X' ? 'You win! 🎉' : 'CPU wins!')
        : `Player ${winner} wins! 🎉`;
      gameEl.statusTxt.textContent = winName;
      gameEl.scoreX.classList.remove('active-turn');
      gameEl.scoreO.classList.remove('active-turn');
      break;

    case 'draw':
      bar.classList.add('draw');
      gameEl.statusTxt.textContent = "It's a draw!";
      gameEl.scoreX.classList.remove('active-turn');
      gameEl.scoreO.classList.remove('active-turn');
      break;
  }
}

// ── UPDATE SCORE UI ───────────────────────────────
function updateScoreUI() {
  gameEl.numX.textContent = game.scores.X;
  gameEl.numO.textContent = game.scores.O;
  gameEl.numD.textContent = game.scores.D;
}

// ══════════════════════════════════════════════════
//  CPU AI — MINIMAX WITH DIFFICULTY LEVELS
// ══════════════════════════════════════════════════

function cpuMove() {
  game.cpuThinking = true;
  setStatus('turn');

  const delay = game.difficulty === 'easy' ? 300 : game.difficulty === 'medium' ? 500 : 600;

  setTimeout(() => {
    const move = getBestMove(game.board, game.difficulty);
    game.cpuThinking = false;
    if (move !== null) makeMove(move, 'O');
  }, delay);
}

function getBestMove(board, difficulty) {
  const empty = board.map((v, i) => v === null ? i : -1).filter(i => i !== -1);
  if (empty.length === 0) return null;

  if (difficulty === 'easy') {
    // 70% random, 30% smart
    if (Math.random() < 0.7) return empty[Math.floor(Math.random() * empty.length)];
  }

  if (difficulty === 'medium') {
    // Block or win if obvious, else random
    const win = findWinMove(board, 'O');
    if (win !== null) return win;
    const block = findWinMove(board, 'X');
    if (block !== null) return block;
    return empty[Math.floor(Math.random() * empty.length)];
  }

  // Hard: full minimax
  return minimax(board, 'O', 0).index;
}

// Find immediate winning move for a player
function findWinMove(board, player) {
  for (const line of WIN_LINES) {
    const vals = line.map(i => board[i]);
    const playerCount = vals.filter(v => v === player).length;
    const emptyCount  = vals.filter(v => v === null).length;
    if (playerCount === 2 && emptyCount === 1) {
      return line[vals.indexOf(null)];
    }
  }
  return null;
}

// Minimax algorithm
function minimax(board, player, depth) {
  const result = checkWin(board);

  if (result.winner === 'O') return { score:  10 - depth };
  if (result.winner === 'X') return { score: -10 + depth };
  if (board.every(c => c !== null)) return { score: 0 };

  const moves = [];
  const empty = board.map((v, i) => v === null ? i : -1).filter(i => i !== -1);

  for (const i of empty) {
    const newBoard = [...board];
    newBoard[i] = player;
    const next = player === 'O' ? 'X' : 'O';
    const score = minimax(newBoard, next, depth + 1).score;
    moves.push({ index: i, score });
  }

  // O maximizes, X minimizes
  moves.sort((a, b) => player === 'O' ? b.score - a.score : a.score - b.score);
  return moves[0];
}

// ── BUTTONS ───────────────────────────────────────
gameEl.btnNew.addEventListener('click', () => startNewGame(false));

gameEl.btnMenu.addEventListener('click', () => {
  showScreen('mode');
  selectedMode = null;
  modeEl.btnPvP.classList.remove('selected');
  modeEl.btnPvE.classList.remove('selected');
  modeEl.diffRow.classList.add('hidden');
  modeEl.btnPlay.classList.add('hidden');
});

// ── KEYBOARD SUPPORT ──────────────────────────────
// Number keys 1–9 map to board positions (numpad layout)
const keyToIndex = { '7':0,'8':1,'9':2,'4':3,'5':4,'6':5,'1':6,'2':7,'3':8 };

document.addEventListener('keydown', (e) => {
  if (screens.game.classList.contains('active')) {
    if (e.key in keyToIndex) {
      if (game.over || game.cpuThinking) return;
      const i = keyToIndex[e.key];
      if (!game.board[i]) {
        makeMove(i, game.current);
        if (!game.over && game.mode === 'pve' && game.current === 'O') cpuMove();
      }
    }
    if (e.key === 'r' || e.key === 'R') startNewGame(false);
  }
});