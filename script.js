const BOARD_ROWS = 7;
const REQUIRED_QUESTION_COUNT = 28;
const STORAGE_KEY = "az-kviz-vlastni-otazky";

const defaultQuestions = [
  { prompt: "Jaké je hlavní město České republiky?", answers: ["praha"] },
  { prompt: "Kolik dní má přestupný rok?", answers: ["366"] },
  { prompt: "Která planeta je známá jako rudá planeta?", answers: ["mars"] },
  { prompt: "Jak se jmenuje největší oceán na Zemi?", answers: ["tichy ocean", "tichý oceán", "pacifik"] },
  { prompt: "Jak se jmenuje autor knihy Babička?", answers: ["bozena nemcova", "božena němcová"] },
  { prompt: "Kolik stran má šestiúhelník?", answers: ["6", "sest", "šest"] },
  { prompt: "Jak se jmenuje nejvyšší hora světa?", answers: ["mount everest", "everest"] },
  { prompt: "Jaká barva vznikne smícháním modré a žluté?", answers: ["zelena", "zelená"] },
  { prompt: "Jak se jmenuje největší savec na světě?", answers: ["plejtvak obrovsky", "plejtvák obrovský"] },
  { prompt: "Jaký plyn rostliny přijímají ze vzduchu?", answers: ["oxid uhlicity", "oxid uhličitý", "co2"] },
  { prompt: "Kolik minut má jedna hodina?", answers: ["60", "sedesat", "šedesát"] },
  { prompt: "Jak se jmenuje nejdelší řeka v České republice?", answers: ["vltava"] },
  { prompt: "Které zvíře bývá označováno jako král zvířat?", answers: ["lev"] },
  { prompt: "Jaký je výsledek 9 × 7?", answers: ["63"] },
  { prompt: "Jak se jmenuje malý pes?", answers: ["stene", "štěně"] },
  { prompt: "Jaké je skupenství ledu?", answers: ["pevne", "pevné"] },
  { prompt: "Kolik kontinentů je na Zemi?", answers: ["7", "sedm"] },
  { prompt: "Jak se jmenuje nejbližší hvězda k Zemi?", answers: ["slunce"] },
  { prompt: "Který měsíc je první v roce?", answers: ["leden"] },
  { prompt: "Jak se jmenuje hudební nástroj s černými a bílými klávesami?", answers: ["klavir", "klavír", "piano"] },
  { prompt: "Které roční období přichází po jaru?", answers: ["leto", "léto"] },
  { prompt: "Kolik noh má pavouk?", answers: ["8", "osm"] },
  { prompt: "Jak se jmenuje největší české jezero?", answers: ["cerné jezero", "černé jezero"] },
  { prompt: "Jak se jmenuje tekutina, kterou včely vyrábějí?", answers: ["med"] },
  { prompt: "Jak se jmenuje geometrický útvar se třemi stranami?", answers: ["trojuhelnik", "trojúhelník"] },
  { prompt: "Jakou řečí se mluví v Brazílii?", answers: ["portugalstina", "portugalština"] },
  { prompt: "Jaká je chemická značka vody?", answers: ["h2o"] },
  { prompt: "Jak se jmenuje nejslavnější obraz Leonarda da Vinci?", answers: ["mona lisa"] }
];

const boardElement = document.getElementById("board");
const modalElement = document.getElementById("questionModal");
const questionCounterElement = document.getElementById("questionCounter");
const questionTextElement = document.getElementById("questionText");
const answerFormElement = document.getElementById("answerForm");
const answerInputElement = document.getElementById("answerInput");
const messageElement = document.getElementById("message");
const goalTextElement = document.getElementById("goalText");
const turnTextElement = document.getElementById("turnText");
const modeDescriptionElement = document.getElementById("modeDescription");
const singlePlayerButtonElement = document.getElementById("singlePlayerButton");
const twoPlayerButtonElement = document.getElementById("twoPlayerButton");
const resetButtonElement = document.getElementById("resetButton");
const cancelButtonElement = document.getElementById("cancelButton");
const winBannerElement = document.getElementById("winBanner");
const adminPanelElement = document.getElementById("adminPanel");
const adminToggleButtonElement = document.getElementById("adminToggleButton");
const questionEditorElement = document.getElementById("questionEditor");
const saveQuestionsButtonElement = document.getElementById("saveQuestionsButton");
const loadDefaultButtonElement = document.getElementById("loadDefaultButton");
const startWithSavedButtonElement = document.getElementById("startWithSavedButton");
const adminMessageElement = document.getElementById("adminMessage");
const shareLinkElement = document.getElementById("shareLink");
const copyLinkButtonElement = document.getElementById("copyLinkButton");

let cells = [];
let activeCellId = null;
let questionDeck = [];
let gameFinished = false;
let currentQuestionSet = [];
let gameMode = "single";
let currentPlayer = 1;

function encodeQuestionSet(questionSet) {
  const json = JSON.stringify(questionSet);
  const bytes = new TextEncoder().encode(json);
  let binary = "";

  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });

  return btoa(binary);
}

function decodeQuestionSet(encoded) {
  const binary = atob(encoded);
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  const json = new TextDecoder().decode(bytes);
  return JSON.parse(json);
}

function normalizeAnswer(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildBoardState() {
  const board = [];
  let id = 0;
  for (let row = 0; row < BOARD_ROWS; row += 1) {
    for (let col = 0; col <= row; col += 1) {
      board.push({
        id,
        row,
        col,
        label: id + 1,
        state: "available"
      });
      id += 1;
    }
  }
  return board;
}

function getCellById(id) {
  return cells.find((cell) => cell.id === id);
}

function isOnLeftEdge(cell) {
  return cell.col === 0;
}

function isOnRightEdge(cell) {
  return cell.col === cell.row;
}

function isOnBottomEdge(cell) {
  return cell.row === BOARD_ROWS - 1;
}

function getNeighbors(cell) {
  const deltas = [
    [-1, -1],
    [-1, 0],
    [0, -1],
    [0, 1],
    [1, 0],
    [1, 1]
  ];

  return deltas
    .map(([rowOffset, colOffset]) =>
      cells.find(
        (candidate) =>
          candidate.row === cell.row + rowOffset && candidate.col === cell.col + colOffset
      )
    )
    .filter(Boolean);
}

function hasWinningPathFor(targetState, edgeChecks) {
  const correctCells = cells.filter((cell) => cell.state === targetState);
  const visited = new Set();

  for (const startCell of correctCells) {
    if (visited.has(startCell.id)) {
      continue;
    }

    const stack = [startCell];
    const touchedEdges = new Set();

    while (stack.length > 0) {
      const current = stack.pop();
      if (visited.has(current.id)) {
        continue;
      }

      visited.add(current.id);
      edgeChecks.forEach(({ key, check }) => {
        if (check(current)) {
          touchedEdges.add(key);
        }
      });

      for (const neighbor of getNeighbors(current)) {
        if (neighbor.state === targetState && !visited.has(neighbor.id)) {
          stack.push(neighbor);
        }
      }
    }

    if (touchedEdges.size === edgeChecks.length) {
      return true;
    }
  }

  return false;
}

function hasSinglePlayerWin() {
  return hasWinningPathFor("correct", [
    { key: "left", check: isOnLeftEdge },
    { key: "right", check: isOnRightEdge },
    { key: "bottom", check: isOnBottomEdge }
  ]);
}

function hasPlayerOneWin() {
  return hasWinningPathFor("correct", [
    { key: "left", check: isOnLeftEdge },
    { key: "right", check: isOnRightEdge },
    { key: "bottom", check: isOnBottomEdge }
  ]);
}

function hasPlayerTwoWin() {
  return hasWinningPathFor("player-two", [
    { key: "left", check: isOnLeftEdge },
    { key: "right", check: isOnRightEdge },
    { key: "bottom", check: isOnBottomEdge }
  ]);
}

function updateProgress() {
  return cells.filter((cell) => cell.state !== "available").length;
}

function updateModeTexts() {
  if (gameMode === "single") {
    modeDescriptionElement.textContent = "Jeden hráč propojuje levou, pravou a spodní hranu.";
    goalTextElement.textContent = "Propojit levou, pravou a spodní hranu";
    turnTextElement.textContent = "Sólo hráč";
    winBannerElement.textContent = "Jupí! Vyhrál/a jsi!";
    return;
  }

  modeDescriptionElement.textContent = "Dva hráči se střídají. Vyhrává ten, kdo jako první propojí levou, pravou a spodní hranu.";
  goalTextElement.textContent = "Oba hráči: propojit levou, pravou a spodní hranu";
  turnTextElement.textContent = currentPlayer === 1 ? "Hráč 1" : "Hráč 2";
  winBannerElement.textContent = currentPlayer === 1 ? "Vyhrál hráč 1!" : "Vyhrál hráč 2!";
}

function renderBoard() {
  boardElement.innerHTML = "";

  for (let row = 0; row < BOARD_ROWS; row += 1) {
    const rowElement = document.createElement("div");
    rowElement.className = "board-row";

    cells
      .filter((cell) => cell.row === row)
      .forEach((cell) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = `hex ${cell.state}`;
        button.textContent = cell.label;
        button.disabled = cell.state !== "available" || gameFinished;
        button.setAttribute("aria-label", `Pole ${cell.label}`);
        button.addEventListener("click", () => openQuestion(cell.id));
        rowElement.appendChild(button);
      });

    boardElement.appendChild(rowElement);
  }

  updateProgress();
}

function openQuestion(cellId) {
  const cell = getCellById(cellId);
  if (!cell || cell.state !== "available" || gameFinished) {
    return;
  }

  const question = questionDeck[cellId];
  activeCellId = cellId;
  questionCounterElement.textContent = `Pole ${cell.label}`;
  questionTextElement.textContent = question.prompt;
  answerInputElement.value = "";
  modalElement.classList.remove("hidden");
  answerInputElement.focus();
}

function closeQuestion() {
  activeCellId = null;
  modalElement.classList.add("hidden");
  answerFormElement.reset();
}

function setMessage(text) {
  messageElement.textContent = text;
}

function setWinBannerVisible(isVisible) {
  winBannerElement.classList.toggle("hidden", !isVisible);
}

function setAdminMessage(text, isError = false) {
  adminMessageElement.textContent = text;
  adminMessageElement.style.color = isError ? "#a1342b" : "var(--muted)";
}

function setAdminPanelVisible(isVisible) {
  adminPanelElement.classList.toggle("hidden", !isVisible);
  adminToggleButtonElement.setAttribute("aria-expanded", String(isVisible));
  adminToggleButtonElement.textContent = isVisible ? "Skrýt administraci" : "Zobrazit administraci";
}

function serializeQuestions(questionSet) {
  return questionSet
    .map((question) => `${question.prompt} | ${question.answers.join(", ")}`)
    .join("\n");
}

function parseQuestions(text) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const parsed = lines.map((line, index) => {
    const separatorIndex = line.indexOf("|");
    if (separatorIndex === -1) {
      throw new Error(`Řádek ${index + 1} neobsahuje znak |.`);
    }

    const prompt = line.slice(0, separatorIndex).trim();
    const answers = line
      .slice(separatorIndex + 1)
      .split(",")
      .map((answer) => answer.trim())
      .filter(Boolean);

    if (!prompt) {
      throw new Error(`Na řádku ${index + 1} chybí otázka.`);
    }

    if (answers.length === 0) {
      throw new Error(`Na řádku ${index + 1} chybí alespoň jedna odpověď.`);
    }

    return { prompt, answers };
  });

  if (parsed.length < REQUIRED_QUESTION_COUNT) {
    throw new Error(`Potřebuješ alespoň ${REQUIRED_QUESTION_COUNT} otázek, teď jich je ${parsed.length}.`);
  }

  return parsed;
}

function saveQuestionSet(questionSet) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(questionSet));
}

function buildShareLink(questionSet) {
  const url = new URL(window.location.href);
  url.searchParams.set("set", encodeQuestionSet(questionSet));
  return url.toString();
}

function updateShareLink(questionSet) {
  const link = buildShareLink(questionSet);
  shareLinkElement.value = link;
  window.history.replaceState({}, "", link);
}

function loadStoredQuestionSet() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return [...defaultQuestions];
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length < REQUIRED_QUESTION_COUNT) {
      return [...defaultQuestions];
    }

    return parsed
      .filter((item) => item && typeof item.prompt === "string" && Array.isArray(item.answers))
      .map((item) => ({
        prompt: item.prompt,
        answers: item.answers.filter((answer) => typeof answer === "string" && answer.trim())
      }))
      .filter((item) => item.prompt.trim() && item.answers.length > 0);
  } catch {
    return [...defaultQuestions];
  }
}

function loadQuestionSetFromUrl() {
  const url = new URL(window.location.href);
  const encodedSet = url.searchParams.get("set");

  if (!encodedSet) {
    return null;
  }

  try {
    const parsed = decodeQuestionSet(encodedSet);
    if (!Array.isArray(parsed) || parsed.length < REQUIRED_QUESTION_COUNT) {
      return null;
    }

    return parsed
      .filter((item) => item && typeof item.prompt === "string" && Array.isArray(item.answers))
      .map((item) => ({
        prompt: item.prompt,
        answers: item.answers.filter((answer) => typeof answer === "string" && answer.trim())
      }))
      .filter((item) => item.prompt.trim() && item.answers.length > 0);
  } catch {
    return null;
  }
}

function fillEditor(questionSet) {
  questionEditorElement.value = serializeQuestions(questionSet);
}

function handleAnswerSubmit(event) {
  event.preventDefault();

  if (activeCellId === null) {
    return;
  }

  const userAnswer = normalizeAnswer(answerInputElement.value);
  const question = questionDeck[activeCellId];
  const isCorrect = question.answers.some((answer) => normalizeAnswer(answer) === userAnswer);
  const cell = getCellById(activeCellId);
  const answeringPlayer = currentPlayer;

  if (gameMode === "single") {
    cell.state = isCorrect ? "correct" : "wrong";
  } else {
    cell.state = isCorrect ? (answeringPlayer === 1 ? "correct" : "player-two") : "wrong";
  }

  closeQuestion();
  renderBoard();

  if (gameMode === "single") {
    if (isCorrect) {
      if (hasSinglePlayerWin()) {
        gameFinished = true;
        setWinBannerVisible(true);
        updateModeTexts();
        renderBoard();
        setMessage("Vyhráno. Správnými odpověďmi se podařilo propojit všechny tři strany trojúhelníku.");
      } else {
        setMessage(`Správně. Pole ${cell.label} je tvoje.`);
      }
    } else {
      setMessage(`Špatná odpověď. Pole ${cell.label} je zablokované.`);
    }
  } else if (isCorrect) {
    const playerWon =
      (answeringPlayer === 1 && hasPlayerOneWin()) ||
      (answeringPlayer === 2 && hasPlayerTwoWin());

    if (playerWon) {
      gameFinished = true;
      setWinBannerVisible(true);
      currentPlayer = answeringPlayer;
      updateModeTexts();
      renderBoard();
      setMessage(`Vyhrál hráč ${answeringPlayer}.`);
    } else {
      currentPlayer = answeringPlayer === 1 ? 2 : 1;
      updateModeTexts();
      setMessage(`Správně. Pole ${cell.label} získává hráč ${answeringPlayer}. Na tahu je hráč ${currentPlayer}.`);
    }
  } else {
    currentPlayer = answeringPlayer === 1 ? 2 : 1;
    updateModeTexts();
    setMessage(`Špatná odpověď. Pole ${cell.label} je zablokované. Na tahu je hráč ${currentPlayer}.`);
  }

  const noMovesLeft = cells.every((candidate) => candidate.state !== "available");
  if (!gameFinished && noMovesLeft) {
    gameFinished = true;
    renderBoard();
    setMessage(
      gameMode === "single"
        ? "Už nezbývají žádná volná pole. Zkus novou hru a vytvoř spojení přes všechny tři strany."
        : "Už nezbývají žádná volná pole. Nikdo tentokrát své spojení nedokončil."
    );
  }
}

function resetGame() {
  cells = buildBoardState();
  questionDeck = shuffle(currentQuestionSet).slice(0, REQUIRED_QUESTION_COUNT);
  activeCellId = null;
  gameFinished = false;
  currentPlayer = 1;
  setWinBannerVisible(false);
  updateModeTexts();
  renderBoard();
  setMessage(gameMode === "single" ? "Vyber libovolné pole a začni hrát." : "Hráč 1 začíná. Vyberte první pole.");
  closeQuestion();
}

function applySavedQuestionsAndRestart() {
  try {
    const parsed = parseQuestions(questionEditorElement.value);
    currentQuestionSet = parsed;
    saveQuestionSet(parsed);
    updateShareLink(parsed);
    setAdminMessage(`Otázky byly uloženy. Celkem: ${parsed.length}.`);
    resetGame();
  } catch (error) {
    setAdminMessage(error.message, true);
  }
}

function loadDefaultsIntoEditor() {
  fillEditor(defaultQuestions);
  setAdminMessage("Do editoru byly načteny ukázkové české otázky.");
}

answerFormElement.addEventListener("submit", handleAnswerSubmit);
resetButtonElement.addEventListener("click", resetGame);
cancelButtonElement.addEventListener("click", closeQuestion);
saveQuestionsButtonElement.addEventListener("click", () => {
  try {
    const parsed = parseQuestions(questionEditorElement.value);
    saveQuestionSet(parsed);
    currentQuestionSet = parsed;
    updateShareLink(parsed);
    setAdminMessage(`Otázky byly uloženy. Celkem: ${parsed.length}.`);
  } catch (error) {
    setAdminMessage(error.message, true);
  }
});
startWithSavedButtonElement.addEventListener("click", applySavedQuestionsAndRestart);
loadDefaultButtonElement.addEventListener("click", loadDefaultsIntoEditor);
copyLinkButtonElement.addEventListener("click", async () => {
  const link = shareLinkElement.value;

  if (!link) {
    setAdminMessage("Nejdřív ulož sadu otázek, aby vznikl sdílitelný odkaz.", true);
    return;
  }

  try {
    await navigator.clipboard.writeText(link);
    setAdminMessage("Odkaz s touto sadou otázek byl zkopírován.");
  } catch {
    shareLinkElement.focus();
    shareLinkElement.select();
    setAdminMessage("Odkaz nešel zkopírovat automaticky, ale je označený k ručnímu zkopírování.");
  }
});
adminToggleButtonElement.addEventListener("click", () => {
  const shouldShow = adminPanelElement.classList.contains("hidden");
  setAdminPanelVisible(shouldShow);
});
singlePlayerButtonElement.addEventListener("click", () => {
  gameMode = "single";
  singlePlayerButtonElement.className = "primary-button";
  twoPlayerButtonElement.className = "secondary-button";
  resetGame();
});
twoPlayerButtonElement.addEventListener("click", () => {
  gameMode = "two";
  singlePlayerButtonElement.className = "secondary-button";
  twoPlayerButtonElement.className = "primary-button";
  resetGame();
});

modalElement.addEventListener("click", (event) => {
  if (event.target === modalElement) {
    closeQuestion();
  }
});

const questionSetFromUrl = loadQuestionSetFromUrl();
currentQuestionSet = questionSetFromUrl || loadStoredQuestionSet();
if (questionSetFromUrl) {
  saveQuestionSet(questionSetFromUrl);
}
fillEditor(currentQuestionSet);
updateShareLink(currentQuestionSet);
setAdminPanelVisible(false);
updateModeTexts();
resetGame();
