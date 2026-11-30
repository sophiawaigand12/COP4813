// Starting words
const startingWords = ["CAT", "MEOW", "PAW", "PURR", "YARN", "TAIL"];

// Bonus "Catnip Multiplier" 
const catVocabulary = new Set([
  "CAT", "CATS", "KITTEN", "KITTENS", "MEOW", "MEOWS", "PURR", "PURRS",
  "PAW", "PAWS", "CLAW", "CLAWS", "WHISKER", "WHISKERS", "TAIL", "TAILS",
  "FELINE", "TABBY", "CALICO", "SIAMESE", "PERSIAN", "TUNA", "SALMON",
  "MILK", "YARN", "MOUSE", "MICE", "HISS", "FUR", "FURRY", "LITTER",
  "SCRATCH", "POUNCE", "NAP", "CATNIP", "TOY", "BELL", "COLLAR", "STRAY",
  "TOMCAT", "CHEETAH", "LION", "TIGER", "PANTHER", "JAGUAR", "LYNX", "COUGAR"
]);

// Game State Variables
let currentWord = "";
let usedWords = [];
let score = 0;
let lives = 9;

// DOM Elements
const wordInput = document.getElementById("wordInput");
const submitBtn = document.getElementById("submitBtn");
const currentWordDisplay = document.getElementById("currentWordDisplay");
const instructionHint = document.getElementById("instructionHint");
const feedbackMsg = document.getElementById("feedbackMsg");
const scoreDisplay = document.getElementById("scoreDisplay");
const streakDisplay = document.getElementById("streakDisplay");
const livesDisplay = document.getElementById("livesDisplay");
const yarnTrail = document.getElementById("yarnTrail");

// Controls
const rulesModal = document.getElementById("rulesModal");
const gameOverModal = document.getElementById("gameOverModal");
const openRulesBtn = document.getElementById("openRulesBtn");
const closeRulesBtn = document.getElementById("closeRulesBtn");
const resetGameBtn = document.getElementById("resetGameBtn");

// Initialize Game
function initGame() {
  currentWord = startingWords[Math.floor(Math.random() * startingWords.length)];
  usedWords = [currentWord];
  score = 0;
  lives = 9;
  updateUI();
  renderTrail();
  setFeedback("Game started! Chain a word from the last letter.", "success");
  wordInput.focus();
}

// Event Listeners
submitBtn.addEventListener("click", submitWord);

wordInput.addEventListener("keypress", (event) => {
  if (event.key === "Enter") {
    submitWord();
  }
});

openRulesBtn.addEventListener("click", () => toggleModal(rulesModal, true));
closeRulesBtn.addEventListener("click", () => toggleModal(rulesModal, false));
resetGameBtn.addEventListener("click", resetGame);

// Core Gameplay Logic
async function submitWord() {
  const rawInput = wordInput.value.trim().toUpperCase();
  wordInput.value = "";

  if (!rawInput) return;

  const requiredLetter = currentWord.slice(-1);

  //  Validate Letters Only & Minimum Length
  if (!/^[A-Z]+$/.test(rawInput) || rawInput.length < 3) {
    penalize("Words must be at least 3 letters (A-Z only). -1 Life!");
    return;
  }

  //  Validate First Letter Chain Rule
  if (rawInput[0] !== requiredLetter) {
    penalize(`Word must start with '${requiredLetter}'! -1 Life!`);
    return;
  }

  //  Validate Duplicate Rule
  if (usedWords.includes(rawInput)) {
    penalize(`'${rawInput}' is already in the yarn trail! -1 Life!`);
    return;
  }

  //  Validate Real English Word
  const isValidEnglish = await checkDictionary(rawInput);
  if (!isValidEnglish) {
    penalize(`'${rawInput}' isn't recognized as a valid word! -1 Life!`);
    return;
  }

  // Valid Word Scoring
  const isCatBonus = catVocabulary.has(rawInput);
  const basePoints = rawInput.length * 10;
  const earnedPoints = isCatBonus ? basePoints * 2 : basePoints;

  score += earnedPoints;
  currentWord = rawInput;
  usedWords.push(currentWord);

  if (isCatBonus) {
    setFeedback(`🐾 CATNIP BONUS! +${earnedPoints} pts for "${rawInput}"!`, "bonus");
  } else {
    setFeedback(`Nice chain! +${earnedPoints} pts.`, "success");
  }

  updateUI();
  renderTrail();
}

// Dictionary API check with offline fallback
async function checkDictionary(word) {
  if (catVocabulary.has(word)) return true;

  try {
    const response = await fetch(
      `https://dictionaryapi.dev{word.toLowerCase()}`
    );
    return response.ok;
  } catch (error) {
    return true;
  }
}

function penalize(message) {
  lives--;
  setFeedback(message, "error");
  updateUI();

  if (lives <= 0) {
    document.getElementById("finalScore").textContent = score;
    document.getElementById("finalChain").textContent = usedWords.length;
    toggleModal(gameOverModal, true);
  }
}

function updateUI() {
  const prefix = currentWord.slice(0, -1);
  const lastChar = currentWord.slice(-1);

  currentWordDisplay.innerHTML = `${prefix}<span class="highlight-letter">${lastChar}</span>`;
  instructionHint.innerHTML = `Type a word starting with <strong>${lastChar}</strong>`;

  scoreDisplay.textContent = score;
  streakDisplay.textContent = usedWords.length;
  livesDisplay.textContent = `${lives} 🐾`;
}

function renderTrail() {
  yarnTrail.innerHTML = "";

  usedWords.forEach((word) => {
    const chip = document.createElement("span");
    chip.className = "chip" + (catVocabulary.has(word) ? " cat-bonus" : "");
    chip.textContent = catVocabulary.has(word) ? `🐱 ${word}` : word;
    yarnTrail.appendChild(chip);
  });
}

function setFeedback(msg, type) {
  feedbackMsg.textContent = msg;
  feedbackMsg.className = `feedback ${type}`;
}

function toggleModal(modalElement, show) {
  modalElement.style.display = show ? "flex" : "none";
}

function resetGame() {
  toggleModal(gameOverModal, false);
  initGame();
}

// Start game on page load
initGame();
