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

function isKeyboardCode(code) {
  return (
    typeof code === "string" &&
    (code.startsWith("Key") ||
      code.startsWith("Digit") ||
      code.startsWith("Numpad") ||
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
      const codes = numbers.map((number) => saved[number]);
      if (new Set(codes).size === 9) {
        return Object.fromEntries(numbers.map((number) => [number, saved[number]]));
      }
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
    return "Each assigned key must be unique.";
  }
  return "";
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
  gameStatus.textContent = "Press the matching key";
  acceptingInput = true;
}

function startGame() {
  const error = validateMappings(mappings);
  if (error) {
    setupError.textContent = error;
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
  if (!event.code || event.repeat) return true;

  const number = activeAssignmentNumber;
  const alreadyUsedBy = Object.entries(mappings).find(
    ([mappedNumber, code]) => code === event.code && Number(mappedNumber) !== number,
  );
  if (alreadyUsedBy) {
    setupError.textContent = `${displayKey(event.code)} is already assigned to ${alreadyUsedBy[0]}.`;
    const button = document.querySelector(`#key-${number}`);
    button.textContent = "Press key...";
    return true;
  }

  mappings[number] = event.code;
  const button = document.querySelector(`#key-${number}`);
  button.textContent = displayKey(event.code);
  button.classList.remove("assigning");
  button.setAttribute(
    "aria-label",
    `Change key assigned to ${number}. Current key: ${displayKey(event.code)}`,
  );
  activeAssignmentNumber = null;
  setupError.textContent = "";
  return true;
}

function handleKeydown(event) {
  if (assignKey(event)) return;
  if (gameScreen.classList.contains("hidden") || !acceptingInput) return;
  if (event.repeat) return;

  event.preventDefault();
  if (mappings[currentNumber] === event.code) {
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
      gameStatus.textContent = "Press the matching key";
    }, 180);
  }
}

startButton.addEventListener("click", startGame);
editButton.addEventListener("click", showSetup);
document.addEventListener("keydown", handleKeydown);

buildMappingInputs();
