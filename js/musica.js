// Reproductor de pistas configuradas en js/pistas.js.
(() => {
  const toggle = document.getElementById("music-on");
  const selector = document.getElementById("music-track");
  const status = document.getElementById("music-status");
  const buffers = new Map();
  let context = null;
  let source = null;
  let gain = null;
  let audio = null;
  let started = false;
  let generation = 0;

  pistasDeFondo.forEach(track => {
    const option = document.createElement("option");
    option.value = track.id;
    option.textContent = track.nombre;
    selector.append(option);
  });
  selector.value = pistasDeFondo.some(track => track.id === musicaPredeterminada)
    ? musicaPredeterminada : pistasDeFondo[0].id;
  toggle.checked = reproducirAlJugar;
  status.textContent = toggle.checked ? "La música empezará al pulsar Jugar." : "Música desactivada.";

  function makeMelody(ctx, style) {
    const beat = style === "tranquila" ? 0.65 : style === "ritmica" ? 0.36 : 0.48;
    const transpose = style === "tranquila" ? -12 : style === "ritmica" ? 2 : 0;
    const rate = 22050;
    const result = ctx.createBuffer(1, Math.ceil(beat * 32 * rate), rate);
    const samples = result.getChannelData(0);
    const melody = style === "ritmica"
      ? [[0,72],[0.5,79],[1.5,76],[2,79],[3,72],[4,74],[4.5,81],[5.5,77],[6,74],
         [8,76],[9,79],[9.5,84],[10.5,79],[11,76],[12,77],[13,74],[14,71],
         [16,72],[17,76],[18,79],[19,83],[20,74],[21,77],[22,81],[23,77],
         [24,79],[25,76],[26,74],[27,71],[28,72],[29,79],[30,72]]
      : [[0,76],[0.5,79],[1,81],[2,79],[3,76],[4,74],[5,76],[6,72],
         [8,76],[8.5,79],[9,84],[10,81],[11,79],[12,77],[13,76],[14,74],
         [16,72],[17,76],[18,79],[19,76],[20,74],[21,77],[22,81],
         [24,79],[25,76],[26,74],[27,71],[28,72],[29,76],[30,72]];
    const bass = [[0,48],[2,55],[4,43],[6,55],[8,48],[10,55],[12,53],[14,48],
      [16,48],[18,55],[20,50],[22,57],[24,55],[26,50],[28,48],[30,55]];
    function note(at, midi, duration, volume) {
      const frequency = 440 * Math.pow(2, (midi + transpose - 69) / 12);
      const start = Math.floor(at * beat * rate);
      const count = Math.min(Math.floor(duration * rate), samples.length - start);
      for (let i = 0; i < count; i++) {
        const t = i / rate;
        const envelope = Math.min(1, t / 0.012) * Math.exp(-4.5 * t) * Math.min(1, (count - i) / (rate * 0.04));
        const phase = 2 * Math.PI * frequency * t;
        samples[start + i] += volume * envelope * (Math.sin(phase) + 0.28 * Math.sin(2 * phase) + 0.1 * Math.sin(3 * phase));
      }
    }
    melody.forEach(([at, pitch]) => note(at, pitch, style === "tranquila" ? 0.7 : 0.42, 0.22));
    bass.forEach(([at, pitch]) => note(at, pitch, 0.72, 0.16));
    return result;
  }

  function stop() {
    generation++;
    if (source) {
      try { source.stop(); } catch (_) {}
      source.disconnect();
      source = null;
    }
    if (gain) { gain.disconnect(); gain = null; }
    if (audio) { audio.pause(); audio = null; }
  }

  async function play() {
    stop();
    const current = generation;
    const track = pistasDeFondo.find(item => item.id === selector.value);
    if (!toggle.checked || !track) return;
    try {
      if (track.tipo === "archivo") {
        audio = new Audio(track.ruta);
        audio.loop = true;
        audio.volume = 0.35;
        await audio.play();
      } else {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) throw new Error("Audio no disponible");
        if (!context) context = new AudioContextClass();
        await context.resume();
        if (current !== generation || !toggle.checked) return;
        if (!buffers.has(track.estilo)) buffers.set(track.estilo, makeMelody(context, track.estilo));
        source = context.createBufferSource();
        source.buffer = buffers.get(track.estilo);
        source.loop = true;
        gain = context.createGain();
        gain.gain.value = 0.45;
        source.connect(gain);
        gain.connect(context.destination);
        source.start();
      }
      if (current === generation) status.textContent = "Reproduciendo: " + track.nombre;
    } catch (_) {
      if (current !== generation) return;
      stop();
      toggle.checked = false;
      status.textContent = "No se pudo reproducir la pista. Revisa la ruta del archivo o elige otra pista.";
    }
  }

  document.getElementById("settings").addEventListener("submit", () => {
    started = true;
    if (toggle.checked) play();
  });
  toggle.addEventListener("change", () => {
    if (toggle.checked) {
      started = true;
      play();
    } else {
      stop();
      status.textContent = "Música desactivada.";
    }
  });
  selector.addEventListener("change", () => {
    if (toggle.checked && started) play();
    else status.textContent = toggle.checked ? "La música empezará al pulsar Jugar." : "Música desactivada.";
  });
  window.addEventListener("pagehide", stop);
})();