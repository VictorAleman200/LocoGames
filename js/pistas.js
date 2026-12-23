// CONFIGURACIÓN DE MÚSICA
// Cambia este id para elegir la pista seleccionada al abrir el juego.
const musicaPredeterminada = "campanas";

// true reproduce la pista al pulsar Jugar. false deja la música apagada.
const reproducirAlJugar = true;

const pistasDeFondo = [
  { id: "campanas", nombre: "Campanas de fiesta", tipo: "sintetizada", estilo: "campanas" },
  { id: "noche", nombre: "Noche tranquila", tipo: "sintetizada", estilo: "tranquila" },
  { id: "juego", nombre: "Ritmo de juego", tipo: "sintetizada", estilo: "ritmica" },
  { id: "bowserJR", nombre: "Bowser JR PARTY 9", tipo: "archivo", ruta: "audio/BowserJRParty9.mp4" },
  { id: "bowserJRCorto", nombre: "Bowser JR PARTY 9 Normal", tipo: "archivo", ruta: "audio/BowserJRParty9Corto.mp4" },
  { id: "bowserJRBase", nombre: "Bowser JR PARTY 9 Base", tipo: "archivo", ruta: "audio/1223.mp4" },
  // Para añadir tu música, coloca el archivo en la carpeta audio y añade una entrada.
  // { id: "mi-cancion", nombre: "Mi canción", tipo: "archivo", ruta: "audio/mi-cancion.mp3" },
];
