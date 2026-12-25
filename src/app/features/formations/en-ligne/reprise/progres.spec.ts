import { hypothesesDe } from '../../../../../testing/formations/hypotheses-montees';
import {
  FORMATIONS_EN_LIGNE,
  formationSuivante,
} from '../../../../core/config/formations/formations-en-ligne';
import { FORMATIONS } from '../../catalogue/formations-list.data';
import { CONTENUS } from '../contenus/contenus';
import { autresPublics } from '../contenus/titres';
import { numeroDeLHypothese } from '../etapes/etapes';
import { criteresGardes } from './criteres-gardes';
import {
  cleDuProgres,
  effacerLeProgres,
  garderLeProgres,
  type Lecture,
  lireLeProgres,
  type Progres,
  PROGRES_NEUF,
} from './progres';

const LECTURE: Lecture = {
  slug: 'prompt-grand-public',
  contenu: CONTENUS['prompt-grand-public'],
  passe: 1,
};
const DERNIERE_ETAPE = 10;

const curseurDuGrandPublic = () => {
  const hypothese = hypothesesDe(LECTURE.slug).find(({ forme }) => forme === 'curseur');
  if (hypothese?.forme !== 'curseur') throw new Error('aucun curseur');
  return hypothese;
};

const gardePuisLu = (morceau: Partial<Progres>): Progres => {
  garderLeProgres(LECTURE.slug, { ...PROGRES_NEUF, etape: 2, ...morceau });
  return lireLeProgres(LECTURE);
};

describe('le progrès gardé par le navigateur', () => {
  it('gardé puis lu → identique ; effacé → neuf', () => {
    const progres: Progres = {
      etape: 5,
      passages: { expert: { reponse: [0], essais: [[1], [2]] } },
      decisions: { expert: 'change' },
      criteres: { atelier: { faits: 'reussi' }, refaire: {} },
    };

    expect(gardePuisLu(progres)).toEqual(jasmine.objectContaining({ ...progres }));

    expect(Object.keys({ ...localStorage })).toEqual([cleDuProgres(LECTURE.slug)]);

    effacerLeProgres(LECTURE.slug);

    expect(lireLeProgres(LECTURE)).toEqual(PROGRES_NEUF);
  });

  for (const [etape, lue] of [
    [DERNIERE_ETAPE, DERNIERE_ETAPE],
    [DERNIERE_ETAPE + 1, 1],
    [0, 1],
    [2.5, 1],
  ]) {
    it(`étape ${etape} gardée → étape ${lue} lue`, () => {
      expect(gardePuisLu({ etape }).etape).toBe(lue);
    });
  }

  it('curseur → ses bornes admises, au-delà refusé', () => {
    const { pratique, curseur } = curseurDuGrandPublic();
    const { min, max } = curseur.bornes;
    const lisible = (reponse: readonly number[]): boolean =>
      pratique in gardePuisLu({ passages: { [pratique]: { reponse, essais: [] } } }).passages;

    expect([[min], [max]].map(lisible)).toEqual([true, true]);
    expect([[min - 1], [max + 1], [], [min, max]].map(lisible)).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });

  for (const [cas, passages] of [
    ['hypothèse inconnue', { inconnue: { reponse: [0], essais: [] } }],
    ['essai qui n’existe pas', { expert: { reponse: [0], essais: [[99]] } }],
    ['deux réponses à une question', { expert: { reponse: [0, 0], essais: [] } }],
  ] as const) {
    it(`${cas} → progrès neuf`, () => {
      expect(gardePuisLu({ passages })).toEqual(PROGRES_NEUF);
    });
  }

  it('passage gardé dans une formation sans hypothèse → progrès neuf', () => {
    const slug = 'automatiser-avec-ia';
    garderLeProgres(slug, {
      ...PROGRES_NEUF,
      etape: 2,
      passages: { expert: { reponse: [0], essais: [] } },
    });

    expect(lireLeProgres({ slug, contenu: CONTENUS[slug], passe: 1 })).toEqual(PROGRES_NEUF);
  });
});

describe('les critères relus', () => {
  it('leur intitulé vient de l’atelier servi, dans la langue de la page ; un critère inconnu disparaît', () => {
    const etats = { resultat: 'a_revoir', faits: 'reussi', inconnu: 'reussi' } as const;
    const [fr, en] = (['fr', 'en'] as const).map((langue) =>
      criteresGardes(LECTURE.slug, langue, etats),
    );

    expect(fr.map(({ id, etat }) => [id, etat])).toEqual([
      ['faits', 'reussi'],
      ['resultat', 'a_revoir'],
    ]);
    expect(en.map(({ id }) => id)).toEqual(['faits', 'resultat']);
    expect(en[0].intitule).not.toBe(fr[0].intitule);
  });

  it('rien de gardé → aucun critère', () => {
    expect(criteresGardes(LECTURE.slug, 'fr')).toEqual([]);
  });
});

describe('la suite proposée', () => {
  it('suit l’ordre du catalogue, public par public', () => {
    const gratuites = FORMATIONS.filter(({ variant }) => variant === 'default');

    for (const { slug, public: sien } of FORMATIONS_EN_LIGNE) {
      const duPublic = gratuites
        .filter(({ parcours }) => parcours === sien)
        .map(({ link }) => link.replace('/formations/', ''));

      expect(formationSuivante(slug)?.slug).toBe(
        duPublic.at(duPublic.indexOf(slug) + 1) as typeof slug,
      );
    }
  });

  it('autres publics → tous, sauf le sien', () => {
    expect(autresPublics('decideurs').map(({ id }) => id)).toEqual([
      'grand-public',
      'developpeurs',
    ]);
  });

  it('la première hypothèse suit Départ', () => {
    expect(numeroDeLHypothese(0)).toBe(2);
  });
});
