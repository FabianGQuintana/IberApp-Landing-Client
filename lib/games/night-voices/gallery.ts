import type { AnimalId } from "./data";

// night-voices gallery: the photo and the recording of each animal of the game, with their credits. Pure data.
//
// Every file comes from iNaturalist observations under CC BY, CC BY-SA or CC0. Photos: resized to 800 px (WebP) in
// public/img/fauna/. Recordings: trimmed to 3–6 s, filtered (noise below/above the voice) and level-normalized, in
// assets-src/night-voices/ (README there). CC BY and CC BY-SA require the author, the license and the changes: they
// are shown under each card.

export interface Credit {
  author: string;
  license: "CC BY 4.0" | "CC BY-SA 4.0" | "CC0";
  /** The iNaturalist observation the file comes from. */
  url: string;
}

export interface GalleryAnimal {
  scientificName: string;
  photo: { src: string; alt: string; credit: Credit };
  sound: { src: string; credit: Credit };
}

const obs = (id: number) => `https://www.inaturalist.org/observations/${id}`;
const photo = (id: AnimalId) => `/img/fauna/${id}.webp`;
const sound = (id: AnimalId) => `/games/night-voices/${id}.mp3`;

export const GALLERY: Record<AnimalId, GalleryAnimal> = {
  urutau: {
    scientificName: "Nyctibius griseus",
    photo: { src: photo("urutau"), alt: "Urutaú quieto sobre una rama seca, camuflado como si fuera parte del tronco", credit: { author: "Hugo Hulsberg", license: "CC0", url: obs(148380042) } },
    sound: { src: sound("urutau"), credit: { author: "RAP", license: "CC BY 4.0", url: obs(70318438) } },
  },
  "barn-owl": {
    scientificName: "Tyto furcata",
    photo: { src: photo("barn-owl"), alt: "Lechuza de campanario de cara blanca en forma de corazón", credit: { author: "Nelson Atencio", license: "CC BY 4.0", url: obs(35935614) } },
    sound: { src: sound("barn-owl"), credit: { author: "Valentín Alfano", license: "CC BY 4.0", url: obs(79285224) } },
  },
  "great-horned-owl": {
    scientificName: "Bubo nacurutu",
    photo: { src: photo("great-horned-owl"), alt: "Ñacurutú entre las hojas, con sus penachos de plumas como orejas", credit: { author: "Federico Muñoz", license: "CC0", url: obs(100445376) } },
    sound: { src: sound("great-horned-owl"), credit: { author: "Julia Ariadna", license: "CC0", url: obs(235838072) } },
  },
  pauraque: {
    scientificName: "Nyctidromus albicollis",
    photo: { src: photo("pauraque"), alt: "Curiango echado en el suelo de tierra, del mismo color que las hojas secas", credit: { author: "Hugo Hulsberg", license: "CC0", url: obs(148318817) } },
    sound: { src: sound("pauraque"), credit: { author: "Pablo H. Capovilla", license: "CC BY 4.0", url: obs(88836562) } },
  },
  limpkin: {
    scientificName: "Aramus guarauna",
    photo: { src: photo("limpkin"), alt: "Carao de plumas oscuras caminando entre las plantas del estero", credit: { author: "Gustavo Cattivelli Caruso", license: "CC BY 4.0", url: obs(279721739) } },
    sound: { src: sound("limpkin"), credit: { author: "Eduardo Luis Beltrocco", license: "CC BY 4.0", url: obs(125109571) } },
  },
  "maned-wolf": {
    scientificName: "Chrysocyon brachyurus",
    photo: { src: photo("maned-wolf"), alt: "Aguará guazú de pelaje rojizo y patas largas y negras en el pastizal", credit: { author: "Christopher Borges", license: "CC BY-SA 4.0", url: obs(296114750) } },
    sound: { src: sound("maned-wolf"), credit: { author: "Celso Henrique Varela Rios", license: "CC BY 4.0", url: obs(238325124) } },
  },
  frogs: {
    scientificName: "Boana pulchella",
    photo: { src: photo("frogs"), alt: "Ranita del zarzal, verde, prendida de una hoja", credit: { author: "Holger Braun", license: "CC BY 4.0", url: obs(340535610) } },
    sound: { src: sound("frogs"), credit: { author: "Celina Emilia Iratchet", license: "CC0", url: obs(407395985) } },
  },
  lapwing: {
    scientificName: "Vanellus chilensis",
    photo: { src: photo("lapwing"), alt: "Tero de pecho negro y patas rojas parado en el pasto", credit: { author: "Douglas Lopes", license: "CC BY 4.0", url: obs(200777207) } },
    sound: { src: sound("lapwing"), credit: { author: "Eduardo Luis Beltrocco", license: "CC BY 4.0", url: obs(148048765) } },
  },
};
