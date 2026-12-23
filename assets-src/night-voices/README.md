# Grabaciones de Voces de la noche

El juego sintetiza cada voz con Web Audio (`lib/games/night-voices/voices.ts`), así que funciona sin archivos. Para usar
una grabación real de un animal:

1. Conseguí una grabación con licencia libre (por ejemplo CC BY o CC BY-SA en [xeno-canto](https://xeno-canto.org) o
   Wikimedia Commons). Revisá la licencia: CC BY-NC sirve solo si el proyecto no tiene fines de lucro.
2. Recortala a 3–6 segundos, exportala a MP3 mono de 64–96 kbps (≈ 30–60 KB) y guardala acá con el id del animal:
   `urutau.mp3`, `barn-owl.mp3`, `great-horned-owl.mp3`, `pauraque.mp3`, `limpkin.mp3`, `maned-wolf.mp3`,
   `frogs.mp3`, `lapwing.mp3`.
3. Agregá el id a `RECORDINGS` en `lib/games/night-voices/voices.ts` (solo se piden los que están en esa lista).
4. Anotá abajo autor, licencia y enlace de cada grabación: la atribución es obligatoria.

`npm run dev` y `npm run build` copian estos archivos a `public/games/night-voices/` (`scripts/copy-audio.mjs`).

## Atribuciones

| Animal | Archivo | Autor | Licencia | Fuente |
| --- | --- | --- | --- | --- |
| — | — | — | — | — |
