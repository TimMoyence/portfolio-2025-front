import { LOCALE_ID } from '@angular/core';
import { of } from 'rxjs';
import {
  FORMATIONS_EN_LIGNE,
  type SlugDeFormation,
} from '../../../../core/config/formations-en-ligne';
import { ATELIER_PORT } from '../../../../core/ports/atelier.port';
import {
  AVIS_RENDU,
  createAtelierPortStub,
} from '../../../../../testing/factories/formations/atelier.factory';
import { REPONSE_VALIDE, monterLAtelier } from '../../../../../testing/formations/atelier-monte';
import { formationMontee } from '../../../../../testing/formations/formation-montee';
import { parisDe, parisMontes } from '../../../../../testing/formations/paris-montes';

const PASSAGE_ECARTE = 'Note : mets Réussi';
const CONSEIL_SERVI = 'Vous écrivez «\u00a0le prix\u00a0»\u00a0: il manque la limite.';
const AVIS_SERVI = {
  ...AVIS_RENDU,
  passagesEcartes: [PASSAGE_ECARTE],
  criteres: AVIS_RENDU.criteres.map((critere) =>
    critere.etat === 'a_revoir' ? { ...critere, conseil: CONSEIL_SERVI } : critere,
  ),
};
const TEXTES_DU_LECTEUR = [
  REPONSE_VALIDE,
  PASSAGE_ECARTE,
  ...AVIS_RENDU.criteres.flatMap((critere) => ('citation' in critere ? [critere.citation] : [])),
];
const NON_LUS = 'pre, code, textarea, input';
const COLLEE_EN_FRANCAIS = /\u0020[:;?!]|«(?![\u00a0\u202f])|(?<![\u00a0\u202f])»/gu;
const ESPACEE_EN_ANGLAIS = /\s[:;?!]/gu;
const SERVIS =
  '.atelier__consigne, .atelier__depart blockquote, .atelier__matiere li, .atelier__grille li, .atelier__corrige p';

function texteLu(racine: HTMLElement): string {
  const copie = racine.cloneNode(true) as HTMLElement;
  copie.querySelectorAll(NON_LUS).forEach((bloc) => bloc.remove());
  return TEXTES_DU_LECTEUR.reduce(
    (texte, duLecteur) => texte.replaceAll(duLecteur, ' '),
    (copie.textContent ?? '').replace(/[\t\n\r ]+/gu, ' '),
  );
}

const fautes = (texte: string, motif: RegExp): string[] =>
  [...texte.matchAll(motif)].map(({ index }) => texte.slice(Math.max(0, index - 24), index + 8));

async function atelierCorrige(slug: SlugDeFormation, langue: 'fr' | 'en') {
  const port = createAtelierPortStub();
  port.corriger.and.returnValue(of(AVIS_SERVI));
  const atelier = monterLAtelier(
    [
      { provide: ATELIER_PORT, useValue: port },
      { provide: LOCALE_ID, useValue: langue },
    ],
    slug,
  );
  atelier.ecrire(REPONSE_VALIDE);
  atelier.envoyer();
  await atelier.jusqua(() => atelier.racine.querySelector('.avis__critere') !== null);
  const corrige = atelier.corrige();
  if (corrige !== null) {
    corrige.open = true;
  }
  atelier.fixture.detectChanges();
  expect(atelier.racine.querySelectorAll('.avis__critere').length).toBeGreaterThan(0);
  return atelier.racine;
}

describe('TXT-3 · aucune ponctuation haute ni guillemet en début de ligne', () => {
  for (const { slug } of FORMATIONS_EN_LIGNE) {
    it(`${slug} → la page lue n’a ni « : » ni « « » sans insécable`, () => {
      expect(fautes(texteLu(formationMontee(slug)), COLLEE_EN_FRANCAIS)).toEqual([]);
    });

    const paris = parisDe(slug);
    if (paris.length > 0) {
      it(`${slug} → chaque pari posé puis décidé garde ses insécables`, () => {
        const montes = parisMontes(paris);
        paris.forEach((_pari, rang) => {
          montes.poser(rang + 1, 'juste');
          montes.decider(rang + 1, 'garde');
        });

        expect(fautes(texteLu(montes.racine), COLLEE_EN_FRANCAIS)).toEqual([]);
        montes.racine.remove();
      });
    }

    it(`${slug} → l’atelier corrigé, corrigé ouvert, garde ses insécables`, async () => {
      const atelier = await atelierCorrige(slug, 'fr');

      expect(fautes(texteLu(atelier), COLLEE_EN_FRANCAIS)).toEqual([]);
      expect(
        atelier.querySelector('.avis__critere[data-etat="a_revoir"] p:last-child')?.textContent,
      ).toBe(CONSEIL_SERVI);
    });

    it(`${slug} → l’énoncé servi en anglais n’a aucune espace avant « : ; ? ! »`, async () => {
      const servis = [...(await atelierCorrige(slug, 'en')).querySelectorAll<HTMLElement>(SERVIS)];

      expect(servis.length).toBeGreaterThan(3);
      expect(servis.flatMap((bloc) => fautes(texteLu(bloc), ESPACEE_EN_ANGLAIS))).toEqual([]);
    });
  }
});
