import { HttpErrorResponse } from '@angular/common/http';
import type { ComponentFixture } from '@angular/core/testing';
import { NEVER, of, throwError } from 'rxjs';
import type { RapportSeance } from '../../../core/ports/formations.port';
import {
  buildDerouleCours,
  buildEcranDeroule,
  buildLigneDuBilan,
  buildParticipantRapporte,
  buildRapportSeance,
  buildResultatQuestion,
  buildResultatsSeance,
} from '../../../../testing/factories/formations/formations.factory';
import { monterLaSynthese, textes } from '../../../../testing/seance/banc-de-la-synthese';
import type { CoursSyntheseComponent } from './bilan/cours-synthese.component';

const EFFACEE = 'Cette séance est terminée et effacée.';
const INTROUVABLE = throwError(() => new HttpErrorResponse({ status: 404 }));

const RATEE = buildLigneDuBilan({
  questionId: 'b1-01-a1-diagnostic-part',
  enonce: 'Quelle part ?',
});
const DEROULE = buildDerouleCours({
  ecrans: [buildEcranDeroule({ id: 'LECON-PART', titre: 'Leçon : la part' })],
});

const sansReponse = (combien: number) =>
  Array.from({ length: combien }, (_, rang) =>
    buildLigneDuBilan({
      questionId: `b1-01-q${rang}`,
      enonce: `Question ${rang}`,
      reussite: 'Sans réponse',
      erreurs: null,
    }),
  );

function monter(
  rapport: Partial<RapportSeance>,
  csv?: Parameters<typeof monterLaSynthese>[2],
): Promise<ComponentFixture<CoursSyntheseComponent>> {
  return monterLaSynthese(
    buildRapportSeance({ participants: [buildParticipantRapporte()], ...rapport }),
    of(DEROULE),
    csv,
  );
}

const contenu = (fixture: ComponentFixture<unknown>): string =>
  ((fixture.nativeElement as HTMLElement).textContent ?? '').replace(/\s+/g, ' ');

describe('FMT-3 · ce qui a bloqué d’abord', () => {
  it('montre la question manquée avec son erreur fréquente et sa leçon, le reste replié', async () => {
    const fixture = await monter({
      bilan: { lignes: [RATEE], sansReponse: sansReponse(30) },
      resultats: buildResultatsSeance({
        questions: [
          buildResultatQuestion({
            questionId: RATEE.questionId,
            confusions: [{ id: 'part', libelle: 'Part inversée', nombre: 6 }],
            confusionDominante: 'part',
            remediation: { confusionId: 'part', ecranId: 'LECON-PART' },
          }),
        ],
      }),
    });
    const detail = (fixture.nativeElement as HTMLElement).querySelector<HTMLDetailsElement>(
      "[data-testid='synthese-detail']",
    );

    expect({
      enonces: textes(fixture, 'synthese-manquee-enonce'),
      erreurs: textes(fixture, 'synthese-manquee-confusion'),
      lecons: textes(fixture, 'synthese-manquee-lecon'),
      replie: detail?.open,
      reste: textes(fixture, 'synthese-question-reussite'),
    }).toEqual({
      enonces: ['Quelle part ?'],
      erreurs: ['Part inversée'],
      lecons: ['Leçon : la part'],
      replie: false,
      reste: Array<string>(30).fill('Sans réponse'),
    });
    expect(contenu(fixture)).not.toContain('b1-01-');
  });

  it('garde l’ordre servi, trois questions au plus, jamais une question réussie', async () => {
    const lignes = ['A', 'B', 'C', 'D'].map((enonce) =>
      buildLigneDuBilan({ questionId: enonce, enonce }),
    );
    const reussie = buildLigneDuBilan({ questionId: 'E', enonce: 'E', erreurs: null });
    const beaucoup = await monter({ bilan: { lignes: [...lignes, reussie], sansReponse: [] } });

    expect(textes(beaucoup, 'synthese-manquee-enonce')).toEqual(['A', 'B', 'C']);
    expect(textes(beaucoup, 'synthese-question-libelle')).toEqual(['D', 'E']);
  });

  it('dit seulement la question quand l’erreur n’est pas connue', async () => {
    const fixture = await monter({
      bilan: { lignes: [RATEE], sansReponse: [] },
      resultats: buildResultatsSeance({
        questions: [
          buildResultatQuestion({
            questionId: RATEE.questionId,
            confusions: [],
            confusionDominante: null,
          }),
        ],
      }),
    });

    expect(textes(fixture, 'synthese-manquee-enonce')).toEqual(['Quelle part ?']);
    expect(textes(fixture, 'synthese-manquee-confusion')).toEqual([]);
    expect(textes(fixture, 'synthese-manquee-lecon')).toEqual([]);
  });

  it('dit qu’aucune question n’est manquée, sauf si personne n’a répondu', async () => {
    const reussies = await monter({
      bilan: { lignes: [buildLigneDuBilan({ erreurs: null })], sansReponse: [] },
    });
    expect(textes(reussies, 'synthese-aucune-manquee')).toEqual(['Aucune question manquée']);
  });

  it('ne félicite pas une classe qui n’a répondu à rien', async () => {
    const muette = await monter({ bilan: { lignes: [], sansReponse: sansReponse(2) } });

    expect(textes(muette, 'synthese-aucune-manquee')).toEqual([]);
  });

  const MAILS = [
    [
      'envoyee',
      '2026-12-28T09:15:00.000Z',
      ['Effacée à partir de 10 h 15. Le détail est dans votre mail.'],
    ],
    [
      'envoyee',
      '2026-12-28T10:00:00.000Z',
      ['Effacée à partir de 11 h 00. Le détail est dans votre mail.'],
    ],
    ['en-attente', null, ['Envoi du mail en cours.']],
    ['non-partie', null, ['Mail non parti : rien ne s’efface.']],
    [null, null, []],
  ] as const;

  for (const [syntheseParMail, effacementLe, attendu] of MAILS) {
    it(`annonce le mail ${String(syntheseParMail)} et l’effacement ${String(effacementLe)}`, async () => {
      const fixture = await monter({ syntheseParMail, effacementLe });

      expect(textes(fixture, 'synthese-mail').map((texte) => texte.replace(/\s+/g, ' '))).toEqual([
        ...attendu,
      ]);
    });
  }

  it('dit que la séance est effacée quand son adresse ne répond plus', async () => {
    const fixture = await monterLaSynthese(INTROUVABLE);

    expect(textes(fixture, 'synthese-effacee')).toEqual([EFFACEE]);
    expect(textes(fixture, 'synthese-echec')).toEqual([]);
  });

  for (const [etat, rapport, message] of [
    ['effacée', INTROUVABLE, 'synthese-effacee'],
    ['illisible', throwError(() => new HttpErrorResponse({ status: 500 })), 'synthese-echec'],
  ] as const) {
    it(`ne propose ni détail ni CSV pour une séance ${etat}`, async () => {
      const fixture = await monterLaSynthese(rapport);

      expect(textes(fixture, message).length).toBe(1);
      expect(textes(fixture, 'synthese-detail')).toEqual([]);
      expect(textes(fixture, 'synthese-export')).toEqual([]);
      expect(textes(fixture, 'synthese-chargement')).toEqual([]);
    });
  }

  it('dit que la synthèse charge, sans détail ni CSV', async () => {
    const fixture = await monterLaSynthese(NEVER, of(DEROULE), undefined, false);

    expect(textes(fixture, 'synthese-chargement').length).toBe(1);
    expect(textes(fixture, 'synthese-detail')).toEqual([]);
    expect(textes(fixture, 'synthese-export')).toEqual([]);
  });

  it('reste lisible et dit l’effacement quand le CSV est demandé trop tard', async () => {
    const fixture = await monter({ bilan: { lignes: [RATEE], sansReponse: [] } }, INTROUVABLE);
    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>("[data-testid='synthese-export']")
      ?.click();
    fixture.detectChanges();

    expect(textes(fixture, 'synthese-effacee')).toEqual([EFFACEE]);
    expect(textes(fixture, 'synthese-export-echec')).toEqual([]);
    expect(textes(fixture, 'synthese-manquee-enonce')).toEqual(['Quelle part ?']);
  });

  it('accorde au singulier', async () => {
    const fixture = await monter({
      conceptsFragiles: [{ concept: 'part', libelle: 'Part', effectif: 1 }],
    });

    expect(contenu(fixture)).toContain('1 étudiant s’y est trompé');
    expect(contenu(fixture)).not.toContain('1 étudiants');
  });
});
