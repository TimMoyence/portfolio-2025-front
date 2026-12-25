import { REPONSE_VALIDE } from '../../../../../testing/formations/atelier-monte';
import {
  atelierCorrige,
  etapesMontees,
  etapesRouvertes,
  type EtapesMontees,
} from '../../../../../testing/formations/etapes-montees';
import { CONTENUS } from '../contenus/contenus';
import { effacerLeProgres, lireLeProgres, type Progres } from './progres';

const FORMATION = 'prompt-grand-public';
const A_CAS_REEL = 'automatiser-avec-ia';
const CLE = `fp.progres.${FORMATION}`;

const garde = (): Progres =>
  lireLeProgres({ slug: FORMATION, contenu: CONTENUS[FORMATION], passe: 1 });

const signaler = (key: string): boolean =>
  window.dispatchEvent(new StorageEvent('storage', { key }));

async function reponduPuisEtape(etape: number): Promise<EtapesMontees> {
  const montees = await etapesMontees(FORMATION, '/#etape-2');
  await montees.valider();
  await montees.aller(`/#etape-${etape}`);
  expect(Object.keys(garde().passages).length).toBe(1);
  return montees;
}

describe('BIL-3 · deux onglets, une seule progression', () => {
  it('« Tout effacer » ailleurs, puis « Continuer » ici → les réponses effacées ne reviennent pas', async () => {
    const montees = await reponduPuisEtape(4);
    effacerLeProgres(FORMATION);
    signaler(CLE);
    await montees.reposer();

    expect(localStorage.getItem(CLE)).toBeNull();

    await montees.aller('/#etape-5');

    expect(garde()).toEqual(
      jasmine.objectContaining({ etape: 5, passages: {}, decisions: {}, criteres: {} }),
    );
  });

  it('effacé ailleurs, puis une réponse posée ici → l’étape affichée et cette seule réponse', async () => {
    const montees = await reponduPuisEtape(5);
    const [effacee] = Object.keys(garde().passages);
    effacerLeProgres(FORMATION);
    signaler(CLE);
    await montees.reposer();
    await montees.valider();

    expect(garde().etape).toBe(5);
    expect(Object.keys(garde().passages).length).toBe(1);
    expect(garde().passages[effacee]).toBeUndefined();
  });

  for (const [retour, evenement] of [
    ['avancé dans un autre onglet', () => new StorageEvent('storage', { key: CLE })],
    [
      'page rendue par le bouton « Précédent »',
      () => new PageTransitionEvent('pageshow', { persisted: true }),
    ],
  ] as const) {
    it(`${retour} → l’étape la plus loin et les réponses restent`, async () => {
      await reponduPuisEtape(6);
      const avance = localStorage.getItem(CLE) ?? '';
      localStorage.clear();
      const montees = await etapesRouvertes(FORMATION);
      localStorage.setItem(CLE, avance);
      window.dispatchEvent(evenement());
      await montees.reposer();

      expect(montees.liens()).toEqual(['Reprendre à l’étape 6']);

      await montees.aller('/#etape-2');

      expect(localStorage.getItem(CLE)).toBe(avance);
    });
  }

  it('une autre formation change ailleurs → celle-ci garde ses réponses', async () => {
    const montees = await reponduPuisEtape(4);
    effacerLeProgres(FORMATION);
    signaler(`fp.progres.${A_CAS_REEL}`);
    await montees.aller('/#etape-5');

    expect(Object.keys(garde().passages).length).toBe(1);
  });

  it('effacé ailleurs pendant qu’un texte s’écrit ici → le texte reste dans le champ', async () => {
    const montees = await etapesMontees(A_CAS_REEL, '/#etape-2');
    montees.ecrire();
    effacerLeProgres(A_CAS_REEL);
    signaler(`fp.progres.${A_CAS_REEL}`);
    await montees.reposer();

    expect(montees.page.querySelector('textarea')?.value).toBe(REPONSE_VALIDE);
  });

  it('effacé ailleurs pendant qu’un texte s’écrit dans « À refaire » → le texte reste, et sa correction seule est gardée', async () => {
    const montees = await atelierCorrige(A_CAS_REEL);
    await montees.aller('/#etape-5');
    montees.ecrire();
    localStorage.clear();
    window.dispatchEvent(new StorageEvent('storage', { key: null }));
    await montees.reposer();

    expect(montees.etape().querySelector('textarea')?.value).toBe(REPONSE_VALIDE);

    await montees.corriger();
    const { etape, criteres } = lireLeProgres({
      slug: A_CAS_REEL,
      contenu: CONTENUS[A_CAS_REEL],
      passe: 1,
    });

    expect(etape).toBe(5);
    expect(Object.keys(criteres)).toEqual(['refaire']);
  });

  it('le navigateur ne restaure pas le texte d’un atelier', async () => {
    const { page } = await etapesMontees(A_CAS_REEL, '/#etape-2');

    expect(page.querySelector('textarea')?.form?.autocomplete).toBe('off');
  });

  it('« Recommencer » depuis Départ → le clavier repart du titre de Départ', async () => {
    await reponduPuisEtape(4);
    const rouvertes = await etapesRouvertes(FORMATION);
    await rouvertes.presser('Recommencer');

    expect(document.activeElement).toBe(rouvertes.page.querySelector('[data-etape="1"] h2'));
  });
});
