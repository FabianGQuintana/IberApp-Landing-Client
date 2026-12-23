// Zonas de la escena (px de escena). La escena se dibuja a partir de estas coordenadas: cambiarlas mueve el dibujo.
// Bandas: cielo 0–130 · costa del fondo 130–260 · laguna 260–770 · orilla de adelante 770–900.
export const W = 720, H = 900;
export const SPOTS = [
  // Costa del fondo
  { id:"buried-waste",     kind:"signal",     x:112, y:196, r:58 },
  { id:"dead-vegetation",  kind:"signal",     x:276, y:190, r:56 },
  { id:"stirred-mud",      kind:"distractor", x:462, y:262, r:50 },
  { id:"capybara",         kind:"distractor", x:604, y:186, r:56 },
  // Laguna
  { id:"algae-bloom",      kind:"signal",     x:108, y:346, r:56 },
  { id:"oil-sheen",        kind:"signal",     x:328, y:384, r:58 },
  { id:"tannin-water",     kind:"distractor", x:606, y:366, r:62 },
  { id:"camalote",         kind:"distractor", x:476, y:478, r:56 },
  { id:"persistent-foam",  kind:"signal",     x:96,  y:526, r:56 },
  { id:"dead-fish",        kind:"signal",     x:272, y:552, r:58 },
  { id:"irupe",            kind:"distractor", x:620, y:566, r:58 },
  { id:"sunken-log",       kind:"distractor", x:436, y:650, r:54 },
  { id:"bottom-bubbling",  kind:"signal",     x:196, y:690, r:54 },
  { id:"murky-patch",      kind:"signal",     x:604, y:716, r:58 },
  // Orilla de adelante
  { id:"caiman",           kind:"distractor", x:350, y:818, r:54 },
];
