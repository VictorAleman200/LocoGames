const element = id => document.getElementById(id);
const screens = ["setup", "selection", "ready", "turn", "end"];
const alphabet = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const topics = [
  "Animales", "Comidas", "Países y ciudades", "Objetos de la casa",
  "Nombres de personas", "Películas", "Series", "Deportes", "Profesiones",
  "Plantas y flores", "Ropa y accesorios", "Medios de transporte",
  "Instrumentos musicales", "Personajes de ficción", "Tecnología", "Cosas del colegio", "Juguetes y juegos",
  "Lugares del mundo", "Comida y bebida", "Cosas del espacio", "Cosas del mar", "Cosas de la naturaleza", "Cosas de la ciudad",
  "Cosas del cuerpo humano", "Cosas de la historia", "Cosas de la ciencia", "Cosas de la cultura popular", 
];
const game = {
  players: [], seconds: 15, topic: "", letters: [], used: 0,
  current: 0, round: 0, deadline: 0, timer: null, selectionTimer: null, playing: false
};

function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function screen(id) {
  screens.forEach(name => { element(name).hidden = name !== id; });
  window.scrollTo(0, 0);
}

document.querySelectorAll("[data-for]").forEach(button => {
  button.addEventListener("click", () => {
    const input = element(button.dataset.for);
    input.value = Math.min(Number(input.max), Math.max(Number(input.min), (Number(input.value) || Number(input.min)) + Number(button.dataset.step)));
  });
});

function stopTimer() {
  clearInterval(game.timer);
  game.timer = null;
  game.playing = false;
}

function newRound() {
  stopTimer();
  clearTimeout(game.selectionTimer);
  const choices = topics.filter(topic => topic !== game.topic);
  game.topic = choices[Math.floor(Math.random() * choices.length)];
  game.round++;
  game.players = game.players.map(player => ({ number: player.number, active: true }));
  game.letters = shuffled(alphabet);
  game.used = 0;
  game.current = 0;
  element("spinning-topic").hidden = false;
  element("revealed-topic").hidden = true;
  element("selected-topic").textContent = "";
  screen("selection");
  const spinTime = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 150 : 1700;
  game.selectionTimer = setTimeout(() => {
    element("spinning-topic").hidden = true;
    element("selected-topic").textContent = game.topic;
    element("revealed-topic").hidden = false;
    game.selectionTimer = setTimeout(() => showReady(), 2200);
  }, spinTime);
}

function showReady(message) {
  element("ready-round").textContent = "Ronda " + game.round;
  element("ready-topic").textContent = "Temática · " + game.topic;
  element("ready-player").textContent = "Jugador #" + game.players[game.current].number;
  element("ready-message").textContent = message || "Pasa el teléfono al siguiente jugador. El tiempo empezará cuando pulse el botón.";
  element("remaining").textContent = (game.letters.length - game.used) + " letras disponibles";
  screen("ready");
}

function beginTurn() {
  if (element("ready").hidden || game.playing) return;
  element("turn-player").textContent = "Jugador #" + game.players[game.current].number;
  element("turn-topic").textContent = game.topic;
  element("letter").textContent = game.letters[game.used++];
  game.deadline = performance.now() + game.seconds * 1000;
  game.playing = true;
  screen("turn");
  updateTimer();
  game.timer = setInterval(updateTimer, 80);
}

function updateTimer() {
  if (!game.playing) return;
  const remaining = Math.max(0, game.deadline - performance.now());
  element("time-left").textContent = Math.ceil(remaining / 1000);
  element("time-bar").style.transform = "scaleX(" + remaining / (game.seconds * 1000) + ")";
  document.querySelector(".timer").classList.toggle("urgent", remaining <= 5000);
  if (remaining <= 0) completeTurn(false);
}

function completeTurn(answered) {
  if (!game.playing) return;
  const success = answered && performance.now() < game.deadline;
  stopTimer();
  const player = game.players[game.current];
  if (!success) player.active = false;
  const alive = game.players.filter(person => person.active);
  if (alive.length <= 1 || game.used >= game.letters.length) {
    endRound();
    return;
  }
  do {
    game.current = (game.current + 1) % game.players.length;
  } while (!game.players[game.current].active);
  const message = success
    ? "Respuesta confirmada. Pasa el teléfono al siguiente jugador."
    : "Se acabó el tiempo. El jugador #" + player.number + " queda eliminado. Pasa el teléfono al siguiente jugador.";
  showReady(message);
}

function endRound() {
  const alive = game.players.filter(player => player.active);
  const eliminated = game.players.filter(player => !player.active);
  const numbers = list => list.map(player => "#" + player.number).join(", ") || "Ninguno";
  element("end-title").textContent = alive.length === 1 ? "¡Jugador #" + alive[0].number + " gana!" : "¡Todas las letras!";
  element("end-description").textContent = alive.length === 1
    ? "Quedó una persona en pie."
    : "Se usaron las 27 letras. Estas personas siguen en juego.";
  const summary = element("summary");
  summary.replaceChildren();
  [
    ["Temática", game.topic], ["En pie", numbers(alive)],
    ["Eliminados", numbers(eliminated)], ["Letras usadas", game.used + " de " + game.letters.length]
  ].forEach(([label, value]) => {
    const line = document.createElement("p");
    line.textContent = label + ": " + value;
    summary.append(line);
  });
  screen("end");
}

element("settings").addEventListener("submit", event => {
  event.preventDefault();
  if (!event.currentTarget.reportValidity()) return;
  game.seconds = Number(element("seconds").value);
  game.players = Array.from({ length: Number(element("players").value) }, (_, i) => ({ number: i + 1, active: true }));
  game.round = 0;
  game.topic = "";
  newRound();
});
element("begin-turn").addEventListener("click", beginTurn);
element("answered").addEventListener("click", () => completeTurn(true));
element("next-round").addEventListener("click", newRound);
element("game-menu").addEventListener("click", () => {
  stopTimer();
  clearTimeout(game.selectionTimer);
  screen("setup");
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && game.playing) updateTimer();
});
