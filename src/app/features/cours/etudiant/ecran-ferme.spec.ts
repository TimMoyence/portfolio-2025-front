import { of, throwError } from 'rxjs';
import type { CoursContent, EcranContent } from '../../../../cours/content/types';
import {
  buildEcranQuestionnaire,
  buildRevelationServie,
} from '../../../../testing/factories/formations/cours.factory';
import { buildCoursContent } from '../../../../testing/factories/formations/formations.factory';
import { type BancEtudiant, entrerEnSeance } from '../../../../testing/seance/banc-etudiant';
import { idsDesEcransMontes } from '../../../../testing/seance/vue-de-seance';
import { SujetRefuse } from '../../../core/ports/formations.port';

const MESSAGE = 'Cette correction s’ouvrira quand votre formateur la montrera.';
const TEXTE_SECRET = 'Le corrigé complet de l’exercice.';

const source = buildEcranQuestionnaire({ id: 'source' });
const correction = buildEcranQuestionnaire({
  id: 'correction',
  titre: TEXTE_SECRET,
  ecranSource: source.id,
});
const suivant = buildEcranQuestionnaire({ id: 'suivant' });
const fermee: EcranContent = {
  ...correction,
  titre: null,
  type: 'ecran-verrouille',
  interactif: false,
  donnees: {},
};

const sujetAvec = (...ecrans: readonly EcranContent[]): CoursContent => ({
  ...buildCoursContent(),
  ecrans: [...ecrans],
});
const FERME = sujetAvec(source, fermee, suivant);
const LECON_FERMEE = sujetAvec(source, { ...fermee, ecranSource: undefined }, suivant);
const LECON_OUVERTE = sujetAvec(source, { ...correction, ecranSource: undefined }, suivant);
const OUVERT = sujetAvec({ ...source, revelation: buildRevelationServie() }, correction, suivant);

function vue({ fixture, texte }: BancEtudiant) {
  return {
    message: texte('etudiant-ecran-ferme'),
    echec: texte('etudiant-ecran-echec'),
    precedent: texte('etudiant-precedent') !== null,
    suivant: texte('etudiant-suivant') !== null,
    ecrans: idsDesEcransMontes(fixture),
  };
}

const SUR_L_ECRAN_FERME = {
  message: MESSAGE,
  echec: null,
  precedent: true,
  suivant: true,
  ecrans: [],
};

describe("LEC-1 · un écran fermé n'enferme personne", () => {
  let banc: BancEtudiant;

  const libreJusqua = (dernier: number) =>
    ({ modeRythme: 'libre', intervalleLibre: { premier: 0, dernier }, ecranCourant: 0 }) as const;
  const enLibre = async (dernier: number, sujet = FERME): Promise<void> => {
    banc = await entrerEnSeance(sujet, libreJusqua(dernier));
    await banc.cliquer('etudiant-suivant');
  };
  const reveler = async (relu: CoursContent): Promise<void> => {
    banc.port.lireSujet.and.returnValue(of(relu));
    await banc.servir({ ...libreJusqua(2), pilotage: { source: { revele: true } } });

    expect(vue(banc)).toEqual({ ...SUR_L_ECRAN_FERME, message: null, ecrans: ['correction'] });
  };
  const attendreLEcranSuivant = (): void =>
    expect(vue(banc)).toEqual({
      message: null,
      echec: null,
      precedent: true,
      suivant: true,
      ecrans: ['suivant'],
    });

  afterEach(() => banc.fixture.destroy());

  it('dit en rythme libre pourquoi la correction est fermée et garde les deux boutons', async () => {
    await enLibre(2);

    expect(vue(banc)).toEqual(SUR_L_ECRAN_FERME);
    expect((banc.fixture.nativeElement as HTMLElement).textContent).not.toContain(TEXTE_SECRET);
  });

  it('affiche normalement l’écran suivant, sans message resté de l’écran fermé', async () => {
    await enLibre(2);
    await banc.cliquer('etudiant-suivant');

    attendreLEcranSuivant();
  });

  it('revient à l’écran précédent depuis l’écran fermé', async () => {
    await enLibre(2);
    await banc.cliquer('etudiant-precedent');

    expect(vue(banc)).toEqual({
      message: null,
      echec: null,
      precedent: false,
      suivant: true,
      ecrans: ['source'],
    });
  });

  it('montre la correction dès que le formateur la révèle, sans quitter l’écran', async () => {
    await enLibre(2);
    await reveler(OUVERT);
  });

  it('annonce une leçon fermée sans parler de correction, puis l’ouvre quand le formateur corrige', async () => {
    await enLibre(2, LECON_FERMEE);

    expect(vue(banc)).toEqual({
      ...SUR_L_ECRAN_FERME,
      message: 'Cet écran s’ouvrira quand votre formateur le montrera.',
    });

    await reveler(LECON_OUVERTE);
  });

  it('n’offre que Précédent sur le dernier écran de l’intervalle', async () => {
    await enLibre(1);

    expect(vue(banc)).toEqual({ ...SUR_L_ECRAN_FERME, suivant: false });
  });

  it('porte le même message sans bouton en rythme piloté', async () => {
    banc = await entrerEnSeance(FERME, { modeRythme: 'pilote', ecranCourant: 1 });

    expect(vue(banc)).toEqual({ ...SUR_L_ECRAN_FERME, precedent: false, suivant: false });
  });

  it('garde à une panne de chargement son propre message et les mêmes boutons', async () => {
    banc = await entrerEnSeance(FERME, libreJusqua(2));
    banc.port.lireSujet.and.returnValue(
      throwError(() => new SujetRefuse('sujet-indisponible', 503)),
    );
    await banc.cliquer('etudiant-suivant');

    expect(vue(banc)).toEqual({
      ...SUR_L_ECRAN_FERME,
      message: null,
      echec: 'L’écran n’a pas pu être chargé.',
    });

    await banc.cliquer('etudiant-suivant');

    attendreLEcranSuivant();
  });
});
