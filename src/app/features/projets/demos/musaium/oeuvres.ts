import type { LocaleDuSite } from '../../../../core/config/locale-de-la-page';

export type Oeuvre = 'venus' | 'victoire';

type Point = readonly [number, number];

interface Dessin {
  readonly traits: readonly string[];
  readonly etoiles: readonly Point[];
}

const dessiner = (...lignes: readonly (readonly Point[])[]): Dessin => ({
  traits: lignes.map((points) => `M${points.map((point) => point.join(' ')).join('L')}`),
  etoiles: lignes.flat(),
});

export const OEUVRES: Readonly<
  Record<
    Oeuvre,
    { readonly dessin: Dessin; readonly explications: Readonly<Record<LocaleDuSite, string>> }
  >
> = {
  venus: {
    dessin: dessiner(
      [
        [116, 34],
        [108, 26],
        [109, 14],
        [118, 8],
        [128, 12],
        [130, 23],
        [124, 34],
        [116, 34],
      ],
      [
        [116, 34],
        [114, 42],
        [98, 48],
        [94, 60],
        [103, 66],
        [106, 82],
        [102, 96],
        [96, 108],
        [97, 132],
        [104, 160],
        [100, 192],
      ],
      [
        [124, 34],
        [126, 41],
        [142, 46],
        [147, 58],
        [137, 64],
        [134, 80],
        [140, 95],
        [146, 108],
        [150, 128],
        [142, 156],
        [144, 192],
        [100, 192],
      ],
      [
        [96, 108],
        [118, 116],
        [146, 108],
      ],
      [
        [118, 116],
        [130, 136],
        [122, 164],
        [128, 192],
      ],
      [
        [97, 132],
        [112, 150],
        [112, 192],
      ],
    ),
    explications: {
      fr: 'Sculptée dans le marbre vers la fin du IIe siècle avant notre ère, elle a été retrouvée en 1820 sur l’île grecque de Milo. Ses bras manquent, et c’est ce vide qui invite chacun à imaginer son geste.',
      en: 'Carved in marble towards the end of the 2nd century BC, she was found in 1820 on the Greek island of Milos. Her arms are missing, and that gap invites everyone to imagine her gesture.',
    },
  },
  victoire: {
    dessin: dessiner(
      [
        [126, 44],
        [112, 50],
        [106, 68],
        [112, 88],
        [104, 112],
        [92, 136],
        [84, 156],
        [140, 156],
        [146, 128],
        [140, 104],
        [138, 84],
        [142, 62],
        [126, 44],
      ],
      [
        [112, 50],
        [84, 36],
        [52, 14],
        [40, 30],
        [46, 52],
        [64, 74],
        [88, 84],
        [106, 68],
      ],
      [
        [52, 14],
        [62, 44],
        [88, 84],
      ],
      [
        [142, 62],
        [166, 40],
        [202, 10],
        [210, 32],
        [200, 56],
        [176, 76],
        [138, 84],
      ],
      [
        [202, 10],
        [186, 44],
        [176, 76],
      ],
      [
        [112, 88],
        [128, 112],
        [116, 156],
      ],
      [
        [60, 156],
        [176, 156],
        [164, 180],
        [86, 180],
        [40, 168],
        [60, 156],
      ],
    ),
    explications: {
      fr: 'Une déesse ailée se pose sur la proue d’un navire, la robe plaquée par le vent. Découverte en 1863 sur l’île de Samothrace, elle célébrait sans doute une victoire navale. Au Louvre, elle domine l’escalier Daru.',
      en: 'A winged goddess lands on the prow of a ship, her robe pressed against her by the wind. Discovered in 1863 on the island of Samothrace, she probably celebrated a naval victory. In the Louvre, she stands above the Daru staircase.',
    },
  },
};
