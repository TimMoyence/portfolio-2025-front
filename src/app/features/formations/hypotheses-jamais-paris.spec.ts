import {
  cheminDeLaFormation,
  FORMATIONS_EN_LIGNE,
} from '../../core/config/formations/formations-en-ligne';
import { METADONNEES_DU_SITE } from '../../core/seo/site-servi';
import { buildCadrans, buildDuel } from '../../../testing/factories/formations/hypothese.factory';
import { formationMontee } from '../../../testing/formations/formation-montee';
import { hypothesesDe, hypothesesMontees } from '../../../testing/formations/hypotheses-montees';
import { texteDe } from '../../../testing/texte/textes-dom';
import { FORMATIONS } from './catalogue/formations-list.data';
import { FORMATIONS_A_HYPOTHESES } from './en-ligne/contenus/titres';

const MOT_DU_JEU =
  /(?<![\p{L}-])(?:pari|paris|parier|parie|pariez|parié|bets?|betting|wagers?)(?![\p{L}-])/giu;

const motsDuJeu = (texte: string): readonly string[] => texte.match(MOT_DU_JEU) ?? [];

describe('MOT-1 · on pose une hypothèse', () => {
  it('le contrôle voit « pariez » et « bet », jamais « comparez » ni « better »', () => {
    expect(motsDuJeu('Pariez, comparez, place your bets, better')).toEqual(['Pariez', 'bets']);
  });

  for (const { slug } of FORMATIONS_EN_LIGNE) {
    it(`${slug} → page servie sans un mot de jeu`, () => {
      const page = texteDe(formationMontee(slug));

      expect(page.length).toBeGreaterThan(1000);
      expect(motsDuJeu(page)).toEqual([]);
    });
  }

  for (const slug of FORMATIONS_A_HYPOTHESES) {
    it(`${slug} → résultats, cas refaits et bilan sans un mot de jeu`, () => {
      const hypotheses = hypothesesDe(slug);
      const montees = hypothesesMontees(hypotheses);
      hypotheses.forEach((_, rang) => {
        const issue = rang % 2 === 0 ? 'juste' : 'faux';
        montees.poser(rang + 1, issue);
        montees.refaireEn(rang + 1, issue);
      });

      expect(motsDuJeu(texteDe(montees.racine))).toEqual([]);
      expect(montees.bilan()).toContain(
        `${hypotheses.length} hypothèses posées sur ${hypotheses.length}`,
      );
    });
  }

  it('cartes du catalogue → « Hypothèses + atelier corrigé », sans un mot de jeu', () => {
    const cartes = FORMATIONS_A_HYPOTHESES.map((slug) =>
      FORMATIONS.find(({ link }) => link === cheminDeLaFormation(slug)),
    );

    expect(cartes.map((carte) => carte?.meta.find(({ key }) => key === 'Format')?.value)).toEqual(
      FORMATIONS_A_HYPOTHESES.map(() => 'Hypothèses + atelier corrigé'),
    );
    expect(motsDuJeu(JSON.stringify(cartes))).toEqual([]);
  });

  for (const langue of ['fr', 'en']) {
    it(`résultats Google en ${langue} → ni titre, ni description, ni donnée structurée du jeu`, () => {
      const pages = METADONNEES_DU_SITE.pages.filter(({ path }) => path.startsWith('/formations'));

      expect(pages.length).toBeGreaterThan(FORMATIONS_EN_LIGNE.length);
      expect(
        pages
          .map(({ path, locales }) => [path, motsDuJeu(JSON.stringify(locales[langue]))])
          .filter(([, mots]) => mots.length > 0),
      ).toEqual([]);
    });
  }

  it('juste puis faux → « Hypothèse confirmée », « Hypothèse démentie »', () => {
    const montees = hypothesesMontees([buildDuel(), buildCadrans()]);
    montees.poser(1, 'juste');
    montees.poser(2, 'faux');

    expect(texteDe(montees.carte(1).querySelector('.hypothese__issue'))).toBe(
      'Hypothèse confirmée',
    );
    expect(texteDe(montees.carte(2).querySelector('.hypothese__issue'))).toBe('Hypothèse démentie');
  });

  it('validé sans réponse → le refus dit quoi faire, à l’hypothèse comme au cas refait', () => {
    const montees = hypothesesMontees([buildDuel(), buildCadrans()]);
    montees.valider(1);
    montees.valider(2);

    expect(montees.refus(1)).toBe('Choisissez une réponse avant de valider.');
    expect(montees.refus(2)).toBe('Répondez aux deux questions avant de valider.');

    montees.poser(2, 'juste');
    montees.validerLeRefaire(2);

    expect(texteDe(montees.refaire(2)?.querySelector('[role="alert"]'))).toBe(
      'Répondez aux deux questions avant de valider.',
    );
  });
});
