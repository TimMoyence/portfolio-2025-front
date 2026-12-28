import type { ComponentFixture } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import type { ParticipantRapporte, RapportSeance } from '../../../../core/ports/formations.port';
import type {
  RapportQuestionResponseDto as ReponseRapportee,
  RapportReponseLibreResponseDto as ReponseLibreRapportee,
} from '../../../../../../contrat/types.gen';
import { LIBELLES_DES_INCIDENTS } from '../../../../core/models/libelles-des-incidents';
import type { ConfusionComptee, ResultatsSeance } from '../../../../../cours/content/types';
import {
  buildDerouleCours,
  buildFichierTelecharge,
  buildLigneDuBilan,
  buildParticipantRapporte,
  buildRapportSeance,
  buildReponseRapportee,
  buildResultatQuestion,
  buildResultatsDeChaqueQuestion,
  buildResultatsSeance,
} from '../../../../../testing/factories/formations/formations.factory';
import { EXTRAIT_DU_B3 } from '../../../../../testing/fixtures/cours-retires/cours-retires';
import { DELAI_DE_MONTAGE_MS } from '../../../../../testing/briques/briques-montees';
import { INSTANTANES_DES_COURS_SERVIS } from '../../../../../testing/fixtures/instantanes-des-cours';
import { lireLesLibelles } from '../../../../../testing/texte/libelles-colles';
import {
  monterLaSynthese,
  ouvrirLeDetail,
  textes,
} from '../../../../../testing/seance/banc-de-la-synthese';
import { enoncesDesActivites } from '../../../../shared/slides/session/lecture-ecran';
import { CoursSyntheseComponent } from './cours-synthese.component';

type Fixture = ComponentFixture<CoursSyntheseComponent>;

function reponse(concept: string, valeur: string, dureeMs = 4200): ReponseRapportee {
  return buildReponseRapportee({
    questionId: `Q-${concept}`,
    concept,
    valeur,
    reponse: valeur,
    correcte: false,
    misconception: 'taux-simple',
    dureeMs,
  });
}

function confusion(id: string, nombre: number): ConfusionComptee {
  return { id, libelle: `Libelle ${id}`, nombre };
}

function etudiant(prenom: string, reponses: ReponseRapportee[]): ParticipantRapporte {
  return buildParticipantRapporte({
    prenom,
    email: `${prenom.toLowerCase()}@example.com`,
    completion: reponses.length / 4,
    reponses,
  });
}

const MALIK = etudiant('Malik', [
  reponse('interets-composes', '1400'),
  reponse('actualisation', '910'),
]);
const NORA = etudiant('Nora', [reponse('interets-composes', '1450')]);
const CHLOE = etudiant('Chloe', [{ ...reponse('actualisation', '905', 3100), correcte: true }]);
const THEO = etudiant('Theo', []);

function rapportDe(
  participants: ParticipantRapporte[],
  resultats: ResultatsSeance = buildResultatsSeance({ participants: participants.length }),
): RapportSeance {
  return buildRapportSeance({
    courseSlug: 'maths-financieres',
    ouverteLe: '2026-09-12T08:00:00.000Z',
    fermeeLe: '2026-09-12T09:30:00.000Z',
    participants,
    conceptsFragiles: [
      { concept: 'interets-composes', libelle: 'Intérêts composés', effectif: 7 },
      { concept: 'actualisation', libelle: 'actualisation', effectif: 3 },
    ],
    resultats,
  });
}

describe('CoursSyntheseComponent', () => {
  it('classe les etudiants du moins avance au plus avance, sans aucune note', async () => {
    const fixture = await monterLaSynthese(rapportDe([MALIK, CHLOE, NORA]));

    expect(textes(fixture, 'synthese-nom')).toEqual([
      'Chloe Durand',
      'Nora Durand',
      'Malik Durand',
    ]);
    expect(textes(fixture, 'synthese-score')).toEqual([]);
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Score');
  });

  it('garde au bouton d export la largeur de son libellé', async () => {
    const fixture = await monterLaSynthese(rapportDe([MALIK, NORA]));
    const racine = fixture.nativeElement as HTMLElement;
    const page = racine.querySelector<HTMLElement>('.cours-synthese');
    const bouton = racine.querySelector<HTMLElement>("[data-testid='synthese-export']");

    expect(bouton?.offsetWidth).toBeGreaterThan(0);
    expect(bouton?.offsetWidth).toBeLessThan((page?.offsetWidth ?? 0) / 2);
  });

  it('affiche les concepts fragiles servis, leur libellé et leur effectif, sans les recompter', async () => {
    const fixture = await monterLaSynthese(rapportDe([MALIK, NORA, CHLOE]));

    expect(textes(fixture, 'synthese-fragile-concept')).toEqual([
      'Intérêts composés',
      'actualisation',
    ]);
    expect(textes(fixture, 'synthese-fragile-effectif')).toEqual(['7', '3']);
  });

  it('exprime l avancement en pourcentage des questions notées', async () => {
    const fixture = await monterLaSynthese(rapportDe([MALIK, NORA]));

    expect(textes(fixture, 'synthese-avancement').map((texte) => texte.replace(/\s/g, ''))).toEqual(
      ['25%', '50%'],
    );
  });

  it('montre les confusions de la seance dans l ordre servi, sans les recompter par question', async () => {
    const fixture = await monterLaSynthese(
      rapportDe(
        [MALIK],
        buildResultatsSeance({
          questions: [buildResultatQuestion({ confusions: [confusion('zeta', 1)] })],
          confusions: [confusion('base-arrivee', 6), confusion('interet-simple', 5)],
        }),
      ),
    );

    expect(textes(fixture, 'synthese-confusion-libelle')).toEqual([
      'Libelle base-arrivee',
      'Libelle interet-simple',
    ]);
    expect(textes(fixture, 'synthese-confusion-nombre')).toEqual(['6', '5']);
  });

  it('garde cinq confusions au plus meme si la seance en sert davantage', async () => {
    const fixture = await monterLaSynthese(
      rapportDe(
        [MALIK],
        buildResultatsSeance({
          confusions: [
            confusion('c1', 9),
            confusion('c2', 8),
            confusion('c3', 7),
            confusion('c4', 6),
            confusion('c5', 5),
            confusion('c6', 4),
          ],
        }),
      ),
    );

    expect(textes(fixture, 'synthese-confusion-libelle')).toEqual([
      'Libelle c1',
      'Libelle c2',
      'Libelle c3',
      'Libelle c4',
      'Libelle c5',
    ]);
  });

  describe('tableau des questions', () => {
    const TENUE = buildLigneDuBilan({
      questionId: 'Q-1',
      enonce: 'Que vaut le capital apres dix ans ?',
      reussite: '100 % au premier essai',
      erreurs: null,
    });
    const MUETTE = buildLigneDuBilan({
      questionId: 'Q-2',
      enonce: 'Quelle valeur acquise ?',
      reussite: 'Sans réponse',
      erreurs: null,
    });
    const RAPPORT = {
      ...rapportDe([MALIK]),
      bilan: { lignes: [TENUE], sansReponse: [MUETTE] },
    };

    it('garde la question a laquelle personne n a repondu, sans aucun identifiant', async () => {
      const fixture = await monterLaSynthese(RAPPORT);

      expect(textes(fixture, 'synthese-question-libelle')).toEqual([TENUE.enonce, MUETTE.enonce]);
      expect(textes(fixture, 'synthese-question-reussite')).toEqual([
        TENUE.reussite,
        MUETTE.reussite,
      ]);
      expect((fixture.nativeElement as HTMLElement).textContent).not.toMatch(/Q-[12]/);
    });

    it('porte une legende', async () => {
      const fixture = await monterLaSynthese(RAPPORT);
      const legende = (fixture.nativeElement as HTMLElement).querySelector(
        "[data-testid='synthese-questions'] caption",
      );

      expect(legende?.textContent?.trim()).toContain('question');
    });

    it('nomme chaque question meme quand le deroule ne peut pas etre lu', async () => {
      const fixture = await monterLaSynthese(
        RAPPORT,
        throwError(() => new Error('reseau coupe')),
      );

      expect(textes(fixture, 'synthese-question-libelle')).toEqual([TENUE.enonce, MUETTE.enonce]);
      expect(textes(fixture, 'synthese-echec')).toEqual([]);
    });
  });

  it('montre au formateur les incidents de chaque poste : heure de Paris et type lisible, sans contexte technique', async () => {
    const fixture = await monterLaSynthese(
      rapportDe([
        MALIK,
        {
          ...NORA,
          incidents: [
            { type: 'tab_hidden', horodatage: '2026-09-12T08:05:30.000Z', contexte: null },
            {
              type: 'paste_attempt',
              horodatage: '2026-09-12T08:07:00.000Z',
              contexte: { champ: 'reponse', longueur: 42 },
            },
          ],
        },
      ]),
    );

    expect(textes(fixture, 'synthese-incidents-etudiant')).toEqual(['Nora Durand']);
    expect(textes(fixture, 'synthese-incident-type')).toEqual([
      LIBELLES_DES_INCIDENTS.tab_hidden,
      LIBELLES_DES_INCIDENTS.paste_attempt,
    ]);
    expect(textes(fixture, 'synthese-incident-heure')[0]).toContain('10:05:30');
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('longueur');
  });

  it('ne montre aucune section d incidents quand aucun poste n en a releve', async () => {
    const fixture = await monterLaSynthese(rapportDe([MALIK, NORA]));

    expect(textes(fixture, 'synthese-incidents')).toEqual([]);
  });

  it('marque l etudiant sans aucune reponse au lieu de lui donner un avancement de zero', async () => {
    const fixture = await monterLaSynthese(rapportDe([MALIK, THEO]));

    const marques = textes(fixture, 'synthese-sans-reponse');
    expect(marques.length).toBe(1);
    expect(marques[0]).toContain('aucune question');
    expect(textes(fixture, 'synthese-avancement').map((texte) => texte.replace(/\s/g, ''))).toEqual(
      ['50%'],
    );
    expect(textes(fixture, 'synthese-nom')).toEqual(['Malik Durand', 'Theo Durand']);
  });

  describe('règles du cahier, écrites en réponse libre (V6)', () => {
    const REGLE_VISUALISER = 'b3-01-a3-regles:regle-visualiser';
    const REGLE_DECIDER = 'b3-01-a3-regles:regle-decider';
    const QUESTION_VISUALISER =
      'Niveau 5 · Visualiser : votre règle avant de choisir un graphique.';
    const QUESTION_DECIDER = 'Niveau 6 · Décider : votre règle pour écrire une recommandation.';

    function libre(
      activityId: string,
      texte: string,
      screenId = 'B3-01-A3-12-CAHIER-DE-REGLES',
    ): ReponseLibreRapportee {
      return { screenId, activityId, enonce: 'Cahier de règles', reponse: texte };
    }

    const ANA = {
      ...etudiant('Ana', [reponse('cle-et-relation', '660')]),
      reponsesLibres: [
        libre(REGLE_VISUALISER, 'Je pose la question avant le graphique.'),
        libre(REGLE_DECIDER, 'Je chiffre le constat avant l action.'),
      ],
    };
    const BASILE = {
      ...etudiant('Basile', []),
      reponsesLibres: [
        libre(REGLE_VISUALISER, 'Je lis l axe avant la barre.'),
        libre(REGLE_DECIDER, 'Le modèle de données.'),
      ],
    };

    function monterLeB301(participants: ParticipantRapporte[]): Promise<Fixture> {
      return monterLaSynthese(rapportDe(participants), of(EXTRAIT_DU_B3.deroule));
    }

    it('affiche les réponses libres de chaque étudiant sous son nom, chacune avec sa question', async () => {
      const fixture = await monterLeB301([ANA, BASILE]);

      expect(textes(fixture, 'synthese-libres-etudiant')).toEqual(['Ana Durand', 'Basile Durand']);
      expect(textes(fixture, 'synthese-libre-question')).toEqual([
        QUESTION_VISUALISER,
        QUESTION_DECIDER,
        QUESTION_VISUALISER,
        QUESTION_DECIDER,
      ]);
      expect(textes(fixture, 'synthese-libre-reponse')).toEqual([
        'Je pose la question avant le graphique.',
        'Je chiffre le constat avant l action.',
        'Je lis l axe avant la barre.',
        'Le modèle de données.',
      ]);
    });

    it('nomme une règle par l énoncé de son écran quand le déroulé ne peut pas être lu', async () => {
      const fixture = await monterLaSynthese(
        rapportDe([BASILE]),
        throwError(() => new Error('reseau coupe')),
      );

      expect(textes(fixture, 'synthese-libre-question')).toEqual([
        'Cahier de règles',
        'Cahier de règles',
      ]);
    });

    it('n affiche aucune section de règles quand le rapport n en porte pas', async () => {
      const fixture = await monterLaSynthese(rapportDe([MALIK, NORA]));

      expect(
        (fixture.nativeElement as HTMLElement).querySelector("[data-testid='synthese-libres']"),
      ).toBeNull();
    });
  });

  const DEFIS_SERVIS = INSTANTANES_DES_COURS_SERVIS.flatMap(([, { deroule }]) =>
    deroule.ecrans.flatMap((ecran) => {
      const { id, invite } = (ecran.donnees?.['probleme'] ?? {}) as Partial<
        Record<'id' | 'invite', string>
      >;
      return ecran.type === 'fp-challenge' && id !== undefined && invite !== undefined
        ? [{ deroule, screenId: ecran.id, activityId: id, invite }]
        : [];
    }),
  );

  it('trouve des défis dans les cours servis', () => {
    expect(DEFIS_SERVIS.length).toBeGreaterThan(0);
  });

  for (const { deroule, screenId, activityId, invite } of DEFIS_SERVIS) {
    it(`${screenId} : titre la tentative au défi par l invite de son problème, jamais par son identifiant`, async () => {
      const LEA = {
        ...etudiant('Lea', []),
        reponsesLibres: [
          {
            screenId,
            activityId,
            enonce: 'Défi',
            reponse: 'La marge se calcule sur le prix de vente.',
          },
        ],
      };

      const fixture = await monterLaSynthese(rapportDe([LEA]), of(deroule));
      ouvrirLeDetail(fixture);
      const question = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
        "[data-testid='synthese-libre-question']",
      );

      expect(textes(fixture, 'synthese-libre-question')).toEqual([invite]);
      expect(question?.innerText.split('\n')).toEqual(invite.split('\n'));
    });
  }

  function exporter(fixture: Fixture): void {
    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>("[data-testid='synthese-export']")
      ?.click();
    fixture.detectChanges();
  }

  it('télécharge le CSV que le serveur produit pour la séance, sous le nom qu il lui donne', async () => {
    const creation = spyOn(URL, 'createObjectURL').and.returnValue('blob:synthese');
    spyOn(URL, 'revokeObjectURL');
    const clic = spyOn(HTMLAnchorElement.prototype, 'click');
    const csv = buildFichierTelecharge({
      nom: 'session-4821.csv',
      contenu: new Blob(['﻿prénom;nom'], { type: 'text/csv; charset=utf-8' }),
    });
    const fixture = await monterLaSynthese(rapportDe([MALIK]), of(buildDerouleCours()), of(csv));

    exporter(fixture);
    const telecharge = creation.calls.mostRecent().args[0] as Blob;

    expect({
      nom: (clic.calls.mostRecent().object as HTMLAnchorElement).download,
      type: telecharge.type,
      texte: await telecharge.text(),
    }).toEqual({
      nom: 'session-4821.csv',
      type: csv.contenu.type,
      texte: await csv.contenu.text(),
    });
  });

  it('signale un export CSV en échec', async () => {
    const fixture = await monterLaSynthese(
      rapportDe([MALIK]),
      of(buildDerouleCours()),
      throwError(() => new Error('500')),
    );

    exporter(fixture);

    expect(textes(fixture, 'synthese-export-echec').length).toBe(1);
  });

  it('L4-F17 · alerte quand le rapport de la seance ne peut pas etre lu', async () => {
    const fixture = await monterLaSynthese(throwError(() => new Error('reseau coupe')));

    expect(textes(fixture, 'synthese-echec')).toEqual([
      "La synthèse n'a pas pu être lue. Rechargez la page, puis réessayez.",
    ]);
    expect(textes(fixture, 'synthese-ligne')).toEqual([]);
  });

  it('une seance sans participant affiche un message plutot qu un tableau vide', async () => {
    const fixture = await monterLaSynthese(rapportDe([]));

    const racine = fixture.nativeElement as HTMLElement;
    expect(racine.querySelector("[data-testid='synthese-vide']")).toBeTruthy();
    expect(racine.querySelector("[data-testid='synthese-classement']")).toBeNull();
    expect((racine.textContent ?? '').trim()).toContain('Aucun participant');
  });

  describe('QP-02 · aucun libellé collé à sa valeur sur la synthèse des cours servis', () => {
    const VUES_DE_LA_SYNTHESE = [
      'synthese-ligne',
      'synthese-question-libelle',
      'synthese-confusion',
      'synthese-fragile',
      'synthese-libre-question',
    ];

    for (const [prefixe, { deroule: servi }] of INSTANTANES_DES_COURS_SERVIS) {
      it(
        `${prefixe} : sépare chaque libellé de sa valeur, réponses libres comprises`,
        async () => {
          const resultats = buildResultatsDeChaqueQuestion(servi.ecrans);
          const reponsesLibres = servi.ecrans.flatMap((ecran) =>
            [...enoncesDesActivites(ecran).keys()].map((activityId) => ({
              screenId: ecran.id,
              activityId,
              enonce: ecran.titre ?? '',
              reponse: 'Je compare les bases avant les pourcentages.',
            })),
          );
          const fixture = await monterLaSynthese(
            {
              ...rapportDe([{ ...MALIK, reponsesLibres }, NORA, CHLOE, THEO], resultats),
              bilan: {
                lignes: [],
                sansReponse: resultats.questions.map(({ questionId }) =>
                  buildLigneDuBilan({ questionId, erreurs: null }),
                ),
              },
            },
            of(servi),
          );

          ouvrirLeDetail(fixture);
          expect(lireLesLibelles(fixture.nativeElement, VUES_DE_LA_SYNTHESE)).toEqual({
            colles: [],
            vuesAbsentes: [],
          });
        },
        DELAI_DE_MONTAGE_MS,
      );
    }
  });
});
