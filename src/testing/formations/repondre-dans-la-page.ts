import { hypotheseARefaire } from '../../app/features/formations/en-ligne/hypotheses/issue-d-une-hypothese';
import type { Hypothese } from '../../app/features/formations/en-ligne/hypotheses/hypothese.model';
import type { EtapesMontees } from './etapes-montees';
import { choisirDans, type Issue, reponseDe } from './hypotheses-montees';

async function repondre(
  montees: EtapesMontees,
  zone: string,
  hypothese: Hypothese,
  issue: Issue,
): Promise<void> {
  choisirDans(montees.etape().querySelector<HTMLElement>(zone), reponseDe(hypothese, issue));
  await montees.presser('Je valide');
}

export const poserDansLaPage = (
  montees: EtapesMontees,
  hypothese: Hypothese,
  issue: Issue,
): Promise<void> => repondre(montees, '.hypothese', hypothese, issue);

export const refaireDansLaPage = (
  montees: EtapesMontees,
  hypothese: Hypothese,
  issue: Issue,
): Promise<void> => repondre(montees, '.refaire', hypotheseARefaire(hypothese), issue);
