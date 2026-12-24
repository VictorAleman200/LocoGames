// Descubre al Impostor
const byId = id => document.getElementById(id);
const screens = ["setup", "handoff", "word-screen", "round-end", "vote-result", "results"];
const state = {
  innocents: 0, impostors: 0, words: [], turn: 0,
  rounds: [], deck: [], votes: [], candidates: [], active: []
};

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function showScreen(id) {
  screens.forEach(screen => { byId(screen).hidden = screen !== id; });
  window.scrollTo(0, 0);
}

function updateTotal() {
  const total = Number(byId("innocents").value) + Number(byId("impostors").value);
  byId("total").textContent = total + " jugadores";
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
    if (last && state.deck[end].includes(last.innocent) && end > 0) {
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
  byId("round-end").append(byId("vote-panel"));
  byId("vote-panel").hidden = false;
  const [innocent, impostor] = nextPair();
  state.words = shuffle([
    ...Array(state.innocents).fill(innocent),
    ...Array(state.impostors).fill(impostor)
  ]);
  const impostorPlayers = state.words
    .map((word, index) => word === impostor ? index + 1 : null)
    .filter(number => number !== null);
  state.rounds.push({ innocent, impostor, impostorPlayers, eliminated: [] });
  state.active = state.words.map((_, i) => i + 1);
  state.turn = 0;
  showHandoff();
}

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
  if (state.turn < state.words.length) showHandoff();
  else {
    byId("end-round").textContent = "Ronda " + state.rounds.length;
    state.candidates = state.words.map((_, i) => i + 1);
    openVoting();
    showScreen("round-end");
  }
});

// Cada votante tiene un solo voto. En caso de empate se repite entre los empatados.
function openVoting(message = "") {
  state.votes = Array(state.words.length).fill(null);
  byId("vote-message").textContent = message;
  const list = byId("vote-list");
  list.replaceChildren();
  for (let candidate = 1; candidate <= state.words.length; candidate++) {
    const row = document.createElement("article");
    row.className = "vote-row";
    const title = document.createElement("h2");
    title.textContent = "Jugador #" + candidate;
    row.append(title);
    if (!state.candidates.includes(candidate)) {
      row.classList.add("ineligible");
      const note = document.createElement("small");
      note.textContent = state.active.includes(candidate) ? "Fuera del desempate" : "Eliminado";
      row.append(note);
    } else {
      const boxes = document.createElement("div");
      boxes.className = "vote-boxes";
      for (const voter of state.active) {
        const label = document.createElement("label");
        label.className = "vote-box";
        const input = document.createElement("input");
        input.type = "checkbox";
        input.dataset.voter = voter;
        input.dataset.candidate = candidate;
        input.setAttribute("aria-label", "Voto del jugador " + voter + " para el jugador " + candidate);
        label.append(input, document.createTextNode("#" + voter));
        boxes.append(label);
      }
      row.append(boxes);
    }
    list.append(row);
  }
  updateVoteCount();
}

function updateVoteCount() {
  const count = state.active.filter(player => state.votes[player - 1] !== null).length;
  byId("vote-count").textContent = count + " de " + state.active.length + " votos registrados";
  byId("close-vote").disabled = count !== state.active.length;
}

byId("vote-list").addEventListener("change", event => {
  const input = event.target;
  if (!input.matches("input[data-voter]")) return;
  const voter = Number(input.dataset.voter);
  const candidate = Number(input.dataset.candidate);
  state.votes[voter - 1] = input.checked ? candidate : null;
  if (input.checked) {
    byId("vote-list").querySelectorAll('input[data-voter="' + voter + '"]').forEach(other => {
      if (other !== input) other.checked = false;
    });
  }
  updateVoteCount();
});

byId("close-vote").addEventListener("click", () => {
  if (state.active.some(player => state.votes[player - 1] === null)) return;
  const counts = Array(state.words.length).fill(0);
  state.active.forEach(voter => counts[state.votes[voter - 1] - 1]++);
  const highest = Math.max(...counts);
  const tied = state.candidates.filter(candidate => counts[candidate - 1] === highest);
  if (tied.length > 1) {
    state.candidates = tied;
    openVoting("Empate entre " + tied.map(number => "#" + number).join(", ") + ". Vuelvan a votar entre estos jugadores.");
    return;
  }
  const player = tied[0];
  const round = state.rounds[state.rounds.length - 1];
  const role = round.impostorPlayers.includes(player) ? "Impostor" : "Inocente";
  round.eliminated.push({ player, role, votes: highest });
  state.active = state.active.filter(number => number !== player);
  byId("vote-round").textContent = "Ronda " + state.rounds.length;
  byId("eliminated-player").textContent = "Jugador #" + player + " eliminado";
  byId("eliminated-role").textContent = "Era " + (role === "Impostor" ? "impostor" : "inocente") + ".";
  byId("eliminated-votes").textContent = highest + (highest === 1 ? " voto" : " votos");
  byId("revote-host").append(byId("vote-panel"));
  if (state.active.length > 1) {
    state.candidates = [...state.active];
    openVoting("Pueden seguir buscando. Voten de nuevo entre los jugadores que siguen en la ronda.");
  } else {
    byId("vote-panel").hidden = true;
    byId("eliminated-votes").textContent += " · Solo queda el jugador #" + state.active[0] + ".";
  }
  showScreen("vote-result");
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && !byId("word-screen").hidden) showHandoff();
});

byId("continue").addEventListener("click", startRound);
byId("finish").addEventListener("click", () => {
  const history = byId("history");
  history.replaceChildren();
  state.rounds.forEach((round, index) => {
    const item = document.createElement("article");
    item.className = "history-item";
    const title = document.createElement("h2");
    title.textContent = "Ronda " + (index + 1);
    item.append(title);
    const lines = [
      ["Inocentes", round.innocent],
      ["Impostores", round.impostor + " · " + round.impostorPlayers.map(n => "#" + n).join(", ")]
    ];
    round.eliminated.forEach(entry => {
      lines.push(["Eliminado", "Jugador #" + entry.player + " · " + entry.role]);
    });
    lines.forEach(([label, value]) => {
      const line = document.createElement("p");
      const name = document.createElement("span");
      name.textContent = label + ": ";
      line.append(name, document.createTextNode(value));
      item.append(line);
    });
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
  if (!byId("setup").hidden || !byId("results").hidden || window.confirm("¿Salir de la partida? Se perderá el historial.")) {
    window.location.href = "index.html";
  }
});
