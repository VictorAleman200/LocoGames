const wheel = document.getElementById("wheel");
const start = document.getElementById("start");
const again = document.getElementById("new-character");
const panel = document.querySelector(".character-panel");
const label = document.getElementById("character-label");
const nameElement = document.getElementById("character-name");
const movie = document.getElementById("movie-title");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let available = [];
let rotation = 0;
let spinning = false;
let lastCharacter = null;

function chooseCharacter() {
  if (!available.length) {
    available = [...personajesDePeliculas];
    if (lastCharacter && available.length > 1) {
      available = available.filter(character => character !== lastCharacter);
    }
  }
  const index = Math.floor(Math.random() * available.length);
  return available.splice(index, 1)[0];
}

function spin() {
  if (spinning) return;
  spinning = true;
  const selected = chooseCharacter();
  lastCharacter = selected;
  start.disabled = true;
  again.disabled = true;
  panel.setAttribute("aria-live", "off");
  label.textContent = "Ruleta en marcha";
  movie.textContent = "Eligiendo personaje…";
  const duration = reducedMotion.matches ? 150 : 2800;
  rotation += 1440 + Math.floor(Math.random() * 360);
  wheel.style.transform = "rotate(" + rotation + "deg)";
  let preview;
  if (!reducedMotion.matches) {
    preview = window.setInterval(() => {
      const index = Math.floor(Math.random() * personajesDePeliculas.length);
      nameElement.textContent = personajesDePeliculas[index][0];
    }, 110);
  }
  window.setTimeout(() => {
    window.clearInterval(preview);
    label.textContent = "Tu personaje";
    nameElement.textContent = selected[0];
    movie.textContent = selected[1];
    panel.setAttribute("aria-live", "polite");
    start.hidden = true;
    start.disabled = false;
    again.hidden = false;
    again.disabled = false;
    spinning = false;
  }, duration);
}

start.addEventListener("click", spin);
again.addEventListener("click", spin);
