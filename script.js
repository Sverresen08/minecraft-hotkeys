const setupScreen = document.querySelector("#setup-screen");
const gameScreen = document.querySelector("#game-screen");
const mappingGrid = document.querySelector("#mapping-grid");
const setupError = document.querySelector("#setup-error");
const startButton = document.querySelector("#start-button");
const editButton = document.querySelector("#edit-button");
const numberDisplay = document.querySelector("#number-display");
const gameStatus = document.querySelector("#game-status");

const defaultMappings = {
  1: "KeyQ",
  2: "KeyW",
  3: "KeyE",
  4: "KeyR",
  5: "KeyT",
  6: "KeyY",
  7: "KeyU",
  8: "KeyI",
  9: "KeyO",
};

let mappings = loadMappings();
let currentNumber = null;
let acceptingInput = false;
let activeAssignmentNumber = null;
let transitionTimer = null;
let gameStartTimer = null;
let suppressButtonClick = null;

function isKeyboardCode(code) {
  return (
    typeof code === "string" &&
    (code.startsWith("Key") ||
      code.startsWith("Digit") ||
      code.startsWith("Numpad") ||
      code.startsWith("Mouse") ||
      [
        "CapsLock",
        "ShiftLeft",
        "ShiftRight",
        "ControlLeft",
        "ControlRight",
        "AltLeft",
        "AltRight",
        "MetaLeft",
        "MetaRight",
        "Space",
        "Enter",
        "Backspace",
        "Tab",
        "Escape",
      ].includes(code))
  );
}

function loadMappings() {
  try {
    const saved = JSON.parse(localStorage.getItem("minecraftHotkeysMappings"));
    const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    if (
      saved &&
      numbers.every((number) => isKeyboardCode(saved[number]))
    ) {
      return Object.fromEntries(numbers.map((number) => [number, saved[number]]));
    }
  } catch {
    // Ignore invalid saved settings and use the defaults.
  }
  return { ...defaultMappings };
}

function displayKey(code) {
  const labels = {
    CapsLock: "Caps Lock",
    ShiftLeft: "Left Shift",
    ShiftRight: "Right Shift",
    ControlLeft: "Left Control",
    ControlRight: "Right Control",
    AltLeft: "Left Alt",
    AltRight: "Right Alt",
    MetaLeft: "Left Meta",
    MetaRight: "Right Meta",
    Space: "Space",
    Enter: "Enter",
    Backspace: "Backspace",
    Tab: "Tab",
    Escape: "Escape",
    MouseLeft: "Mouse Left",
    MouseMiddle: "Mouse Middle",
    MouseRight: "Mouse Right",
    MouseBack: "Mouse Back",
    MouseForward: "Mouse Forward",
    MouseExtra: "Mouse Extra",
  };
  if (labels[code]) return labels[code];
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  if (code.startsWith("Numpad")) return `Num ${code.slice(6)}`;
  return code.replace(/([A-Z])/g, " $1").trim() || "Not set";
}

function buildMappingInputs() {
  mappingGrid.innerHTML = "";
  for (let number = 1; number <= 9; number += 1) {
    const row = document.createElement("div");
    row.className = "mapping-row";

    const label = document.createElement("label");
    label.htmlFor = `key-${number}`;
    label.textContent = number;

    const button = document.createElement("button");
    button.id = `key-${number}`;
    button.type = "button";
    button.className = "key-button";
    button.textContent = displayKey(mappings[number]);
    button.setAttribute("aria-label", `Change key assigned to ${number}. Current key: ${displayKey(mappings[number])}`);
    button.addEventListener("click", () => {
      if (suppressButtonClick === button) {
        suppressButtonClick = null;
        return;
      }
      activeAssignmentNumber = number;
      document.querySelectorAll(".key-button").forEach((keyButton) => {
        keyButton.classList.remove("assigning");
      });
      button.classList.add("assigning");
      button.textContent = "Press key...";
      setupError.textContent = "";
    });

    row.append(label, button);
    mappingGrid.append(row);
  }
}

function validateMappings(candidate) {
  const values = Object.values(candidate);
  if (values.some((code) => !code)) {
    return "Assign a key to every number.";
  }
  if (new Set(values).size !== 9) {
    return "Each assigned key must be unique. The game cannot start.";
  }
  return "";
}

function updateStartAvailability() {
  const error = validateMappings(mappings);
  startButton.disabled = Boolean(error);
  setupError.textContent = error;
  return error;
}

function showSetup() {
  acceptingInput = false;
  activeAssignmentNumber = null;
  window.clearTimeout(transitionTimer);
  window.clearTimeout(gameStartTimer);
  gameScreen.classList.add("hidden");
  gameScreen.classList.remove("correct", "wrong");
  setupScreen.classList.remove("hidden");
  buildMappingInputs();
  updateStartAvailability();
  document.querySelector("#key-1").focus();
}

function showGame() {
  setupScreen.classList.add("hidden");
  gameScreen.classList.remove("hidden");
  gameScreen.classList.remove("correct", "wrong");
  numberDisplay.textContent = "-";
  gameStatus.textContent = "Get ready...";
  gameStartTimer = window.setTimeout(() => {
    nextNumber();
  }, 500);
}

function nextNumber() {
  let next;
  do {
    next = Math.floor(Math.random() * 9) + 1;
  } while (next === currentNumber);

  currentNumber = next;
  numberDisplay.textContent = String(next);
  gameStatus.textContent = "";
  acceptingInput = true;
}

function startGame() {
  const error = validateMappings(mappings);
  if (error) {
    setupError.textContent = error;
    startButton.disabled = true;
    return;
  }

  localStorage.setItem("minecraftHotkeysMappings", JSON.stringify(mappings));
  setupError.textContent = "";
  activeAssignmentNumber = null;
  showGame();
}

function assignKey(event) {
  if (setupScreen.classList.contains("hidden") || activeAssignmentNumber === null) {
    return false;
  }
  event.preventDefault();
  if (!event.code || event.repeat || event.code === "CapsLock") return true;

  return assignCode(event.code);
}

function assignCode(code) {
  if (setupScreen.classList.contains("hidden") || activeAssignmentNumber === null) {
    return false;
  }

  const number = activeAssignmentNumber;
  mappings[number] = code;
  const button = document.querySelector(`#key-${number}`);
  button.textContent = displayKey(code);
  button.classList.remove("assigning");
  button.setAttribute(
    "aria-label",
    `Change key assigned to ${number}. Current key: ${displayKey(code)}`,
  );
  activeAssignmentNumber = null;
  updateStartAvailability();
  return true;
}

function mouseCode(button) {
  return {
    0: "MouseLeft",
    1: "MouseMiddle",
    2: "MouseRight",
    3: "MouseBack",
    4: "MouseForward",
  }[button] || "MouseExtra";
}

function handleInputCode(code) {
  if (gameScreen.classList.contains("hidden") || !acceptingInput) return;

  if (mappings[currentNumber] === code) {
    acceptingInput = false;
    gameScreen.classList.add("correct");
    gameStatus.textContent = "Correct!";
    transitionTimer = window.setTimeout(() => {
      gameScreen.classList.remove("correct");
      nextNumber();
    }, 300);
  } else {
    gameScreen.classList.add("wrong");
    gameStatus.textContent = "Wrong key";
    window.setTimeout(() => {
      gameScreen.classList.remove("wrong");
      gameStatus.textContent = "";
    }, 180);
  }
}

function handleMouseDown(event) {
  const code = mouseCode(event.button);
  if (!setupScreen.classList.contains("hidden") && activeAssignmentNumber !== null) {
    if (event.target.closest(".key-button") && code === "MouseLeft") {
      suppressButtonClick = event.target.closest(".key-button");
    }
    assignCode(code);
    return;
  }

  if (!gameScreen.classList.contains("hidden")) {
    event.preventDefault();
    handleInputCode(code);
  }
}

function handleKeydown(event) {
  if (event.code === "CapsLock") {
    return;
  }
  if (assignKey(event)) return;
  if (gameScreen.classList.contains("hidden") || !acceptingInput) return;
  if (event.repeat) return;

  event.preventDefault();
  handleInputCode(event.code);
}

function handleKeyup(event) {
  if (event.code !== "CapsLock") return;
  event.preventDefault();

  if (!setupScreen.classList.contains("hidden") && activeAssignmentNumber !== null) {
    assignCode("CapsLock");
    return;
  }

  handleInputCode("CapsLock");
}

startButton.addEventListener("click", startGame);
editButton.addEventListener("click", showSetup);
document.addEventListener("keydown", handleKeydown);
document.addEventListener("keyup", handleKeyup);
document.addEventListener("mousedown", handleMouseDown);
document.addEventListener("contextmenu", (event) => {
  if (!setupScreen.classList.contains("hidden") && activeAssignmentNumber !== null) {
    event.preventDefault();
  }
});

buildMappingInputs();
updateStartAvailability();
