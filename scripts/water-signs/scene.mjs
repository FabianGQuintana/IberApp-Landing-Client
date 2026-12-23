import { writeFileSync, mkdirSync } from "node:fs";
import { SPOTS, W, H } from "./spots.mjs";

// Escena de water-signs: una laguna del Iberá ilustrada, vista de frente y un poco desde arriba. Vector plano con
// contorno de tinta, colores vivos y personajes amables (pensada para chicos). Sin texto, sin transparencia de fondo y
// sin sombras. Cada uno de los 15 elementos se dibuja centrado en su zona (spots.mjs), así que calzan por construcción.
// Regla: lo decorativo nunca repite un elemento con zona (no hay camalotes, irupés ni troncos sueltos fuera de su zona),
// para que tocar algo que parece un elemento siempre cuente.

const C = {
  ink: "#16201B",
  cielo: "#9ED8F5", cieloAlto: "#7CC6EE", nube: "#FFFFFF", sol: "#FFD23F", solRayo: "#FFE58A",
  monte: "#3FA34D", monteOsc: "#2B7A3A", monteClaro: "#6CC45A", palma: "#5DB04E", tronco: "#8A5A2B",
  pasto: "#7BC950", pastoOsc: "#4E9A3A", pastoClaro: "#A6DD6B",
  barranca: "#D9893B", barrancaOsc: "#B3672A", tierra: "#8C5523", arena: "#EBC98B",
  agua: "#3FA7C4", aguaOsc: "#2E8BA8", aguaClaro: "#7CCDE0", brillo: "#D8F3FA",
  te: "#7A4A1E", teOsc: "#5C3512",
  mint: "#2EE59D", leaf: "#1FB86F", verdeAlga: "#7BE36A",
  naranja: "#F68E13", amarillo: "#FACD05", rojo: "#E5484D", rosa: "#FF8FB1", lila: "#A98BF0", celeste: "#BFE6FF",
  paja: "#E8C77A", pajaOsc: "#C9A253", hueso: "#E6ECE8", limo: "#B07A2A", barro: "#6E4320",
  yacare: "#7DB04B", yacareOsc: "#4E7A2C", yacarePanza: "#D8E8A0",
  carpincho: "#C9853F", carpinchoOsc: "#9A5F27",
};
const S = `stroke="${C.ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const at = (id) => SPOTS.find((s) => s.id === id);
const g = (id, body) => {
  const s = at(id);
  return `<g transform="translate(${s.x} ${s.y})" ${S}>${body}</g>`;
};

/* ======================= fondo ======================= */
const SHORE_FAR = 262; // borde del agua en la costa del fondo
const SHORE_NEAR = 772; // borde del agua en la orilla de adelante

const cielo = `
<rect width="${W}" height="${H}" fill="${C.agua}"/>
<rect width="${W}" height="190" fill="${C.cielo}"/>
<rect width="${W}" height="54" fill="${C.cieloAlto}"/>
<g ${S}>
  <g transform="translate(624 58)">
    ${Array.from({ length: 10 }, (_, i) => `<path d="M0 -40 v-12" transform="rotate(${i * 36})" stroke="${C.solRayo}" stroke-width="6"/>`).join("")}
    <circle r="30" fill="${C.sol}"/>
  </g>
  <path d="M120 70 c-18 0 -26 -20 -10 -28 2 -16 24 -22 34 -10 10 -14 36 -10 38 8 16 0 22 22 6 30 z" fill="${C.nube}"/>
  <path d="M372 44 c-14 0 -20 -16 -8 -22 2 -12 18 -16 26 -8 8 -10 28 -8 30 6 12 0 16 16 4 24 z" fill="${C.nube}"/>
</g>
<g fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round">
  <path d="M236 76 q8 -8 16 0 q8 -8 16 0"/>
  <path d="M276 96 q6 -6 12 0 q6 -6 12 0"/>
  <path d="M486 86 q7 -7 14 0 q7 -7 14 0"/>
</g>`;

// Monte del fondo: lomas, árboles redondos y dos palmeras yatay.
const tree = (x, y, r, fill) => `<path d="M${x} ${y + r * 0.9} v${r * 0.6}" stroke="${C.tronco}" stroke-width="6"/><circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const palm = (x, y, h) => `
  <path d="M${x} ${y} q4 ${-h / 2} -2 ${-h}" fill="none" stroke="${C.tronco}" stroke-width="7"/>
  <g transform="translate(${x - 2} ${y - h})" fill="${C.palma}">
    <path d="M0 0 c-14 -12 -30 -10 -38 2 c12 -4 24 -2 38 -2 z"/>
    <path d="M0 0 c14 -12 30 -10 38 2 c-12 -4 -24 -2 -38 -2 z"/>
    <path d="M0 0 c-6 -16 -2 -28 6 -34 c-2 10 -2 22 -6 34 z"/>
    <path d="M0 0 c-16 2 -28 12 -30 24 c8 -10 18 -18 30 -24 z"/>
    <path d="M0 0 c16 2 28 12 30 24 c-8 -10 -18 -18 -30 -24 z"/>
  </g>`;
const monte = `
<g ${S}>
  <path d="M0 150 c60 -34 120 -40 190 -22 c50 -26 120 -30 180 -8 c60 -28 140 -26 200 -4 c50 -14 110 -12 150 4 V200 H0 z" fill="${C.monteOsc}"/>
  ${tree(36, 128, 26, C.monte)}${tree(196, 120, 24, C.monteClaro)}${tree(392, 122, 28, C.monte)}${tree(440, 132, 20, C.monteClaro)}${tree(700, 126, 26, C.monte)}
  ${palm(350, 150, 62)}${palm(520, 146, 56)}
</g>`;

// Costa del fondo: barranca naranja a la izquierda (donde asoma la basura), pasto y arena hasta el agua.
const costaFondo = `
<g ${S}>
  <path d="M0 150 H${W} V${SHORE_FAR - 20} c-40 10 -80 22 -130 24 c-50 2 -80 -4 -130 0 c-60 6 -100 14 -170 12 c-60 -2 -110 -10 -150 -18 c-40 -8 -70 -10 -140 -4 z" fill="${C.pasto}"/>
  <path d="M0 140 c40 -6 90 -6 150 6 c30 6 50 20 56 40 c6 22 -4 44 -24 56 c-30 18 -80 20 -120 14 c-30 -4 -50 -10 -62 -14 z" fill="${C.barranca}"/>
  <path d="M0 228 c40 8 90 10 136 2 c26 -4 40 -14 44 -26" fill="none" stroke="${C.barrancaOsc}" stroke-width="6"/>
  <path d="M10 170 h40 M70 184 h30 M24 206 h26" stroke="${C.barrancaOsc}" stroke-width="5"/>
  <path d="M0 ${SHORE_FAR - 6} c80 14 170 18 260 10 c70 -6 130 -6 200 4 c90 12 170 8 260 -8 V${SHORE_FAR + 10} H0 z" fill="${C.arena}"/>
</g>
<g fill="none" stroke="${C.pastoOsc}" stroke-width="4" stroke-linecap="round">
  <path d="M380 220 l-4 -12 M386 220 l2 -14 M392 220 l6 -10"/>
  <path d="M690 236 l-4 -12 M696 236 l2 -14 M702 236 l6 -10"/>
  <path d="M520 212 l-4 -10 M526 212 l2 -12"/>
</g>`;

// Laguna: brillos y ondas suaves (sin elementos que se parezcan a un elemento con zona).
let ondas = "";
const waves = [
  [210, 300, 60], [430, 300, 46], [70, 430, 40], [180, 450, 50], [400, 560, 46], [530, 600, 40],
  [80, 620, 36], [330, 720, 50], [500, 740, 40], [700, 470, 30], [160, 760, 36],
];
for (const [x, y, w] of waves) {
  ondas += `<path d="M${x} ${y} q${w / 4} -8 ${w / 2} 0 t${w / 2} 0" fill="none" stroke="${C.aguaClaro}" stroke-width="4" stroke-linecap="round"/>`;
}
const laguna = `
<path d="M0 ${SHORE_FAR + 10} H${W} V${SHORE_NEAR} H0 z" fill="${C.agua}"/>
<path d="M0 ${SHORE_FAR + 10} c120 12 260 14 380 6 c120 -8 230 -4 340 8 V320 H0 z" fill="${C.aguaClaro}" opacity="0.45"/>
${ondas}
<g fill="${C.brillo}">
  <ellipse cx="520" cy="420" rx="16" ry="4"/><ellipse cx="160" cy="600" rx="12" ry="3"/><ellipse cx="560" cy="660" rx="14" ry="3.5"/>
</g>`;

// Orilla de adelante: pasto verde con juncos sanos y florcitas.
const reed = (x, y, h, lean) => `<path d="M${x} ${y} q${lean} ${-h / 2} ${lean * 1.6} ${-h}" fill="none" stroke="${C.leaf}" stroke-width="6" stroke-linecap="round"/>`;
const cattail = (x, y, h, lean) => `${reed(x, y, h, lean)}<rect x="${x + lean * 1.6 - 5}" y="${y - h - 4}" width="10" height="22" rx="5" fill="${C.tronco}" stroke="${C.ink}" stroke-width="3"/>`;
const flower = (x, y, fill) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map((a) => `<circle cx="0" cy="-6" r="5" fill="${fill}" transform="rotate(${a})"/>`).join("")}<circle r="4" fill="${C.amarillo}"/></g>`;
const orilla = `
<g ${S}>
  <path d="M0 ${SHORE_NEAR} c90 -12 180 -14 270 -4 c90 10 170 8 260 -4 c70 -8 130 -6 190 2 V${H} H0 z" fill="${C.pasto}"/>
  <path d="M0 ${SHORE_NEAR + 2} c90 -12 180 -14 270 -4 c90 10 170 8 260 -4 c70 -8 130 -6 190 2" fill="none" stroke="${C.arena}" stroke-width="8"/>
  <path d="M0 860 c120 -10 240 -6 360 2 c120 8 240 4 360 -4 V${H} H0 z" fill="${C.pastoClaro}"/>
</g>
<g ${S}>
  ${cattail(30, 870, 96, -4)}${cattail(58, 876, 120, 3)}${reed(84, 880, 84, 8)}${reed(14, 884, 70, -8)}
  ${cattail(664, 872, 110, -5)}${cattail(694, 878, 92, 4)}${reed(640, 884, 76, -10)}${reed(712, 886, 64, 6)}
  ${flower(150, 836, C.rosa)}${flower(198, 868, C.lila)}${flower(520, 840, C.rosa)}${flower(576, 874, C.celeste)}${flower(470, 884, C.amarillo)}
</g>`;

/* ======================= los 15 elementos ======================= */
const E = [];

// SEÑALES ---------------------------------------------------------------------------------------------------------

// Basura enterrada que asoma en la barranca: bolsa, botella, lata y una pila.
E.push(g("buried-waste", `
  <path d="M-56 30 c6 -16 18 -24 32 -24 8 -10 26 -12 38 -4 12 -6 26 -2 32 8 4 6 6 14 6 20 z" fill="${C.tierra}"/>
  <path d="M-40 26 l6 -42 a9 9 0 0 1 18 0 l5 42 z" fill="${C.nube}"/>
  <path d="M-26 -36 h10" stroke-width="5"/>
  <path d="M-6 26 c-6 -20 2 -36 16 -38 12 -2 22 10 18 22 l-4 16 z" fill="${C.celeste}"/>
  <path d="M8 -10 l6 -8 l6 8" fill="none"/>
  <rect x="24" y="-2" width="20" height="28" rx="4" fill="${C.rojo}"/>
  <path d="M24 8 h20" stroke-width="3"/>
  <rect x="-54" y="4" width="12" height="22" rx="3" fill="${C.amarillo}" transform="rotate(-24 -48 15)"/>
  <path d="M-50 2 v-4" transform="rotate(-24 -48 15)" stroke-width="4"/>
  <path d="M-52 34 c22 -6 50 -6 74 0" stroke="${C.barrancaOsc}" stroke-width="5" fill="none"/>`));

// Franja de juncos secos en la costa: amarillo pajizo y doblados, entre pasto verde.
const dry = (x, h, lean) => `
  <path d="M${x} 34 C${x + lean * 0.3} 0 ${x + lean} ${-h * 0.6} ${x + lean} ${-h}" stroke="${C.ink}" stroke-width="11" fill="none" stroke-linecap="round"/>
  <path d="M${x} 34 C${x + lean * 0.3} 0 ${x + lean} ${-h * 0.6} ${x + lean} ${-h}" stroke="${C.paja}" stroke-width="6" fill="none" stroke-linecap="round"/>
  <path d="M${x + lean} ${-h} c${lean > 0 ? 10 : -10} 2 ${lean > 0 ? 16 : -16} 10 ${lean > 0 ? 16 : -16} 20" stroke="${C.ink}" stroke-width="9" fill="none" stroke-linecap="round"/>
  <path d="M${x + lean} ${-h} c${lean > 0 ? 10 : -10} 2 ${lean > 0 ? 16 : -16} 10 ${lean > 0 ? 16 : -16} 20" stroke="${C.pajaOsc}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
E.push(g("dead-vegetation", `
  <path d="M-58 36 c30 -10 80 -10 116 0 z" fill="${C.pajaOsc}"/>
  ${dry(-40, 34, -8)}${dry(-22, 50, 6)}${dry(-4, 30, -10)}${dry(14, 46, 10)}${dry(32, 34, -6)}${dry(46, 24, 8)}`));

// Floración de algas: mancha verde intensa con grumos, pegada a la costa izquierda.
E.push(g("algae-bloom", `
  <path d="M-50 4 c-6 -22 10 -36 30 -32 10 -16 34 -14 42 2 16 0 24 18 14 30 4 16 -12 28 -30 26 -14 8 -32 4 -38 -8 -12 0 -18 -8 -18 -18 z" fill="${C.verdeAlga}"/>
  <g fill="${C.leaf}" stroke="none">
    <circle cx="-16" cy="-6" r="10"/><circle cx="12" cy="6" r="8"/><circle cx="2" cy="-18" r="6"/><circle cx="-24" cy="16" r="5"/>
  </g>
  <circle cx="-42" cy="-26" r="7" fill="${C.verdeAlga}"/>
  <circle cx="36" cy="28" r="6" fill="${C.verdeAlga}"/>`));

// Película aceitosa: manchas de arcoíris sobre el agua.
E.push(g("oil-sheen", `
  <path d="M-56 4 c-6 -24 18 -38 42 -35 18 -12 40 -7 48 9 9 18 -4 35 -27 40 -28 6 -58 2 -63 -14 z" fill="${C.lila}"/>
  <g stroke="none">
    <path d="M-42 4 c-4 -16 12 -26 30 -24 12 -8 28 -4 34 7 6 12 -3 23 -20 26 -19 4 -42 1 -44 -9 z" fill="${C.rosa}"/>
    <path d="M-26 5 c-2 -10 9 -16 21 -15 8 -5 18 -2 21 5 4 8 -3 15 -13 17 -12 2 -27 0 -29 -7 z" fill="${C.amarillo}"/>
    <ellipse cx="-6" cy="4" rx="10" ry="5" fill="${C.mint}"/>
  </g>
  <path d="M-36 -12 c10 -6 22 -8 32 -6" stroke="${C.nube}" stroke-width="4" fill="none"/>`));

// Espuma que no se deshace, juntada contra la costa.
E.push(g("persistent-foam", `
  <path d="M-46 12 c-8 -12 -2 -26 12 -28 0 -14 17 -21 28 -14 10 -11 27 -6 31 8 14 1 20 15 12 26 -6 10 -21 14 -40 13 -22 -1 -38 2 -43 -5 z" fill="${C.nube}"/>
  <g fill="none" stroke="${C.aguaOsc}" stroke-width="3">
    <circle cx="-18" cy="-4" r="8"/><circle cx="4" cy="-10" r="6"/><circle cx="20" cy="2" r="7"/><circle cx="-2" cy="8" r="5"/>
  </g>
  <circle cx="-42" cy="22" r="7" fill="${C.nube}"/>
  <circle cx="34" cy="22" r="6" fill="${C.nube}"/>
  <circle cx="44" cy="8" r="4" fill="${C.nube}"/>`));

// Dos peces flotando panza arriba (ojos en cruz).
const fish = `
  <path d="M-20 0 c4 -14 18 -22 32 -22 12 0 22 6 26 15 2 4 2 9 0 13 -4 9 -14 15 -26 15 -15 0 -28 -8 -32 -21 z" fill="${C.hueso}"/>
  <path d="M-20 0 l-18 -15 c-2 -2 -4 -1 -4 2 l0 26 c0 3 2 4 4 2 z" fill="${C.hueso}"/>
  <path d="M-6 8 c10 4 22 4 32 -2" fill="none" stroke-width="2.6"/>
  <path d="M26 -10 l8 8 M34 -10 l-8 8" stroke-width="3.4"/>
  <path d="M2 -22 c6 -6 14 -6 18 -2" fill="${C.hueso}"/>`;
E.push(g("dead-fish", `
  <path d="M-52 22 q12 -6 24 0 t24 0 t24 0 t24 0" fill="none" stroke="${C.aguaClaro}" stroke-width="4"/>
  <g transform="translate(-10 -16) rotate(10)">${fish}</g>
  <g transform="translate(14 18) rotate(-12) scale(0.78)">${fish}</g>`));

// Burbujeo desde el fondo: burbujas en columna sobre una mancha de barro.
E.push(g("bottom-bubbling", `
  <path d="M-30 36 c18 -7 40 -6 58 2" stroke="${C.limo}" stroke-width="9" fill="none"/>
  <g fill="${C.brillo}">
    <circle cx="-8" cy="26" r="5"/><circle cx="6" cy="12" r="7"/><circle cx="-12" cy="-2" r="9"/>
    <circle cx="10" cy="-18" r="11"/><circle cx="-6" cy="-36" r="7"/><circle cx="18" cy="-40" r="5"/>
  </g>
  <g fill="none" stroke="${C.nube}" stroke-width="3"><path d="M-15 -5 a4 4 0 0 1 4 -4"/><path d="M6 -22 a5 5 0 0 1 5 -5"/></g>`));

// Mancha turbia junto a la orilla de adelante.
E.push(g("murky-patch", `
  <g stroke="none">
    <path d="M-52 8 c-5 -28 20 -42 46 -36 17 -10 40 -2 43 16 3 20 -16 36 -43 37 -26 1 -44 -5 -46 -17 z" fill="${C.limo}"/>
    <path d="M-34 2 c-3 -15 14 -23 30 -19 11 -5 23 0 25 11 2 12 -10 20 -28 20 -15 0 -25 -4 -27 -12 z" fill="${C.tierra}"/>
    <circle cx="-44" cy="28" r="9" fill="${C.limo}"/>
    <circle cx="36" cy="-24" r="7" fill="${C.limo}"/>
    <circle cx="22" cy="32" r="6" fill="${C.limo}"/>
  </g>
  <path d="M-52 8 c-5 -28 20 -42 46 -36 17 -10 40 -2 43 16" fill="none" stroke-width="3" stroke-dasharray="2 10"/>`));

// DISTRACTORES (sanos) --------------------------------------------------------------------------------------------

// Barro removido en la orilla del fondo, con huellas.
E.push(g("stirred-mud", `
  <path d="M-48 4 c-5 -20 12 -31 31 -28 12 -10 31 -7 38 5 12 2 17 15 11 24 -6 11 -24 17 -44 16 -20 -1 -33 -7 -36 -17 z" fill="${C.barro}"/>
  <g fill="${C.arena}" stroke="none">
    <ellipse cx="-18" cy="0" rx="8" ry="6.5"/><ellipse cx="-25" cy="-12" rx="4" ry="3.4"/><ellipse cx="-13" cy="-13" rx="4" ry="3.4"/>
    <ellipse cx="14" cy="8" rx="8" ry="6.5"/><ellipse cx="8" cy="-4" rx="4" ry="3.4"/><ellipse cx="19" cy="-5" rx="4" ry="3.4"/>
  </g>`));

// Carpincho sentado en la costa, mirando a la izquierda (hacia la laguna).
E.push(g("capybara", `
  <g transform="translate(2 6)">
    <path d="M-48 4 C-48 -14 -38 -26 -20 -30 C-4 -33 12 -33 24 -30 C34 -28 42 -20 46 -10 C50 0 48 12 40 18 L-34 18 C-44 18 -48 12 -48 4 Z" fill="${C.carpincho}"/>
    <path d="M-30 -24 c-14 -2 -28 2 -34 12 -6 10 -2 22 10 24 l20 0" fill="${C.carpincho}"/>
    <circle cx="-26" cy="-30" r="7" fill="${C.carpinchoOsc}"/>
    <circle cx="-44" cy="-14" r="4" fill="${C.ink}" stroke="none"/>
    <circle cx="-42.5" cy="-15.5" r="1.4" fill="${C.nube}" stroke="none"/>
    <ellipse cx="-62" cy="-6" rx="3.6" ry="2.8" fill="${C.ink}" stroke="none"/>
    <path d="M-58 4 c-3 2 -6 2 -8 0" fill="none" stroke-width="2.4"/>
    <circle cx="-48" cy="-4" r="4" fill="${C.rosa}" stroke="none" opacity="0.8"/>
    <path d="M-30 18 v12 M-10 18 v12 M16 18 v12 M34 18 v12" stroke-width="7"/>
  </g>`));

// Agua color té bajo la sombra de la costa, con hojas que la tiñen.
E.push(g("tannin-water", `
  <path d="M-60 2 c-5 -27 20 -43 47 -39 18 -12 44 -5 52 12 10 20 -5 40 -31 46 -30 7 -64 1 -68 -19 z" fill="${C.te}"/>
  <path d="M-44 -2 c-3 -17 14 -27 33 -24 11 -7 28 -3 33 8 6 12 -4 25 -22 29 -20 4 -42 0 -44 -13 z" fill="${C.teOsc}" stroke="none"/>
  <g transform="translate(-24 -14) rotate(-20)"><path d="M0 0 c6 -8 18 -8 22 0 c-4 8 -16 8 -22 0 z" fill="${C.naranja}"/><path d="M0 0 h22" stroke-width="2"/></g>
  <g transform="translate(14 10) rotate(30)"><path d="M0 0 c6 -8 18 -8 22 0 c-4 8 -16 8 -22 0 z" fill="${C.amarillo}"/><path d="M0 0 h22" stroke-width="2"/></g>
  <g transform="translate(-6 18) rotate(-50)"><path d="M0 0 c5 -6 14 -6 17 0 c-3 6 -12 6 -17 0 z" fill="${C.naranja}"/></g>`));

// Camalotes: matas flotantes con su flor lila.
const cam = (x, y, r, fill) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.78}" fill="${fill}"/>`;
E.push(g("camalote", `
  ${cam(-24, 12, 20, C.leaf)}${cam(22, 14, 18, C.leaf)}${cam(-2, 22, 22, C.mint)}${cam(-28, -6, 16, C.mint)}${cam(16, -6, 17, C.leaf)}
  <path d="M-2 -6 v-16" stroke-width="5"/>
  <g transform="translate(-2 -32)">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-8" rx="6" ry="9" fill="${C.lila}" transform="rotate(${a})"/>`).join("")}<circle r="4" fill="${C.amarillo}"/></g>`));

// Irupé: dos hojas redondas con borde levantado y una flor blanca y rosa.
const leaf = (x, y, r) => `
  <g transform="translate(${x} ${y})">
    <circle r="${r}" fill="${C.leaf}"/>
    <circle r="${r - 6}" fill="${C.mint}" stroke-width="2.4"/>
    <g stroke="${C.leaf}" stroke-width="2.4"><path d="M0 ${-(r - 6)} V${r - 6} M${-(r - 6)} 0 H${r - 6}"/></g>
  </g>`;
E.push(g("irupe", `
  ${leaf(-18, 8, 34)}${leaf(28, -16, 22)}
  <g transform="translate(26 22)">
    ${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="0" cy="-10" rx="6" ry="11" fill="${C.nube}" transform="rotate(${a})"/>`).join("")}
    ${[30, 150, 270].map((a) => `<ellipse cx="0" cy="-7" rx="4" ry="7" fill="${C.rosa}" transform="rotate(${a})"/>`).join("")}
    <circle r="4" fill="${C.amarillo}"/>
  </g>`));

// Tronco sumergido con una rama que asoma y un pececito sano escondido.
E.push(g("sunken-log", `
  <g transform="rotate(-14)">
    <path d="M-48 -13 h82 a13 13 0 0 1 0 26 h-82 a13 13 0 0 1 0 -26 z" fill="${C.aguaOsc}"/>
    <ellipse cx="-48" cy="0" rx="9" ry="13" fill="${C.tronco}"/>
    <ellipse cx="-48" cy="0" rx="4" ry="6" fill="none" stroke-width="2"/>
    <path d="M-22 -6 h44 M-16 7 h36" stroke="${C.ink}" stroke-width="2.6"/>
    <path d="M28 -12 l14 -20" stroke="${C.tronco}" stroke-width="7"/>
    <path d="M28 -12 l14 -20" fill="none" stroke-width="3" stroke-dasharray="0.1 0"/>
  </g>
  <g transform="translate(-6 30)">
    <path d="M-10 0 c4 -6 14 -7 20 0 c-6 7 -16 6 -20 0 z" fill="${C.naranja}"/>
    <path d="M-10 0 l-6 -5 v10 z" fill="${C.naranja}"/>
    <circle cx="5" cy="-1" r="1.6" fill="${C.ink}" stroke="none"/>
  </g>`));

// Yacaré tomando sol en la orilla de adelante, con cara simpática.
E.push(g("caiman", `
  <path d="M-12 -16 C-32 -16 -52 -12 -66 -4 C-69 -2 -69 2 -66 4 C-52 12 -32 16 -12 16 Z" fill="${C.yacare}"/>
  <path d="M-12 -17 L-24 -34 L-13 -36 L-2 -19 Z" fill="${C.yacare}"/>
  <path d="M-12 17 L-24 34 L-13 36 L-2 19 Z" fill="${C.yacare}"/>
  <path d="M20 -17 L30 -34 L40 -30 L30 -14 Z" fill="${C.yacare}"/>
  <path d="M20 17 L30 34 L40 30 L30 14 Z" fill="${C.yacare}"/>
  <ellipse cx="6" cy="0" rx="28" ry="19" fill="${C.yacare}"/>
  <path d="M26 -14 C38 -16 50 -14 58 -9 C64 -5 64 5 58 9 C50 14 38 16 26 14 Z" fill="${C.yacare}"/>
  <g fill="${C.yacareOsc}" stroke="none">
    <circle cx="-18" cy="-7" r="3"/><circle cx="-32" cy="-5" r="3"/><circle cx="-46" cy="-3" r="2.6"/>
    <circle cx="-18" cy="7" r="3"/><circle cx="-32" cy="5" r="3"/><circle cx="-46" cy="3" r="2.6"/>
    <circle cx="0" cy="-8" r="3.4"/><circle cx="12" cy="-8" r="3.4"/><circle cx="0" cy="8" r="3.4"/><circle cx="12" cy="8" r="3.4"/>
  </g>
  <circle cx="42" cy="-9" r="6" fill="${C.nube}"/>
  <circle cx="42" cy="9" r="6" fill="${C.nube}"/>
  <circle cx="44" cy="-9" r="3" fill="${C.ink}" stroke="none"/>
  <circle cx="44" cy="9" r="3" fill="${C.ink}" stroke="none"/>
  <path d="M58 -3 h3 M58 3 h3" stroke-width="3"/>
  <path d="M50 -14 c4 -2 8 -2 10 0" fill="none" stroke-width="2.4"/>`));

mkdirSync("out", { recursive: true });
writeFileSync(
  "out/scene.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
${cielo}
${monte}
${costaFondo}
${laguna}
${orilla}
${E.join("\n")}
</svg>
`,
);
console.log("scene.svg  " + W + "x" + H);
