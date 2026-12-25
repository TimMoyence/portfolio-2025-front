import { z } from 'zod';
import {
  zCritereARevoirDto,
  zCritereAVerifierDto,
  zCritereReussiDto,
} from '../../../../../../contrat/zod.gen';
import {
  persistJson,
  readJson,
  removeKey,
} from '../../../../../cours/runtime/core/participant/storage';
import {
  formationEnLigne,
  type SlugDeFormation,
} from '../../../../core/config/formations/formations-en-ligne';
import { etapesDe } from '../etapes/etapes';
import type { ContenuDeFormation } from '../formation.model';
import type { Decisions, Hypothese, Passages, Reponse } from '../hypotheses/hypothese.model';
import { hypotheseARefaire } from '../hypotheses/issue-d-une-hypothese';

const Reponses = z.array(z.number());

const EtatsDuStockage = z.record(
  z.string(),
  z.union([
    zCritereReussiDto.shape.etat,
    zCritereARevoirDto.shape.etat,
    zCritereAVerifierDto.shape.etat,
  ]),
);

const ProgresDuStockage = z.object({
  relueLe: z.string(),
  etape: z.int().min(1),
  passages: z.record(z.string(), z.object({ reponse: Reponses, essais: z.array(Reponses) })),
  decisions: z.record(z.string(), z.enum(['garde', 'change'])),
  criteres: z.object({ atelier: EtatsDuStockage.optional(), refaire: EtatsDuStockage.optional() }),
});

export type EtatsDesCriteres = Readonly<z.infer<typeof EtatsDuStockage>>;

export type AtelierDeLaFormation = 'atelier' | 'refaire';

export interface Progres {
  readonly etape: number;
  readonly passages: Passages;
  readonly decisions: Decisions;
  readonly criteres: Readonly<Partial<Record<AtelierDeLaFormation, EtatsDesCriteres>>>;
}

export interface Lecture {
  readonly slug: SlugDeFormation;
  readonly contenu: ContenuDeFormation;
  readonly passe: number;
}

export const PROGRES_NEUF: Progres = { etape: 1, passages: {}, decisions: {}, criteres: {} };

export const cleDuProgres = (slug: SlugDeFormation): string => `fp.progres.${slug}`;

function reponsePossible(hypothese: Hypothese, reponse: Reponse): boolean {
  if (hypothese.forme === 'curseur') {
    const { min, max } = hypothese.curseur.bornes;
    return reponse.length === 1 && reponse[0] >= min && reponse[0] <= max;
  }
  return (
    reponse.length === hypothese.questions.length &&
    hypothese.questions.every(({ options }, rang) => reponse[rang] in options)
  );
}

function passagesPossibles(hypotheses: readonly Hypothese[], passages: Passages): boolean {
  return Object.entries(passages).every(([pratique, { reponse, essais }]) => {
    const hypothese = hypotheses.find((candidate) => candidate.pratique === pratique);
    return (
      hypothese !== undefined &&
      reponsePossible(hypothese, reponse) &&
      essais.every((essai) => reponsePossible(hypotheseARefaire(hypothese), essai))
    );
  });
}

export function lireLeProgres({ slug, contenu }: Lecture): Progres {
  const { success, data } = ProgresDuStockage.safeParse(readJson(cleDuProgres(slug)));
  const lisible =
    success &&
    data.relueLe === formationEnLigne(slug).relueLe &&
    data.etape <= etapesDe(contenu).length &&
    passagesPossibles(contenu.hypotheses ?? [], data.passages);
  return lisible ? data : PROGRES_NEUF;
}

export function garderLeProgres(slug: SlugDeFormation, progres: Progres): void {
  const { etape, passages, decisions, criteres } = progres;
  const { relueLe } = formationEnLigne(slug);
  persistJson(cleDuProgres(slug), { relueLe, etape, passages, decisions, criteres });
}

export const effacerLeProgres = (slug: SlugDeFormation): void => removeKey(cleDuProgres(slug));
