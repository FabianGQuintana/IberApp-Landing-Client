# Grabaciones de Voces de la noche

Los ocho animales usan una grabación real (lista `RECORDINGS` en `lib/games/night-voices/voices.ts`). La voz
sintetizada con Web Audio queda de respaldo: suena si la grabación todavía no cargó o no se pudo decodificar. Las
mismas grabaciones suenan en la galería "Los animales de la noche" (debajo del juego), junto con las fotos de
`public/img/fauna/`; los créditos que se muestran ahí salen de `lib/games/night-voices/gallery.ts`. Para cambiar una
grabación:

1. Conseguí una grabación con licencia libre (por ejemplo CC BY o CC BY-SA en [iNaturalist](https://www.inaturalist.org), [xeno-canto](https://xeno-canto.org) o
   Wikimedia Commons). Revisá la licencia: CC BY-NC sirve solo si el proyecto no tiene fines de lucro.
2. Recortala a 3–6 segundos, exportala a MP3 mono de 64–96 kbps (≈ 30–60 KB) y guardala acá con el id del animal:
   `urutau.mp3`, `barn-owl.mp3`, `great-horned-owl.mp3`, `pauraque.mp3`, `limpkin.mp3`, `maned-wolf.mp3`,
   `frogs.mp3`, `lapwing.mp3`.
3. Agregá el id a `RECORDINGS` en `lib/games/night-voices/voices.ts` (solo se piden los que están en esa lista).
4. Anotá abajo autor, licencia y enlace de cada grabación, y actualizá su crédito en `lib/games/night-voices/gallery.ts`
   (se muestra en la galería): la atribución es obligatoria.

`npm run dev` y `npm run build` copian estos archivos a `public/games/night-voices/` (`scripts/copy-audio.mjs`).

## Atribuciones

Todas vienen de observaciones de [iNaturalist](https://www.inaturalist.org). Cambios: recortadas a 3–6 s, filtradas
(pasa altos o pasa banda para sacar ruido fuera de la voz), con fundido de entrada y salida y volumen normalizado
(EBU R128, −16 LUFS), en MP3 mono de 80 kbps.

| Animal | Archivo | Autor | Licencia | Fuente | Lugar |
| --- | --- | --- | --- | --- | --- |
| Urutaú | `urutau.mp3` | RAP | CC BY 4.0 | [observación 70318438](https://www.inaturalist.org/observations/70318438) | Parque Nacional El Palmar, Entre Ríos |
| Lechuza de campanario | `barn-owl.mp3` | Valentín Alfano | CC BY 4.0 | [observación 79285224](https://www.inaturalist.org/observations/79285224) | Bahía Blanca, Buenos Aires |
| Ñacurutú | `great-horned-owl.mp3` | Julia Ariadna | CC0 | [observación 235838072](https://www.inaturalist.org/observations/235838072) | Diamante, Entre Ríos |
| Curiango | `pauraque.mp3` | Pablo H. Capovilla | CC BY 4.0 | [observación 88836562](https://www.inaturalist.org/observations/88836562) | Gral. Obligado, Santa Fe |
| Carao | `limpkin.mp3` | Eduardo Luis Beltrocco | CC BY 4.0 | [observación 125109571](https://www.inaturalist.org/observations/125109571) | Santa Fe |
| Aguará guazú | `maned-wolf.mp3` | Celso Henrique Varela Rios | CC BY 4.0 | [observación 238325124](https://www.inaturalist.org/observations/238325124) | Minas Gerais, Brasil |
| Ranas del estero (ranita del zarzal) | `frogs.mp3` | Celina Emilia Iratchet | CC0 | [observación 407395985](https://www.inaturalist.org/observations/407395985) | Pinamar, Buenos Aires |
| Tero | `lapwing.mp3` | Eduardo Luis Beltrocco | CC BY 4.0 | [observación 148048765](https://www.inaturalist.org/observations/148048765) | Santa Fe |

### Fotos de la galería (`public/img/fauna/`)

Cambios: achicadas a 800 px de lado mayor, en WebP.

| Animal | Archivo | Autor | Licencia | Fuente |
| --- | --- | --- | --- | --- |
| Urutaú | `urutau.webp` | Hugo Hulsberg | CC0 | [observación 148380042](https://www.inaturalist.org/observations/148380042) |
| Lechuza de campanario | `barn-owl.webp` | Nelson Atencio | CC BY 4.0 | [observación 35935614](https://www.inaturalist.org/observations/35935614) |
| Ñacurutú | `great-horned-owl.webp` | Federico Muñoz | CC0 | [observación 100445376](https://www.inaturalist.org/observations/100445376) |
| Curiango | `pauraque.webp` | Hugo Hulsberg | CC0 | [observación 148318817](https://www.inaturalist.org/observations/148318817) |
| Carao | `limpkin.webp` | Gustavo Cattivelli Caruso | CC BY 4.0 | [observación 279721739](https://www.inaturalist.org/observations/279721739) |
| Aguará guazú | `maned-wolf.webp` | Christopher Borges | CC BY-SA 4.0 | [observación 296114750](https://www.inaturalist.org/observations/296114750) |
| Ranas del estero (ranita del zarzal) | `frogs.webp` | Holger Braun | CC BY 4.0 | [observación 340535610](https://www.inaturalist.org/observations/340535610) |
| Tero | `lapwing.webp` | Douglas Lopes | CC BY 4.0 | [observación 200777207](https://www.inaturalist.org/observations/200777207) |
