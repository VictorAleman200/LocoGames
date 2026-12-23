const byId = id => document.getElementById(id);
const screens = ["setup", "handoff", "word-screen", "round-end", "results"];
const state = { innocents: 0, impostors: 0, words: [], turn: 0, rounds: [], deck: [] };

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function showScreen(id) {
  for (const screen of screens) byId(screen).hidden = screen !== id;
  window.scrollTo(0, 0);
}

function updateTotal() {
  const total = Number(byId("innocents").value) + Number(byId("impostors").value);
  byId("total").textContent = total + (total === 1 ? " jugador" : " jugadores");
}

document.querySelectorAll("[data-counter]").forEach(button => {
  button.addEventListener("click", () => {
    const input = byId(button.dataset.counter);
    const value = Number(input.value) || Number(input.min);
    input.value = Math.min(Number(input.max), Math.max(Number(input.min), value + Number(button.dataset.step)));
    updateTotal();
  });
});
["innocents", "impostors"].forEach(id => byId(id).addEventListener("input", updateTotal));

function nextPair() {
  if (!state.deck.length) {
    state.deck = shuffle(parejasDePalabras);
    const last = state.rounds[state.rounds.length - 1];
    const end = state.deck.length - 1;
    if (last && state.deck[end].includes(last.innocent)) {
      [state.deck[end], state.deck[end - 1]] = [state.deck[end - 1], state.deck[end]];
    }
  }
  const pair = [...state.deck.pop()];
  return Math.random() < 0.5 ? pair : pair.reverse();
}

function showHandoff() {
  byId("secret-word").textContent = "";
  byId("handoff-round").textContent = "Ronda " + state.rounds.length;
  byId("player-title").textContent = "Jugador " + (state.turn + 1);
  const progress = byId("progress");
  progress.replaceChildren();
  progress.setAttribute("aria-label", "Jugador " + (state.turn + 1) + " de " + state.words.length);
  state.words.forEach((_, i) => {
    const dot = document.createElement("i");
    dot.className = i < state.turn ? "done" : i === state.turn ? "current" : "";
    progress.append(dot);
  });
  showScreen("handoff");
}

function startRound() {
  const [innocent, impostor] = nextPair();
  state.words = shuffle([
    ...Array(state.innocents).fill(innocent),
    ...Array(state.impostors).fill(impostor)
  ]);
  const impostorPlayers = state.words
    .map((word, index) => word === impostor ? index + 1 : null)
    .filter(number => number !== null);
  state.rounds.push({ innocent, impostor, impostorPlayers, winner: null });
  document.querySelectorAll('input[name="winner"]').forEach(input => { input.checked = false; });
  setRoundActions(false);
  state.turn = 0;
  showHandoff();
}

function setRoundActions(enabled) {
  byId("continue").disabled = !enabled;
  byId("finish").disabled = !enabled;
}

document.querySelectorAll('input[name="winner"]').forEach(input => {
  input.addEventListener("change", () => {
    const round = state.rounds[state.rounds.length - 1];
    if (round && input.checked) {
      round.winner = input.value;
      setRoundActions(true);
    }
  });
});

byId("settings").addEventListener("submit", event => {
  event.preventDefault();
  if (!event.currentTarget.reportValidity()) return;
  state.innocents = Number(byId("innocents").value);
  state.impostors = Number(byId("impostors").value);
  state.rounds = [];
  state.deck = [];
  startRound();
});

byId("reveal").addEventListener("click", () => {
  byId("word-player").textContent = "Jugador " + (state.turn + 1);
  byId("secret-word").textContent = state.words[state.turn];
  showScreen("word-screen");
  byId("secret-word").focus({ preventScroll: true });
});

byId("hide-word").addEventListener("click", () => {
  byId("secret-word").textContent = "";
  state.turn++;
  if (state.turn < state.words.length) {
    showHandoff();
  } else {
    byId("end-round").textContent = "Ronda " + state.rounds.length;
    showScreen("round-end");
  }
});

// Si se cambia de pestaña mientras se ve una palabra, vuelve a ocultarse.
document.addEventListener("visibilitychange", () => {
  if (document.hidden && !byId("word-screen").hidden) showHandoff();
});

byId("continue").addEventListener("click", () => {
  if (state.rounds[state.rounds.length - 1]?.winner) startRound();
});
byId("finish").addEventListener("click", () => {
  if (!state.rounds[state.rounds.length - 1]?.winner) return;
  const history = byId("history");
  history.replaceChildren();
  state.rounds.forEach((round, index) => {
    const item = document.createElement("article");
    item.className = "history-item";
    const title = document.createElement("h2");
    title.textContent = "Ronda " + (index + 1);
    item.append(title);
    [["Inocentes", round.innocent], ["Impostores", round.impostor]].forEach(([label, word]) => {
      const line = document.createElement("p");
      const name = document.createElement("span");
      name.textContent = label + ": ";
      const players = label === "Impostores"
        ? " · " + (round.impostorPlayers.length === 1 ? "Jugador " : "Jugadores ") +
          round.impostorPlayers.map(number => "#" + number).join(", ")
        : "";
      line.append(name, document.createTextNode(word + players));
      item.append(line);
    });
    const winner = document.createElement("p");
    const winnerLabel = document.createElement("span");
    winnerLabel.textContent = "Ganador: ";
    winner.append(winnerLabel, document.createTextNode(round.winner === "innocents" ? "Inocentes" : "Impostores"));
    item.append(winner);
    history.append(item);
  });
  state.words = [];
  showScreen("results");
});

byId("restart").addEventListener("click", () => {
  state.rounds = [];
  state.words = [];
  state.deck = [];
  showScreen("setup");
});

byId("back").addEventListener("click", () => {
  const active = !byId("setup").hidden && !state.rounds.length;
  if (active || !byId("results").hidden || window.confirm("¿Salir de la partida? Se perderá el historial.")) {
    window.location.href = "index.html";
  }
});
