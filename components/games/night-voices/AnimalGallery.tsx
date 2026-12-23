"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Lightbox } from "@/components/ui/Lightbox";
import { ANIMAL_IDS, type AnimalId } from "@/lib/games/night-voices/data";
import { GALLERY, type Credit } from "@/lib/games/night-voices/gallery";
import { ANIMALS } from "@/lib/games/night-voices/meta";

// "Los animales de la noche": the eight animals of Voces de la noche, with a real photo and their real voice, so kids
// can meet them before (or after) the outing. Shown under the game stage while Voces de la noche is the open topic.
// One voice at a time (a new one stops the previous); a photo opens the full-screen gallery. Credits under each card
// (CC BY / CC BY-SA need author, license and changes). No transforms and no data-cursor, like the rest of #jugar.
export function AnimalGallery() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<AnimalId | null>(null);
  const [open, setOpen] = useState<number | null>(null);

  useEffect(
    () => () => {
      audio.current?.pause();
      audio.current = null;
    },
    [],
  );

  const toggle = (id: AnimalId) => {
    audio.current?.pause();
    if (playing === id) {
      setPlaying(null);
      return;
    }
    const element = new Audio(GALLERY[id].sound.src);
    element.onended = () => setPlaying((current) => (current === id ? null : current));
    element.onerror = () => setPlaying((current) => (current === id ? null : current));
    audio.current = element;
    setPlaying(id);
    element.play().catch(() => setPlaying((current) => (current === id ? null : current)));
  };

  const slides = ANIMAL_IDS.map((id) => ({
    src: GALLERY[id].photo.src,
    alt: GALLERY[id].photo.alt,
    caption: `${ANIMALS[id].name} (${GALLERY[id].scientificName}) · Foto: ${creditText(GALLERY[id].photo.credit)}`,
  }));

  return (
    <section aria-labelledby="night-gallery-title" data-testid="night-gallery" className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <span className="eyebrow text-mute">Voces de la noche · Conocelos</span>
        <h3 id="night-gallery-title" className="title-display m-0 text-[clamp(30px,3.4vw,48px)] leading-[0.95] text-head">
          Los animales de la noche
        </h3>
        <p className="m-0 max-w-[640px] text-[16px] leading-[1.5] text-mute [text-wrap:pretty]">
          Mirá cómo son y escuchá su voz de verdad, grabada en la naturaleza. Así los reconocés en la salida nocturna.
        </p>
      </header>

      <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 min-[520px]:grid-cols-2 lg:grid-cols-4">
        {ANIMAL_IDS.map((id, i) => {
          const animal = GALLERY[id];
          const info = ANIMALS[id];
          const isPlaying = playing === id;
          return (
            <li key={id} data-gallery-animal={id} className="flex flex-col overflow-hidden rounded-[12px] border border-rule bg-page">
              <button
                type="button"
                onClick={() => setOpen(i)}
                aria-label={`Ver la foto de ${info.name} en pantalla completa`}
                className="relative block aspect-[4/3] w-full cursor-zoom-in overflow-hidden border-0 bg-night p-0"
              >
                <Image src={animal.photo.src} alt={animal.photo.alt} fill sizes="(min-width: 1024px) 280px, (min-width: 520px) 45vw, 100vw" className="object-cover" />
              </button>
              <div className="flex flex-1 flex-col gap-2 p-4">
                <span className="title-display text-[24px] leading-none text-head">{info.name}</span>
                <span className="text-[13px] italic text-mute">{animal.scientificName}</span>
                <p className="m-0 text-[14px] leading-snug text-mute">{info.sound}</p>
                <button
                  type="button"
                  onClick={() => toggle(id)}
                  aria-pressed={isPlaying}
                  data-gallery-play={id}
                  className={`mt-auto inline-flex items-center gap-2 self-start rounded-full px-4 py-2 text-[14px] font-semibold transition-colors duration-200 ${
                    isPlaying ? "bg-head text-page" : "bg-mint text-night hover:bg-head hover:text-page"
                  }`}
                >
                  <span aria-hidden="true">{isPlaying ? "■" : "▶"}</span>
                  {isPlaying ? "Parar" : `Escuchar ${info.name.toLowerCase().startsWith("ranas") ? "las ranas" : "su voz"}`}
                </button>
                <p className="m-0 pt-1 text-[11px] leading-snug text-mute">
                  Foto: <CreditLink credit={animal.photo.credit} />
                  <br />
                  Sonido: <CreditLink credit={animal.sound.credit} />
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="m-0 text-[12px] leading-snug text-mute">
        Fotos y grabaciones de iNaturalist. Las fotos están achicadas; las grabaciones, recortadas, filtradas y con el volumen
        parejo. Se usan en el juego y en esta galería.
      </p>

      {open !== null && <Lightbox title="Los animales de la noche" slides={slides} index={open} onIndexChange={setOpen} onClose={() => setOpen(null)} />}
    </section>
  );
}

const creditText = (credit: Credit) => `${credit.author} (${credit.license})`;

function CreditLink({ credit }: { credit: Credit }) {
  return (
    <a href={credit.url} target="_blank" rel="noopener noreferrer" className="underline decoration-rule underline-offset-2 hover:text-head">
      {creditText(credit)}
    </a>
  );
}
