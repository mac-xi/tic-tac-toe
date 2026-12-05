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
    if (isOnline() && (!isConnected() || player !== mySymbol)) return;
    makeMove(index);
    if (isOnline()) conn.send({ type: "move", index: index });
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

// ---------- Online play (uses the PeerJS library) ----------
const onlinePanel = document.getElementById("online");
const onlineInfo = document.getElementById("onlineInfo");
const codeInput = document.getElementById("code");
const ID_PREFIX = "tictactoe-game-";  // keeps our codes apart from other apps

let peer = null;      // this device
let conn = null;      // the link to the other device
let mySymbol = "X";

function isOnline() {
  return modeSelect.value === "online";
}

function isConnected() {
  return conn !== null && conn.open;
}

function disconnect() {
  const oldPeer = peer;
  peer = null;
  conn = null;
  if (oldPeer) oldPeer.destroy();
}

function showError(error) {
  if (error.type === "peer-unavailable") {
    onlineInfo.textContent = "No game found with that code.";
  } else {
    onlineInfo.textContent = "Connection problem (" + error.type + "). Try again.";
  }
}

// Set up the link once we have the other player
function useConnection(c) {
  conn = c;
  c.on("open", () => {
    resetScores();
    if (mySymbol) {   // the creator tells the friend which symbol is left
      c.send({ type: "start", symbol: mySymbol === "X" ? "O" : "X" });
      onlineInfo.textContent = "Connected! You are " + mySymbol + ".";
    }
  });
  c.on("data", handleMessage);
  c.on("close", () => {
    if (conn !== c) return;
    conn = null;
    onlineInfo.textContent = "Your friend left. Create or join a new game.";
  });
}

// Something arrived from the other player
function handleMessage(message) {
  if (message.type === "start") {
    mySymbol = message.symbol;
    onlineInfo.textContent = "Connected! You are " + mySymbol + ".";
  } else if (message.type === "move") {
    const i = message.index;
    if (!gameOver && player !== mySymbol && board[i] === "") makeMove(i);
  } else if (message.type === "newRound") {
    newRound();
  } else if (message.type === "reset") {
    resetScores();
  }
}

function startPeer(id) {
  if (typeof Peer === "undefined") {
    onlineInfo.textContent = "Online play needs internet. Check it and reload.";
    return false;
  }
  disconnect();
  resetScores();
  peer = id ? new Peer(id) : new Peer();
  peer.on("error", showError);
  return true;
}

// Player 1 creates a game and gets a code
document.getElementById("create").addEventListener("click", () => {
  const code = Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, "X");
  if (!startPeer(ID_PREFIX + code)) return;
  mySymbol = document.getElementById("symbol").value;
  onlineInfo.textContent = "Creating game...";
  peer.on("open", () => {
    onlineInfo.textContent = "Send your friend this code: " + code;
  });
  peer.on("connection", c => {
    if (conn) {                       // game already has two players
      c.on("open", () => c.close());
      return;
    }
    useConnection(c);
  });
});

// Player 2 joins using the code
document.getElementById("join").addEventListener("click", () => {
  const code = codeInput.value.trim().toUpperCase();
  if (!code) {
    onlineInfo.textContent = "Type the code first.";
    return;
  }
  if (!startPeer()) return;
  mySymbol = null;   // the creator will tell us
  onlineInfo.textContent = "Joining...";
  peer.on("open", () => useConnection(peer.connect(ID_PREFIX + code)));
});

// ---------- Buttons ----------
document.getElementById("restart").addEventListener("click", () => {
  newRound();
  if (isOnline() && isConnected()) conn.send({ type: "newRound" });
});

document.getElementById("reset").addEventListener("click", () => {
  resetScores();
  if (isOnline() && isConnected()) conn.send({ type: "reset" });
});

modeSelect.addEventListener("change", () => {
  disconnect();
  onlineInfo.textContent = "";
  onlinePanel.hidden = !isOnline();
  resetScores();
});
