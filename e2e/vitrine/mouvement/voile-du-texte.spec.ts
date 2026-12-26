import { expect, test, type Page } from '@playwright/test';
import { ouvrir } from '../ouvrir';
import {
  COUCHE_DE_LA_BANDE,
  COUCHE_DE_LA_METHODE,
  COUCHE_DE_LA_TETE,
  TOILE_DE_FOND,
  afficherLaBarreDAdresse,
  boiteDeTete,
  cadresDesTextes,
  distanceAuxTextes,
  effacerLesTextes,
  exigerUnPointSurChaque,
  figureDuCiel,
  opaciteAutour,
  opacitesSurChaque,
  placer,
  redessiner,
  sansMouvement,
  sommeDOpacite,
  surLaToile,
  surUneToileSansSemis,
} from './toile';

const PART_VOILEE = 0.25;

const partVoilee = async (
  page: Page,
  toile: string,
  selecteur: string,
  rang?: number,
): Promise<number> => {
  await redessiner(page);
  const tous = await cadresDesTextes(page, selecteur);
  const cadres = rang === undefined ? tous : tous.slice(rang, rang + 1);
  const mesurer = async (): Promise<number> => {
    let somme = 0;
    for (const cadre of cadres) somme += await sommeDOpacite(page, toile, cadre);
    return somme;
  };
  const sousLeTexte = await mesurer();
  await effacerLesTextes(page);
  const horsTexte = await mesurer();
  expect(horsTexte).toBeGreaterThan(200);
  return sousLeTexte / horsTexte;
};

const etoileLoinDesMots = async (page: Page) => {
  await ouvrir(page, '/projets');
  await redessiner(page);
  const cadres = await cadresDesTextes(page);
  const etoile = figureDuCiel('Cassiopée', boiteDeTete(page)).sommets.find(
    (sommet) => distanceAuxTextes(sommet, cadres) > 60,
  );
  if (etoile === undefined) throw new Error('aucune étoile loin du texte');
  return { etoile, eclat: () => opaciteAutour(page, COUCHE_DE_LA_TETE, etoile.x, etoile.y, 1) };
};

test.describe('NUI-2 · le ciel s efface derrière le texte', () => {
  sansMouvement();

  test.describe('une étoile de Cassiopée et un texte posé à côté', () => {
    surUneToileSansSemis();

    test('NUI-2 · dans le texte, au plus un quart ; à 10 px, entre les deux ; à 23 px, entière', async ({
      page,
    }) => {
      const { etoile, eclat } = await etoileLoinDesMots(page);
      const eclatAvecUnTexteA = async (ecart: number): Promise<number> => {
        await page.evaluate(
          ([x, y, distance]) => {
            document.querySelector('#sonde')?.remove();
            const sonde = document.createElement('p');
            sonde.id = 'sonde';
            sonde.textContent = 'sonde';
            sonde.style.cssText = 'position: fixed; margin: 0; font: 20px/30px monospace';
            document.body.append(sonde);
            const { width, height } = sonde.getBoundingClientRect();
            sonde.style.left = `${distance === 0 ? x - width / 2 : x + distance}px`;
            sonde.style.top = `${y - height / 2}px`;
          },
          [etoile.x, etoile.y, ecart] as const,
        );
        await redessiner(page);
        return eclat();
      };

      const entiere = await eclat();
      expect(entiere).toBeGreaterThan(150);
      expect(await eclatAvecUnTexteA(0)).toBeLessThanOrEqual(entiere * PART_VOILEE);
      const aDix = await eclatAvecUnTexteA(10);
      expect(aDix).toBeGreaterThan(entiere * (PART_VOILEE + 0.05));
      expect(aDix).toBeLessThan(entiere * 0.95);
      expect(await eclatAvecUnTexteA(23)).toBe(entiere);
    });

    for (const [nom, selecteur] of [
      ['le bouton « Formation » du menu', '.asili-nav__trigger'],
      ['un bouton de la page', 'main .btn'],
    ] as const) {
      test(`INT-6 · ${nom} voile lui aussi l étoile qu il couvre`, async ({ page }) => {
        const { etoile, eclat } = await etoileLoinDesMots(page);
        const entiere = await eclat();
        expect(entiere).toBeGreaterThan(150);
        await page
          .locator(selecteur)
          .first()
          .evaluate((bouton, { x, y }) => {
            const { left, top, width, height } = bouton.getBoundingClientRect();
            bouton.style.transform = `translate(${x - left - width / 2}px, ${y - top - height / 2}px)`;
          }, etoile);
        await redessiner(page);

        expect(await eclat()).toBeLessThanOrEqual(entiere * PART_VOILEE);
      });
    }
  });

  test.describe('le ciel entier derrière les textes du site', () => {
    surLaToile();

    test('NUI-2 · accueil : derrière le titre et derrière le chapô de la bande d appel, au plus un quart', async ({
      page,
    }) => {
      await ouvrir(page, '/');
      expect(await partVoilee(page, COUCHE_DE_LA_TETE, '.hero h1')).toBeLessThanOrEqual(
        PART_VOILEE,
      );

      await ouvrir(page, '/');
      await placer(page, '.cta', 120);
      expect(await partVoilee(page, COUCHE_DE_LA_BANDE, '.cta .cta-lead')).toBeLessThanOrEqual(
        PART_VOILEE,
      );
    });

    for (const [chemin, zone, toile] of [
      ['/', '.hero-cta a, .hero-cta button', COUCHE_DE_LA_TETE],
      ['/presentation', '.hero-meta-rows .row', COUCHE_DE_LA_TETE],
      ['/offer', 'main summary', TOILE_DE_FOND],
    ] as const) {
      test(`INT-6 · ${chemin} : au plus un quart derrière « ${zone} »`, async ({ page }) => {
        await ouvrir(page, chemin);
        await placer(page, zone.split(',')[0], 300);

        expect(await partVoilee(page, toile, zone)).toBeLessThanOrEqual(PART_VOILEE);
      });
    }

    test('INT-6 · contact : aucune étoile ne brille derrière les liens du menu', async ({
      page,
    }) => {
      await ouvrir(page, '/contact');

      expect(await partVoilee(page, COUCHE_DE_LA_TETE, '.asili-nav a')).toBeLessThanOrEqual(
        PART_VOILEE,
      );
    });

    test('NUI-2 · /presentation : derrière le détail d une étape au plus un quart, chaque rond garde son point', async ({
      page,
    }) => {
      await ouvrir(page, '/presentation');
      await placer(page, '.ai-steps', 200);
      await redessiner(page);
      await exigerUnPointSurChaque(page, '.ai-method .ai-n', COUCHE_DE_LA_METHODE);

      expect(await partVoilee(page, COUCHE_DE_LA_METHODE, '.ai-method .ai-d')).toBeLessThanOrEqual(
        PART_VOILEE,
      );
    });

    test('NUI-2 · barre d adresse affichée : le fond garde l échelle de l écran, chaque étape garde son point', async ({
      page,
    }) => {
      await afficherLaBarreDAdresse(page);
      await ouvrir(page, '/');
      await placer(page, 'app-asili-method .num', 60);
      await redessiner(page);

      const [premier, deuxieme] = await opacitesSurChaque(page, 'app-asili-method .num');
      expect(premier).toBeGreaterThanOrEqual(120);
      expect(deuxieme).toBeGreaterThanOrEqual(120);
    });

    test('NUI-2 · /privacy : le treizième texte à l écran est voilé comme les autres', async ({
      page,
    }) => {
      await ouvrir(page, '/privacy');
      await placer(page, 'main h2 >> nth=2', 300);
      expect((await cadresDesTextes(page, 'main')).length).toBeGreaterThan(13);

      expect(await partVoilee(page, TOILE_DE_FOND, 'main', 12)).toBeLessThanOrEqual(PART_VOILEE);
    });
  });
});
