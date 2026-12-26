import {
  etapesMontees,
  type EtapesMontees,
} from '../../../../../../testing/formations/etapes-montees';
import { FORMATIONS_A_HYPOTHESES } from '../../../../../../testing/formations/formations-a-etudes';
import { choisirDans, hypothesesDe } from '../../../../../../testing/formations/hypotheses-montees';
import {
  poserDansLaPage,
  refaireDansLaPage,
} from '../../../../../../testing/formations/repondre-dans-la-page';
import { texteDe, textes } from '../../../../../../testing/texte/textes-dom';

const FORMATION = 'prompt-grand-public';
const HYPOTHESES = hypothesesDe(FORMATION);
const RECOPIE = 'Votre hypothèse\u00a0:';
const NOTE =
  'Vos réponses aux hypothèses restent dans ce navigateur. Le site compte seulement, sans savoir de qui il s’agit, si une réponse est juste avant et après.';

const enLigne = (texte: string): string => texte.replace(/[ \t\n\r\f]+/g, ' ').trim();

const compter = (texte: string, passage: string): number =>
  texte.split(enLigne(passage)).length - 1;

const refaireDe = (montees: EtapesMontees): HTMLElement =>
  montees.etape().querySelector<HTMLElement>('.refaire') ?? document.createElement('div');

const etapePosee = async (rang: number, issue: 'juste' | 'faux'): Promise<EtapesMontees> => {
  const montees = await etapesMontees(FORMATION, `/#etape-${rang + 2}`);
  await poserDansLaPage(montees, HYPOTHESES[rang], issue);
  return montees;
};

describe('ESS-3 · rien n’est écrit deux fois', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('« Jouer l’expert » démentie → issue, mesure et conseil une fois, effet, preuves et décision gardés', async () => {
    const montees = await etapePosee(0, 'faux');
    const texte = texteDe(montees.etape());

    expect(compter(texte, 'Hypothèse démentie')).toBe(1);
    expect(compter(texte, 'La mesure\u00a0: Aucune différence fiable')).toBe(1);
    expect(compter(texte, HYPOTHESES[0].lecon)).toBe(1);
    expect(texte).toContain('Ce que vaut cette pratique\u00a0:');
    expect(texte).not.toContain(RECOPIE);
    expect(montees.etape().querySelectorAll('.hypothese__source').length).toBe(
      HYPOTHESES[0].preuves.length,
    );
    expect(textes(montees.etape(), '.hypothese__decision button').length).toBe(2);
    expect(montees.etape().querySelectorAll('.hypothese input:checked').length).toBe(1);
  });

  for (const slug of FORMATIONS_A_HYPOTHESES) {
    it(`${slug} → aucune étape ne recopie la réponse, chaque conseil une fois`, async () => {
      const montees = await etapesMontees(slug);
      for (const [rang, hypothese] of hypothesesDe(slug).entries()) {
        await montees.aller(`/#etape-${rang + 2}`);
        await poserDansLaPage(montees, hypothese, 'faux');
        const texte = texteDe(montees.etape());

        expect(texte).not.toContain(RECOPIE);
        expect(compter(texte, hypothese.lecon)).withContext(hypothese.pratique).toBe(1);
      }
    });
  }

  it('curseur validé à 60 → il reste à 60, avec sa valeur, sans recopie', async () => {
    const rang = HYPOTHESES.findIndex(({ pratique }) => pratique === 'tout-dire');
    const montees = await etapesMontees(FORMATION, `/#etape-${rang + 2}`);
    choisirDans(montees.etape().querySelector<HTMLElement>('.hypothese'), [60]);
    await montees.presser('Je valide');

    expect(montees.etape().querySelector<HTMLInputElement>('.hypothese input')?.value).toBe('60');
    expect(texteDe(montees.etape().querySelector('.hypothese output'))).toBe('60\u00a0%');
    expect(texteDe(montees.etape())).not.toContain(RECOPIE);
  });

  it('cas refait raté → « Pas encore », puis la bonne réponse, puis « Refaire ce cas » depuis le bilan, jamais le conseil', async () => {
    const montees = await etapePosee(0, 'juste');
    await refaireDansLaPage(montees, HYPOTHESES[0], 'faux');

    expect(texteDe(refaireDe(montees))).toContain('Pas encore');
    expect(textes(refaireDe(montees), 'button')).toEqual(['Réessayer']);
    expect(compter(texteDe(montees.etape()), HYPOTHESES[0].lecon)).toBe(1);

    await montees.presser('Réessayer');
    await refaireDansLaPage(montees, HYPOTHESES[0], 'faux');

    expect(texteDe(refaireDe(montees))).toContain('La bonne réponse\u00a0:');
    expect(textes(refaireDe(montees), 'button')).toEqual([]);
    expect(compter(texteDe(montees.etape()), HYPOTHESES[0].lecon)).toBe(1);

    await montees.aller(`/#etape-${montees.etapes().length}`);
    montees.etape().querySelector<HTMLAnchorElement>('.points a')?.click();
    await montees.reposer();

    expect(montees.affichees()).toEqual([2]);
    expect(textes(refaireDe(montees), 'button')).toEqual(['Refaire ce cas']);
    expect(compter(texteDe(montees.etape()), HYPOTHESES[0].lecon)).toBe(1);
  });

  it('cas refait réussi → « Bien vu », sans le conseil', async () => {
    const montees = await etapePosee(0, 'juste');
    await refaireDansLaPage(montees, HYPOTHESES[0], 'juste');

    expect(texteDe(refaireDe(montees))).toContain('Bien vu');
    expect(texteDe(refaireDe(montees))).not.toContain(enLigne(HYPOTHESES[0].lecon));
  });

  for (const slug of FORMATIONS_A_HYPOTHESES) {
    it(`${slug} → la note entière au Départ, avant « Commencer », et là seulement`, async () => {
      const montees = await etapesMontees(slug);
      const depart = texteDe(montees.etape());

      expect(compter(depart, NOTE)).toBe(1);
      expect(depart.indexOf(NOTE)).toBeLessThan(depart.indexOf('Commencer'));
      expect(compter(texteDe(montees.page), NOTE)).toBe(1);

      await montees.aller('/#etape-2');

      expect(texteDe(montees.etape())).not.toMatch(/Vos réponses .*restent dans ce navigateur/);
    });
  }

  it('page servie sans script → la note une seule fois', async () => {
    const montees = await etapesMontees(FORMATION, '/', 'server');

    expect(montees.affichees().length).toBe(montees.etapes().length);
    expect(compter(texteDe(montees.page), NOTE)).toBe(1);
  });
});
