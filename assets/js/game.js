// Game data
// Column labels
const grammar =
{
	positive: "Does",
	negative: "Doesn't"
};
const people = [
	{
		name: "Miku",
		pronoun: "she"
	}, {
		name: "Kevin",
		pronoun: "he"
	}, {
		name: "Bob",
		pronoun: "he"
	}, {
		name: "Rina",
		pronoun: "she"
	}, {
		name: "Becky",
		pronoun: "she"
	}, {
		name: "Nene",
		pronoun: "she"
	}, {
		name: "Takeru",
		pronoun: "he"
	}
];
// Row labels
const actions = ["play ice hockey", "eat sushi", "sing enka", "like natto", "love Kyary Pamyu Pamyu", "read Harry Potter", "cook dinner every day"];
// Ships
const ships = [
	{
		name: "Aircraft Carrier",
		length: 5
	},
	{
		name: "Battleship",
		length: 4
	},
	{
		name: "Cruiser",
		length: 3
	},
	{
		name: "Submarine",
		length: 3
	},
	{
		name: "Destroyer",
		length: 2
	}];

// Max grid size
const GRID_SIZE = 7;

// Game state variables
let gamePhase = "setup"; // phases are "setup", "ready", "playing", "finished"
let selectedShip = null;
let isVertical = false;

// Board selectors
const boards = document.querySelectorAll(".board");
const shipyard = document.querySelector(".shipyard");
const playerBoard = document.querySelector(".player");
const opponentBoard = document.querySelector(".opponent");
const resetModal = document.getElementById("reset-dialog");
const messageBox = document.querySelector(".message-box");
const messageLog = document.querySelector(".message-log");

// Buttons
const rotateButton = document.querySelector(".button-rotate");
const resetButton = document.querySelector(".button-reset");
const readyButton = document.querySelector(".button-ready");
const confirmButton = document.querySelector(".button-confirm");
const cancelButton = document.querySelector(".button-cancel");
const rotateIcon = rotateButton.querySelector("img");

function setUpButtons() {
	// Toggle ship rotation (horizontal/vertical)
	rotateButton.addEventListener("click", rotateShip);
	// Show reset modal
	resetButton.addEventListener("click", showResetModal);
	// Change game state to "ready"
	readyButton.addEventListener("click", readyState);
}

function setUpModalButtons() {
	// Reset when "Yes" button is clicked
	confirmButton.addEventListener("click", () => { resetBoard(); resetModal.close() });
	// Don't reset when "No" button is clicked
	cancelButton.addEventListener("click", () => { resetModal.close() });
	// Close when clicking outside the modal box
	resetModal.addEventListener("click", function (e) { if (e.target === resetModal) { resetModal.close(); } });
}

// Construct game board
function buildBoard(board) {

	for (let row = 0; row <= GRID_SIZE; row++) {
		for (let col = 0; col <= GRID_SIZE; col++) {
			const div = document.createElement("div");

			if (row == 0 || col == 0) {
				if (col > 0 && row == 0) {
					div.classList.add("label-col");
					div.textContent = grammar.positive + "\n" + people[col - 1].name;
				} else if (row > 0 && col == 0) {
					div.classList.add("label-row");
					div.textContent = "... " + actions[row - 1] + "?";
				} else {
					div.classList.add("table-corner");
					div.textContent = "";
				}
			} else {
				div.classList.add("cell");
				div.dataset.row = row;
				div.dataset.col = col;

				if (board.classList.contains("player")) {
					div.addEventListener("click", selectPlayerCell);
				} else if (board.classList.contains("opponent")) {
					div.addEventListener("click", selectOpponentCell)
				}
			}
			board.append(div);
		}
	}
}

// Mark player's ship locations and shots fired by opponent
function selectPlayerCell() {
	switch (gamePhase) {
		case "setup":
			if (selectedShip === null) { // If there is no selected ship and the game hasn't started
				const shipIndex = this.dataset.shipIndex;
				if (shipIndex !== undefined) {
					removeShip(shipIndex);
				}
			} else { // If a ship is selected but the game hasn't started
				placeShip(this);
			}
			break;
		case "ready":
			break; // If game state is Ready, do nothing
		case "playing": // If a ship is not selected but the game has started
			receiveShot(this); // Check for a shot on player's ships and place the appropriate hit/miss marker on the player's board
			break;
		case "finished": // If all ships are sunk on one person's board, the game ends
			break;
		default:
			break;
	}
}

// Places the selected ship in the adjacent cells
// For each ship, the length is defined from the `ships` array
// Then the board is checked to make sure there is enough space for the ship
// If so, the ship is drawn on the board
// The ship is then removed from the tray so that it can't be placed again
function placeShip(cell) {
	// Variables that don't change: start row, start column, the board, the ship's length
	const startRow = Number(cell.dataset.row);
	const startCol = Number(cell.dataset.col);
	const shipLength = ships[selectedShip].length;

	// CHECK pass: for each square i of the ship
	//      work out this square's row and column (isVertical decides which one moves)
	//      find its cell on the board
	//      if there's no cell, or it already has a ship: return (nothing drawn)

	for (let i = 0; i < shipLength; i++) {
		const selection = getShipCell(startRow, startCol, i, playerBoard);
		if (selection === null || selection.classList.contains("ship-placed")) {
			return;
		}
	}

	// DRAW pass: for each square i of the ship
	//      work out the row and column the same way
	//      find the cell and add "ship-placed"
	for (let i = 0; i < shipLength; i++) {
		const selection = getShipCell(startRow, startCol, i, playerBoard);
		selection.classList.add("ship-placed");
		selection.dataset.shipIndex = selectedShip;
	}
	markShipUsed();
	updateReadyButton();
}

// Finds the current cell when placing a ship
// Takes the starting column number, starting row number, the current loop's `i`, and the game board's name as arguments
// Checks for rotation so the cells are returned in the correct orientation 
// Returns `selection` as a cell, or null if empty, with the current row and column
function getShipCell(startRow, startCol, i, board) {
	let currentRow = startRow;
	let currentCol = startCol;

	if (isVertical) {
		currentRow = startRow + i;
	} else {
		currentCol = startCol + i;
	}
	const selection = board.querySelector(`[data-row="${currentRow}"][data-col="${currentCol}"]`);

	return selection;
}

// Decide whether or not a hit was successful when a shot is fired
function receiveShot(cell) {
	if (hasPeg(cell)) {
		return;
	}

	const hasShip = cell.classList.contains("ship-placed");
	const shipIndex = cell.dataset.shipIndex;
	const pronoun = people[Number(cell.dataset.col) - 1].pronoun;

	if (!hasShip) {
		setPeg(cell, "miss");
		showMessage("No, " + pronoun + " " + grammar.negative.toLowerCase() + "!");
	} else {
		setPeg(cell, "hit");
		showMessage("Yes, " + pronoun + " " + grammar.positive.toLowerCase() + "!");
		if (isShipSunk(shipIndex)) {
			sinkShip(shipIndex);
			showMessage("You sank my " + ships[shipIndex].name + "!");
			if (allShipsSunk()) {
				endGame();
				showMessage("You sank all my ships!");
			}
		}
	}
}

function showMessage(text) {
	const newLine = document.createElement("p");
	newLine.classList.add("message-line");

	newLine.append(text);
	messageLog.append(newLine);
	messageLog.scrollTo({ top: messageLog.scrollHeight, behavior: "smooth" });
}

// Checks for a hit or miss peg on the current cell
// Returns true or false
function hasPeg(cell) {
	return cell.classList.contains("hit") || cell.classList.contains("miss");
}

// Check to see if all cells of a ship have been hit
function isShipSunk(index) {
	return playerBoard.querySelector(`[data-ship-index="${index}"]:not(.hit)`) === null;
}

// Check to see if all ships have been sunk
function allShipsSunk() {
	return playerBoard.querySelector(".ship-placed:not(.hit)") === null;
}

// Changes the orientation of ships to be placed
// Options are horizontal or vertical 
// Defaults to horizontal
function rotateShip() {
	isVertical = !isVertical;
	shipyard.classList.toggle("vertical", isVertical);
	rotateIcon.classList.toggle("vertical", isVertical);
}

// Deselects the selected ship
// Removes the selected ship from the tray by disabling it
function markShipUsed() {
	const shipUsed = shipyard.querySelector(".ship-selected");
	shipUsed.classList.remove("ship-selected");
	shipUsed.classList.add("ship-used");
	selectedShip = null;
}

// Clear the given cell from the board
// Used by removeShip() to clear all cells of the selected ship
function clearCell(shipPlaced) {
	shipPlaced.classList.remove("ship-placed");
	shipPlaced.removeAttribute("data-ship-index");
}

// Shows a modal asking for reset confirmation
function showResetModal() {
	resetModal.showModal();
}

// Reset the board state
function resetBoard() {
	if (gamePhase === "finished") {
		location.reload();
		return;
	}
	for (let i = 0; i < ships.length; i++) {
		removeShip(i);
	}
}

// Removes the ship with given index from the board
// Calls restoreShip with the given index to return the ship to the tray
function removeShip(index) {
	const allShipsPlaced = playerBoard.querySelectorAll(`[data-ship-index="${index}"]`);
	allShipsPlaced.forEach(clearCell);

	restoreShip(index);
}

// Return ships on the board to the tray
// Call updateReadyButton() to re-enable the Ready button if necessary
function restoreShip(index) {
	const shipUsed = shipyard.querySelector(`[data-ship-index="${index}"]`);
	shipUsed.classList.remove("ship-used");
	updateReadyButton();
}

// Sinks a ship
// Calls forEach() on sinkCell() to sink all cells of a ship
function sinkShip(index) {
	const shipCells = playerBoard.querySelectorAll(`[data-ship-index="${index}"]`);
	shipCells.forEach(sinkCell);
}

// Sinks a single ship cell
// Called by sinkShip() with forEach() to sink an entire ship
function sinkCell(cell) {
	cell.classList.add("sunk");
}

// Checks the existing peg state of a cell
// Calls setPeg() depending on the current state
function selectOpponentCell() {
	if (gamePhase === "playing") {
		const pegClasses = this.classList;

		if (pegClasses.contains("miss")) {
			setPeg(this, "hit");
		}
		else if (pegClasses.contains("hit")) {
			setPeg(this, "");
		} else {
			setPeg(this, "miss");
		}
	}
}

// Removes all pegs
// Then places a "hit" or "miss" peg (or no peg)
// Depending on the current state passed to it
function setPeg(cell, state) {
	const pegClasses = cell.classList;

	pegClasses.remove("hit", "miss");

	if (state !== "") {
		pegClasses.add(state);
	}
}

function updateReadyButton() {
	const hasRemainingShips = shipyard.querySelector(".ship:not(.ship-used)") !== null;
	readyButton.disabled = hasRemainingShips;
}

function readyState() {
	const opponentBoardTitle = document.querySelector(".board-name-opponent");

	shipyard.classList.add("hidden");
	opponentBoard.classList.remove("hidden");
	opponentBoardTitle.textContent = "Opponent's Game Board";
	rotateButton.disabled = true;
	readyButton.disabled = true;
	gamePhase = "ready";
	startGame();
}

function startGame() {
	gamePhase = "playing";
	resetButton.disabled = true;
	resetButton.classList.add("hidden");
	rotateButton.hidden = true;
	readyButton.hidden = true;
	messageBox.classList.remove("hidden");
}

// Draw shipyard
function buildShipyard(shipyard) {
	for (let shipCount = 0; shipCount < ships.length; shipCount++) {
		const shipDiv = document.createElement("div");
		shipDiv.classList.add("ship");
		shipDiv.dataset.shipIndex = shipCount;
		shipDiv.addEventListener("click", selectShip);

		for (let i = 0; i < ships[shipCount].length; i++) {
			const shipSquare = document.createElement("div");

			shipSquare.classList.add("ship-square");
			shipDiv.append(shipSquare);
		}
		shipyard.append(shipDiv);
	}
}

// Toggle ship selection
function selectShip() {
	const prevShip = shipyard.querySelector(".ship-selected");
	if (this.classList.contains("ship-used")) {
		return;
	}

	if (gamePhase === "setup") {
		if (prevShip === null) {
			this.classList.add("ship-selected");
			selectedShip = Number(this.dataset.shipIndex);
		} else {
			prevShip.classList.remove("ship-selected");
			if (prevShip === this) {
				selectedShip = null;
				return;
			}
			this.classList.add("ship-selected");
			selectedShip = Number(this.dataset.shipIndex);
		}
	}
}

// Change to game over state
// Re-enable reset button to allow resetting the game
function endGame() {
	gamePhase = "finished";
	endPhase();
}

function endPhase() {
	resetButton.disabled = false;
	resetButton.classList.remove("hidden");
}

// Draw game boards
boards.forEach(buildBoard);
// Draw ship tray
buildShipyard(shipyard);
// Draw buttons with default settings
setUpButtons();
setUpModalButtons();
// Enable Ready button if all ships have been placed on the board
updateReadyButton();