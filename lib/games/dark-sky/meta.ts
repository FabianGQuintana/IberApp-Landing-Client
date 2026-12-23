import type { GameMeta } from "@/lib/games/contract";
import { DIFFICULTY, type LightType, type ToolId } from "./data";

// dark-sky (Cielo oscuro): light pollution and astrotourism at Carambola. Pure data: no Phaser.
//
// Single phase (onProgress / onComplete). `total` = lights of the night played, `hits` = lights fixed with the right
// tool at the first try, `score` = points of every fixed light (data.ts POINTS). Lost (glow at 100): completed false,
// score 0, outcome "glow".

export const TOOL_LABELS: Record<ToolId, { label: string; key: string; does: string }> = {
  shield: { label: "Pantalla", key: "1", does: "tapa la luz por arriba y la manda al piso" },
  warm: { label: "Luz cálida", key: "2", does: "cambia la lámpara blanca por una ámbar" },
  sensor: { label: "Sensor", key: "3", does: "prende la luz solo cuando hace falta" },
};

export interface LightInfo {
  /** Neutral name, announced when it turns on. */
  name: string;
  /** Shown when fixed with the right tool. */
  right: string;
  /** Shown when a wrong tool is used: the hint toward the right one, without naming it. */
  wrong: string;
}

export const LIGHTS: Record<LightType, LightInfo> = {
  globe: {
    name: "un farol de bola en la plaza",
    right: "Los faroles de bola tiran casi la mitad de la luz hacia arriba. Con pantalla, toda va al piso, que es donde se necesita.",
    wrong: "Esta luz se escapa para todos lados, también hacia el cielo. Hay que taparla por arriba.",
  },
  uplight: {
    name: "un reflector que apunta al cielo",
    right: "Un reflector mirando para arriba no ilumina nada útil. Tapado y dado vuelta hacia el cartel, se ve igual y el cielo queda limpio.",
    wrong: "El problema es hacia dónde apunta: toda su luz va derecho al cielo.",
  },
  dock: {
    name: "una luz blanca en el muelle",
    right: "La luz blanca azulada atrae a los insectos y desorienta a las aves. Una lámpara cálida, ámbar, los molesta mucho menos.",
    wrong: "Esta luz apunta bien, pero su color blanco azulado atrae a los bichos del estero.",
  },
  street: {
    name: "un farol de calle de luz fría",
    right: "La luz fría se desparrama más en el aire y agranda el resplandor. La cálida alcanza para ver la calle y deja ver las estrellas.",
    wrong: "Apunta bien al piso, pero su luz blanca y fría se dispersa en el aire.",
  },
  sign: {
    name: "un cartel luminoso de la proveeduría",
    right: "Un cartel prendido toda la noche no lo lee nadie a las tres de la mañana. Con sensor se apaga cuando no pasa nadie.",
    wrong: "Esta luz no hace falta toda la noche: el problema es cuánto tiempo queda prendida.",
  },
  shed: {
    name: "la luz de un galpón",
    right: "Con un sensor de movimiento la luz se prende solo cuando alguien pasa. El resto de la noche, el estero queda a oscuras.",
    wrong: "Nadie está usando el galpón ahora. ¿Hace falta que esté prendida?",
  },
};

export const NOTICES = {
  pickTool: "Primero elegí una herramienta: Pantalla, Luz cálida o Sensor.",
  toolPicked: (tool: ToolId) => `Elegiste ${TOOL_LABELS[tool].label}: ${TOOL_LABELS[tool].does}.`,
  lightOn: (name: string) => `Se prendió ${name}.`,
  glowHigh: "¡Cuidado! El resplandor está tapando casi todo el cielo.",
  lost: "El resplandor tapó el cielo: ya no se ven las estrellas.",
  end: "Amaneció. ¡Cuidaste el cielo del estero toda la noche!",
};

export const meta: GameMeta = {
  instructions: [
    "Es de noche en Carambola y el cielo está lleno de estrellas. Pero en el pueblo se van prendiendo luces, y las que están mal hechas llenan el cielo de resplandor.",
    "Elegí una herramienta y tocá la luz para arreglarla: Pantalla, Luz cálida o Sensor. Cada luz necesita una sola. Si el resplandor llega al máximo, se pierde el cielo.",
  ],
  controls: {
    pointer: "Tocá una herramienta abajo y después tocá la luz que querés arreglar.",
    keyboard: "Con el escenario enfocado: 1, 2 y 3 eligen la herramienta, las flechas recorren las luces prendidas y Enter o Espacio arreglan la marcada.",
  },
  learning:
    "El cielo oscuro también es parte del estero. La luz que se escapa hacia arriba no ilumina nada: forma un resplandor que tapa las estrellas, confunde a las aves que migran de noche y atrae a los insectos.\nNo hace falta apagar todo: alcanza con luces que apunten al piso, de color cálido y prendidas solo cuando se usan. Por eso en Carambola se puede ver la Vía Láctea.",
  total: DIFFICULTY.fast.lights,
  scoreLabel: "luces arregladas a la primera",
  // The 16:9 side margins are bg2 only outside the night: the scene fills the whole canvas, so the probe is the top-left
  // corner of the frame, painted bg2 in both layouts.
  backgroundProbe: { x: 4, y: 4 },
  essentialMotion: false,
  difficulties: [
    { id: "calm", label: "Tranquilo", total: DIFFICULTY.calm.lights },
    { id: "normal", label: "Normal", total: DIFFICULTY.normal.lights },
    { id: "fast", label: "Rápido", total: DIFFICULTY.fast.lights },
  ],
  defaultDifficulty: "calm",
  pointsLabel: "puntos de cielo cuidado",
  textPanel: true,
  counterLabel: "estrellas a la vista",
  sounds: true,
  emptyResult: {
    title: "Pasó la noche sin arreglos",
    text: "Esta vez ninguna luz quedó bien a la primera. Fijate qué le pasa a cada una: si se escapa hacia arriba, si es muy blanca o si está prendida sin necesidad.",
    when: "hits",
  },
  outcomes: {
    glow: {
      title: "Se perdió el cielo",
      text: "Quedaron demasiadas luces mal hechas y el resplandor tapó las estrellas. Probá de nuevo: arreglá cada luz apenas se prende.",
    },
  },
};
