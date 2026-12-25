import { texteDe, textes } from '../../../../../testing/texte/textes-dom';
import { REPONSE_VALIDE } from '../../../../../testing/formations/atelier-monte';
import { etapesMontees } from '../../../../../testing/formations/etapes-montees';
import { hypothesesDe } from '../../../../../testing/formations/hypotheses-montees';

const FORMATION = 'prompt-grand-public';
const ATELIER = 8;
const BILAN = 10;
const BAS_DE_PAGE = 400;

describe('ETP-3 · avancer, revenir, ouvrir une étape', () => {
  it('Départ → « Commencer » seul ; Bilan → « Précédent » seul', async () => {
    const montees = await etapesMontees(FORMATION);

    expect(montees.liens()).toEqual(['Commencer']);

    await montees.aller(`/#etape-${BILAN}`);

    expect(montees.liens()).toEqual(['Précédent']);
  });

  it('hypothèse sans réponse → « Passer » ; répondue, cas refait ou non → « Continuer »', async () => {
    const montees = await etapesMontees(FORMATION, '/#etape-2');

    expect(montees.liens()).toEqual(['Précédent', 'Passer']);

    await montees.valider();

    expect(montees.liens()).toEqual(['Précédent', 'Continuer']);
  });

  it('atelier non corrigé → « Passer » ; corrigé → « Continuer », puis « À refaire » de même', async () => {
    const montees = await etapesMontees('automatiser-avec-ia', '/#etape-2');

    for (const etape of [2, 5]) {
      await montees.aller(`/#etape-${etape}`);

      expect(montees.affichees()).toEqual([etape]);
      expect(montees.liens()).toEqual(['Précédent', 'Passer']);

      await montees.corriger();

      expect(montees.liens()).toEqual(['Précédent', 'Continuer']);
    }
  });

  it('étape 2 validée, « Continuer » → étape 3, son adresse, le focus sur son titre, l’écran en haut', async () => {
    const montees = await etapesMontees(FORMATION, '/#etape-2');
    await montees.valider();
    const cale = document.createElement('div');
    cale.style.height = '300vh';
    document.body.append(cale);
    window.scrollTo(0, BAS_DE_PAGE);

    await montees.suivre('Continuer');

    expect(montees.affichees()).toEqual([3]);
    expect(montees.adresse()).toContain('#etape-3');
    expect(document.activeElement).toBe(montees.etape().querySelector('h2'));
    expect(texteDe(document.activeElement)).toBe(texteDe(montees.etape().querySelector('h2')));
    expect(window.scrollY).toBe(0);
    cale.remove();
  });

  it('retour du navigateur → l’étape d’avant, puis Départ', async () => {
    const montees = await etapesMontees(FORMATION);
    await montees.suivre('Commencer');
    await montees.suivre('Passer');

    expect(montees.affichees()).toEqual([3]);

    await montees.reculer();

    expect(montees.affichees()).toEqual([2]);

    await montees.reculer();

    expect(montees.affichees()).toEqual([1]);
  });

  it('« Précédent » → l’étape d’avant', async () => {
    const montees = await etapesMontees(FORMATION, '/#etape-4');
    await montees.suivre('Précédent');

    expect(montees.affichees()).toEqual([3]);
    expect(montees.adresse()).toContain('#etape-3');
  });

  it('sommaire → chaque étape par son nom, la courante marquée, un clic y mène et le referme', async () => {
    const montees = await etapesMontees(FORMATION, '/#etape-2');
    const sommaire = montees.page.querySelector<HTMLDetailsElement>('details.repere');

    expect(textes(montees.page, '.repere ol a')).toEqual([
      'Départ',
      ...hypothesesDe(FORMATION).map(({ nom }) => nom.replace(/[ \t\n\r\f]+/g, ' ')),
      'Atelier',
      'À refaire',
      'Bilan',
    ]);
    expect(textes(montees.page, '.repere ol a[aria-current="step"]')).toEqual([
      hypothesesDe(FORMATION)[0].nom,
    ]);

    if (sommaire !== null) sommaire.open = true;
    await montees.suivre('Atelier');

    expect(montees.affichees()).toEqual([ATELIER]);
    expect(sommaire?.open).toBeFalse();
  });

  it('« #etape-4 » ouverte directement → étape 4', async () => {
    expect((await etapesMontees(FORMATION, '/#etape-4')).affichees()).toEqual([4]);
  });

  for (const fragment of ['etape-99', 'etape-0', 'etape-abc', 'etape-', 'etape-2x', 'etape-11']) {
    it(`« #${fragment} » → Départ, jamais une page vide`, async () => {
      expect((await etapesMontees(FORMATION, `/#${fragment}`)).affichees()).toEqual([1]);
    });
  }

  for (const fragment of ['contenu', 'main-content', 'sources']) {
    it(`étape 5, puis « #${fragment} » → toujours l’étape 5`, async () => {
      const montees = await etapesMontees(FORMATION, '/#etape-5');
      await montees.aller(`/#${fragment}`);

      expect(montees.affichees()).toEqual([5]);
    });
  }

  it('réponse donnée, étape changée puis retour → la réponse et son résultat restent', async () => {
    const montees = await etapesMontees(FORMATION, '/#etape-2');
    await montees.valider();
    await montees.suivre('Continuer');
    await montees.reculer();

    expect(montees.affichees()).toEqual([2]);
    expect(montees.etape().querySelector('.hypothese__resultat')).not.toBeNull();
    expect(montees.etape().querySelectorAll('.hypothese input:checked').length).toBe(1);
  });

  it('texte d’atelier écrit, étape changée puis retour → le texte reste', async () => {
    const montees = await etapesMontees(FORMATION, `/#etape-${ATELIER}`);
    montees.ecrire();
    await montees.suivre('Passer');
    await montees.reculer();

    expect(montees.affichees()).toEqual([ATELIER]);
    expect(montees.etape().querySelector('textarea')?.value).toBe(REPONSE_VALIDE);
  });
});
