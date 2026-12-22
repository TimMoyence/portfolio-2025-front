import { installerBrique, saisirLeTexte } from '../../../../testing/briques/banc-de-brique';
import { buildProCasAQuestionsLibres } from '../../../../testing/factories/formations/cours.factory';
import { FpPro } from './FpPro';

const MISSION = buildProCasAQuestionsLibres();
const [MESURE, COMPARABLE] = MISSION.questionsLibres ?? [];
const GARDES = { [MESURE.id]: 'Un montant', [COMPARABLE.id]: 'Non, la base change' };

describe('OUV-3 · la mission se modifie tant que l écran n est pas révélé', () => {
  let hote: FpPro;
  const envois: unknown[] = [];
  installerBrique<FpPro>({
    balise: 'fp-pro',
    classe: FpPro,
    poser: (brique) => {
      hote = brique;
      envois.length = 0;
      brique.addEventListener('fp-pro-submit', (evenement) =>
        envois.push((evenement as CustomEvent).detail),
      );
      brique.cas = MISSION;
      brique.setAttribute('data-cours-role', 'etudiant');
      brique.textesGardes = GARDES;
    },
  });

  const racine = (): ShadowRoot => hote.shadowRoot as ShadowRoot;
  const cible = (repere: string): HTMLElement | null =>
    racine().querySelector(`[data-testid="${repere}"]`);
  const champs = (): HTMLTextAreaElement[] => [
    ...racine().querySelectorAll<HTMLTextAreaElement>('textarea[data-question]'),
  ];

  it('OUV-3 · aucun « Modifier mes réponses » sur une mission révélée', () => {
    expect(cible('modifier')).not.toBeNull();

    hote.revele = true;

    expect(cible('modifier')).toBeNull();
    expect(cible('valider')).toBeNull();
    expect(champs().map((champ) => champ.value)).toEqual(['Un montant', 'Non, la base change']);
    expect(champs().every((champ) => champ.disabled)).toBeTrue();
  });

  it('OUV-3 · une révélation pendant la modification abandonne le texte non envoyé', () => {
    cible('modifier')?.click();
    saisirLeTexte(champs()[1], 'Oui, à périmètre constant');

    hote.revele = true;

    expect(champs().map((champ) => champ.value)).toEqual(['Un montant', 'Non, la base change']);
    expect(champs().every((champ) => champ.disabled)).toBeTrue();
    expect(cible('valider')).toBeNull();
    expect(cible('retour')?.textContent?.trim()).toBe(
      'Correction révélée\u00a0: le formateur lit la réponse envoyée.',
    );
    expect(envois).toEqual([]);
  });

  it('OUV-5 · aucun « Modifier mes réponses » tant qu’un renvoi est en vol', () => {
    hote.etatsDesEnvois = { [MESURE.id]: 'envoi', [COMPARABLE.id]: 'enregistre' };

    expect(cible('modifier')).toBeNull();
    expect(champs().every((champ) => champ.disabled)).toBeTrue();

    hote.etatsDesEnvois = { [MESURE.id]: 'enregistre', [COMPARABLE.id]: 'enregistre' };

    expect(cible('modifier')).not.toBeNull();
  });
});
