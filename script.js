// Find the parts of the page we need
const cells = document.querySelectorAll(".cell");
const statusText = document.getElementById("status");
const modeSelect = document.getElementById("mode");

// All 8 ways to win (positions 0 to 8)
const winLines = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],  // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8],  // columns
  [0, 4, 8], [2, 4, 6]              // diagonals
];

// Game state
let board = ["", "", "", "", "", "", "", "", ""];
let player = "X";
let gameOver = false;
let computerTimer = null;
const scores = { X: 0, O: 0, Draw: 0 };

// Put X or O in a square, then check the result
function makeMove(index) {
  board[index] = player;
  cells[index].textContent = player;
  if (player === "O") cells[index].classList.add("o");

  const line = winLines.find(l => l.every(i => board[i] === player));

  if (line) {
    line.forEach(i => cells[i].classList.add("win"));
    endGame(player, player + " wins!");
  } else if (!board.includes("")) {
    endGame("Draw", "It's a draw!");
  } else {
    player = player === "X" ? "O" : "X";
    statusText.textContent = player + "'s turn";
  }
}

function endGame(result, message) {
  gameOver = true;
  scores[result]++;
  document.getElementById("score" + result).textContent = scores[result];
  statusText.textContent = message;
}

// Return an empty square that would complete a line for this symbol
function findWinningSquare(symbol) {
  for (let i = 0; i < 9; i++) {
    if (board[i] !== "") continue;
    const wins = winLines.some(line =>
      line.includes(i) && line.every(j => j === i || board[j] === symbol)
    );
    if (wins) return i;
  }
  return null;
}

// Computer: win if possible, else block, else take centre, else random
function computerMove() {
  let move = findWinningSquare("O");
  if (move === null) move = findWinningSquare("X");
  if (move === null && board[4] === "") move = 4;
  if (move === null) {
    const empty = [];
    board.forEach((value, i) => { if (value === "") empty.push(i); });
    move = empty[Math.floor(Math.random() * empty.length)];
  }
  makeMove(move);
}

function isComputerTurn() {
  return modeSelect.value === "computer" && player === "O";
}

// When a player clicks a square
cells.forEach((cell, index) => {
  cell.addEventListener("click", () => {
    if (gameOver || board[index] !== "" || isComputerTurn()) return;
    makeMove(index);
    if (!gameOver && isComputerTurn()) {
      computerTimer = setTimeout(computerMove, 500);
    }
  });
});

function newRound() {
  clearTimeout(computerTimer);
  board = ["", "", "", "", "", "", "", "", ""];
  player = "X";
  gameOver = false;
  cells.forEach(cell => {
    cell.textContent = "";
    cell.classList.remove("o", "win");
  });
  statusText.textContent = "X's turn";
}

function resetScores() {
  for (const key in scores) {
    scores[key] = 0;
    document.getElementById("score" + key).textContent = 0;
  }
  newRound();
}

document.getElementById("restart").addEventListener("click", newRound);
document.getElementById("reset").addEventListener("click", resetScores);
modeSelect.addEventListener("change", resetScores);