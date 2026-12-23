import type { GameMeta } from "@/lib/games/contract";
import { DIFFICULTY, type AnimalId } from "./data";

// night-voices (Voces de la noche): night wildlife and responsible night safaris at Cambyretá. Pure data: no Phaser.
//
// Single phase (onProgress / onComplete). `total` = rounds of the outing, `hits` = animals recognized, `score` =
// POINTS of the right answers. Lost (DIFFICULTY.maxMisses misses): completed false, score 0, outcome "outing".

export interface AnimalInfo {
  name: string;
  /** How the voice sounds, in words: shown when there is no sound (muted or no audio), so it can be played silently. */
  sound: string;
  /** Shown after the round, right or wrong. */
  fact: string;
}

export const ANIMALS: Record<AnimalId, AnimalInfo> = {
  urutau: {
    name: "Urutaú",
    sound: "Un lamento de notas largas que van bajando, como un llanto.",
    fact: "El urutaú pasa el día inmóvil sobre una rama, tan camuflado que parece parte del tronco. De noche canta su lamento: por eso le dicen \"el pájaro fantasma\".",
  },
  "barn-owl": {
    name: "Lechuza de campanario",
    sound: "Un chistido áspero y largo, como un \"shhhh\" ronco.",
    fact: "La lechuza no ulula: chista. Caza ratones guiándose por el oído, aun en plena oscuridad, y vuela sin hacer ruido.",
  },
  "great-horned-owl": {
    name: "Ñacurutú",
    sound: "Un \"hu, hu-hu, huuu\" grave y profundo.",
    fact: "Es el búho más grande de la región. Lo que parecen orejas son plumas: las orejas de verdad están escondidas a los lados de la cara.",
  },
  pauraque: {
    name: "Curiango",
    sound: "Un silbido \"cu-ri-áo\" que sube y baja, y se repite.",
    fact: "El curiango descansa en los caminos de tierra de noche, por eso le dicen atajacaminos. Con la linterna sus ojos brillan rojos, casi a ras del suelo.",
  },
  limpkin: {
    name: "Carao",
    sound: "Un grito fuerte y lastimero, \"carrr-ao\", que retumba en el estero.",
    fact: "El carao come caracoles del estero, y los abre con su pico largo y curvo. Su grito se escucha de lejos en las noches de verano.",
  },
  "maned-wolf": {
    name: "Aguará guazú",
    sound: "Un ladrido ronco y grave, \"uoh\", repetido despacio.",
    fact: "Es el lobo de crin, el cánido más grande de Sudamérica. Es solitario y tímido: si lo encandilás, se aleja enseguida entre los pastizales.",
  },
  frogs: {
    name: "Ranas del estero",
    sound: "Un coro de croares ásperos, \"crrrc-crrrc\", de muchas ranitas a la vez, con algún \"toc\" grave por debajo.",
    fact: "Las ranas cantan para encontrar pareja. Un estero que canta de noche es un estero con agua sana: son de los primeros en desaparecer cuando se contamina.",
  },
  lapwing: {
    name: "Tero",
    sound: "Un grito metálico y estridente, \"kek-kek… tero-tero\", repetido y apurado.",
    fact: "El tero grita cuando algo se acerca a su nido, de día y de noche. Es la alarma del campo: si grita, alguien anda cerca.",
  },
};

export const NOTICES = {
  roundStart: (n: number, total: number) => `Ronda ${n} de ${total}. Escuchá…`,
  options: (names: string[]) => `¿Quién fue? ${names.map((name, i) => `${i + 1}: ${name}`).join(". ")}.`,
  silent: (sound: string) => `Sin sonido: ${sound}`,
  right: (name: string, fact: string) => `¡Sí! Era: ${name}. ${fact}`,
  wrong: (name: string, fact: string) => `No, era: ${name}. ${fact}`,
  fled: (name: string) =>
    `Lo encandilaste y se fue: era ${name}. En las salidas nocturnas se usa luz tenue o roja, y solo un momento, para no asustar a los animales.`,
  missesLeft: (n: number) => (n === 1 ? "Te queda 1 error." : `Te quedan ${n} errores.`),
  lost: "La salida terminó: los animales se escondieron.",
  end: "¡Terminó la salida nocturna!",
};

export const meta: GameMeta = {
  instructions: [
    "Salida nocturna en Cambyretá. En la oscuridad se escucha una voz: elegí qué animal la hace entre tres opciones.",
    "Podés prender la linterna para ver brillar sus ojos, pero si la dejás mucho tiempo lo encandilás y se va. Si te equivocás tres veces, se termina la salida.",
  ],
  controls: {
    pointer: "Tocá una de las tres opciones. Mantené apretado el botón de la linterna para alumbrar, y tocá el parlante para escuchar otra vez.",
    keyboard: "Con el escenario enfocado: 1, 2 y 3 eligen la opción, R vuelve a reproducir la voz y L, mientras la mantenés apretada, prende la linterna.",
  },
  learning:
    "De noche el estero se escucha más de lo que se ve. Los guías reconocen a cada animal por su voz, y así lo encuentran sin molestarlo.\nPor eso en las salidas nocturnas se camina en silencio, con luz tenue y solo un momento: una luz fuerte encandila a los animales y los obliga a esconderse.",
  total: DIFFICULTY.fast.rounds,
  scoreLabel: "animales reconocidos",
  backgroundProbe: { x: 4, y: 4 },
  essentialMotion: false,
  difficulties: [
    { id: "calm", label: "Tranquilo", total: DIFFICULTY.calm.rounds },
    { id: "normal", label: "Normal", total: DIFFICULTY.normal.rounds },
    { id: "fast", label: "Experto", total: DIFFICULTY.fast.rounds },
  ],
  defaultDifficulty: "calm",
  pointsLabel: "puntos de guía",
  textPanel: true,
  counterLabel: "errores",
  sounds: true,
  emptyResult: {
    title: "Esta vez no reconociste ninguna voz",
    text: "Escuchá cada voz más de una vez y fijate en los ojos con la linterna: los búhos los tienen grandes y altos, el curiango rojos y casi en el suelo.",
    when: "hits",
  },
  outcomes: {
    outing: {
      title: "Se terminó la salida",
      text: "Te equivocaste o encandilaste a los animales demasiadas veces, y se escondieron. Probá de nuevo: escuchá con atención y usá la linterna solo un momento.",
    },
  },
};
