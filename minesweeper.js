const LEVELS = {
  beginner:     { rows: 9,  cols: 9,  mines: 10 },
  intermediate: { rows: 16, cols: 16, mines: 40 },
  expert:       { rows: 16, cols: 30, mines: 99 },
};

let state = {};

function init(level = 'beginner') {
  const { rows, cols, mines } = LEVELS[level];
  state = {
    level,
    rows,
    cols,
    totalMines: mines,
    minesLeft: mines,
    board: [],
    revealed: [],
    flagged: [],
    started: false,
    over: false,
    won: false,
    timer: 0,
    timerInterval: null,
  };

  for (let r = 0; r < rows; r++) {
    state.board.push(Array(cols).fill(0));
    state.revealed.push(Array(cols).fill(false));
    state.flagged.push(Array(cols).fill(false));
  }

  clearInterval(state.timerInterval);
  document.getElementById('time').textContent = '0';
  document.getElementById('mines-left').textContent = mines;
  document.getElementById('reset-btn').textContent = '🙂';
  document.getElementById('message').classList.add('hidden');

  renderBoard();
}

function placeMines(firstR, firstC) {
  const { rows, cols, totalMines } = state;
  const safe = new Set();
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      const nr = firstR + dr, nc = firstC + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols)
        safe.add(nr * cols + nc);
    }

  let placed = 0;
  while (placed < totalMines) {
    const idx = Math.floor(Math.random() * rows * cols);
    if (!safe.has(idx) && state.board[Math.floor(idx / cols)][idx % cols] !== -1) {
      state.board[Math.floor(idx / cols)][idx % cols] = -1;
      placed++;
    }
  }

  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      if (state.board[r][c] !== -1)
        state.board[r][c] = countAdjacentMines(r, c);
}

function countAdjacentMines(r, c) {
  let count = 0;
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < state.rows && nc >= 0 && nc < state.cols)
        if (state.board[nr][nc] === -1) count++;
    }
  return count;
}

function reveal(r, c) {
  if (state.over || state.revealed[r][c] || state.flagged[r][c]) return;

  if (!state.started) {
    state.started = true;
    placeMines(r, c);
    state.timerInterval = setInterval(() => {
      state.timer++;
      document.getElementById('time').textContent = state.timer;
    }, 1000);
  }

  if (state.board[r][c] === -1) {
    state.revealed[r][c] = true;
    gameOver(r, c);
    return;
  }

  floodReveal(r, c);
  checkWin();
  renderBoard();
}

function floodReveal(r, c) {
  if (r < 0 || r >= state.rows || c < 0 || c >= state.cols) return;
  if (state.revealed[r][c] || state.flagged[r][c]) return;
  state.revealed[r][c] = true;
  if (state.board[r][c] === 0)
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++)
        if (dr !== 0 || dc !== 0)
          floodReveal(r + dr, c + dc);
}

function toggleFlag(r, c) {
  if (state.over || state.revealed[r][c]) return;
  state.flagged[r][c] = !state.flagged[r][c];
  state.minesLeft += state.flagged[r][c] ? -1 : 1;
  document.getElementById('mines-left').textContent = state.minesLeft;
  renderBoard();
}

function chordReveal(r, c) {
  if (!state.revealed[r][c] || state.board[r][c] <= 0) return;
  let flagCount = 0;
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < state.rows && nc >= 0 && nc < state.cols)
        if (state.flagged[nr][nc]) flagCount++;
    }
  if (flagCount === state.board[r][c])
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < state.rows && nc >= 0 && nc < state.cols)
          if (!state.flagged[nr][nc] && !state.revealed[nr][nc])
            reveal(nr, nc);
      }
}

function gameOver(explodedR, explodedC) {
  state.over = true;
  clearInterval(state.timerInterval);
  document.getElementById('reset-btn').textContent = '😵';

  for (let r = 0; r < state.rows; r++)
    for (let c = 0; c < state.cols; c++)
      if (state.board[r][c] === -1) state.revealed[r][c] = true;

  renderBoard(explodedR, explodedC);
  showMessage('💥 게임 오버!');
}

function checkWin() {
  const { rows, cols, totalMines } = state;
  let revealedCount = 0;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      if (state.revealed[r][c]) revealedCount++;

  if (revealedCount === rows * cols - totalMines) {
    state.over = true;
    state.won = true;
    clearInterval(state.timerInterval);
    document.getElementById('reset-btn').textContent = '😎';
    showMessage(`🎉 클리어! (${state.timer}초)`);
  }
}

function showMessage(text) {
  document.getElementById('message-text').textContent = text;
  document.getElementById('message').classList.remove('hidden');
}

function renderBoard(explodedR = -1, explodedC = -1) {
  const board = document.getElementById('board');
  board.style.gridTemplateColumns = `repeat(${state.cols}, 32px)`;
  board.innerHTML = '';

  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c < state.cols; c++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.r = r;
      cell.dataset.c = c;

      if (state.flagged[r][c] && !state.revealed[r][c]) {
        cell.classList.add('flagged');
        cell.textContent = '🚩';
      } else if (!state.revealed[r][c]) {
        cell.classList.add('hidden');
      } else if (state.board[r][c] === -1) {
        if (r === explodedR && c === explodedC) {
          cell.classList.add('mine-exploded');
          cell.textContent = '💥';
        } else {
          cell.classList.add('mine-revealed');
          cell.textContent = '💣';
        }
      } else {
        cell.classList.add('revealed');
        if (state.board[r][c] > 0) {
          cell.textContent = state.board[r][c];
          cell.classList.add(`n${state.board[r][c]}`);
        }
      }

      cell.addEventListener('click', () => {
        if (state.revealed[r][c]) chordReveal(r, c);
        else reveal(r, c);
      });
      cell.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        toggleFlag(r, c);
      });

      board.appendChild(cell);
    }
  }
}

// Controls
document.querySelectorAll('.diff-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    init(btn.dataset.level);
  });
});

document.getElementById('reset-btn').addEventListener('click', () => init(state.level));
document.getElementById('message-btn').addEventListener('click', () => init(state.level));

init();
