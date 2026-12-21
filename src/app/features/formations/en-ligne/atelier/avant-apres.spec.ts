import { of } from 'rxjs';
import type { CorrectionRendueDto } from '../../../../../../contrat/types.gen';
import { createAtelierPortStub } from '../../../../../testing/factories/formations/atelier.factory';
import { monterAvecLePort, REPONSE_VALIDE } from '../../../../../testing/formations/atelier-monte';
import { texteDe } from '../../../../../testing/texte/textes-dom';
import type { SlugDeFormation } from '../../../../core/config/formations/formations-en-ligne';

const GRAND_PUBLIC = 'prompt-grand-public';

type CritereRendu = CorrectionRendueDto['criteres'][number];

const DISAIT = 'La demande de départ disait\u00a0: «\u00a0mon chauffage est en panne\u00a0»';
const TAISAIT = 'La demande de départ n’en disait rien';
const CONSEIL = 'Dites depuis quand.';
const CITATION = 'froid depuis le lundi 7 décembre';
const SANS_PREUVE =
  'Le correcteur n’a pas trouvé de preuve nette\u00a0: relisez ce point avec le corrigé.';
const DEMANDE = 'Écris un mail à mon propriétaire, mon chauffage est en panne.';

const reussi = (id: string): CritereRendu => ({
  id,
  intitule: `Critère ${id}`,
  etat: 'reussi',
  citation: CITATION,
});
const aRevoir = (id: string): CritereRendu => ({
  id,
  intitule: `Critère ${id}`,
  etat: 'a_revoir',
  conseil: CONSEIL,
});
const aVerifier = (id: string): CritereRendu => ({
  id,
  intitule: `Critère ${id}`,
  etat: 'a_verifier',
});

const corriger = async (criteres: CritereRendu[], slug: SlugDeFormation = GRAND_PUBLIC) => {
  const port = createAtelierPortStub();
  port.corriger.and.returnValue(of({ statut: 'corrigee', criteres, passagesEcartes: [] }));
  const atelier = monterAvecLePort(port, slug);
  const avant = atelier.texte();
  atelier.ecrire(REPONSE_VALIDE);
  atelier.envoyer();
  await atelier.jusqua(() => atelier.racine.querySelector('.avis__critere') !== null);
  return {
    avant,
    avis: [...atelier.racine.querySelectorAll('.avis__critere')].map(texteDe),
  };
};

describe('ATE-1 · la réécriture se lit face à la demande de départ', () => {
  it('la demande de départ se lit avant d’écrire, sans dire ce qui lui manque', async () => {
    const { avant } = await corriger([reussi('faits')]);

    expect(avant).toContain('La demande de départ');
    expect(avant).toContain(DEMANDE);
    expect(avant).not.toContain('disait');
  });

  for (const [etat, critere, depart, suite] of [
    [
      'réussi, dit au départ',
      reussi('faits'),
      DISAIT,
      `Vous écrivez\u00a0: «\u00a0${CITATION}\u00a0»`,
    ],
    ['à revoir, dit au départ', aRevoir('faits'), DISAIT, CONSEIL],
    ['à vérifier, dit au départ', aVerifier('faits'), DISAIT, SANS_PREUVE],
    [
      'réussi, tu au départ',
      reussi('resultat'),
      TAISAIT,
      `Vous écrivez\u00a0: «\u00a0${CITATION}\u00a0»`,
    ],
    ['à revoir, tu au départ', aRevoir('resultat'), TAISAIT, CONSEIL],
    ['à vérifier, tu au départ', aVerifier('resultat'), TAISAIT, SANS_PREUVE],
  ] as const) {
    it(`critère ${etat} → les deux faces`, async () => {
      const { avis } = await corriger([critere]);

      expect(avis.length).toBe(1);
      expect(avis[0]).toContain(depart);
      expect(avis[0]).toContain(suite);
      expect(avis[0].indexOf(depart)).toBeLessThan(avis[0].indexOf(suite));
      expect(avis[0]).not.toContain(depart === DISAIT ? TAISAIT : DISAIT);
    });
  }

  it('correction indisponible → le corrigé s’ouvre, la demande reste, aucun face-à-face', async () => {
    const port = createAtelierPortStub();
    port.corriger.and.returnValue(of({ statut: 'indisponible' }));
    const atelier = monterAvecLePort(port, GRAND_PUBLIC);
    atelier.ecrire(REPONSE_VALIDE);
    atelier.envoyer();
    await atelier.jusqua(() => atelier.corrige()?.open === true);

    expect(atelier.texte()).toContain('La correction est indisponible pour le moment.');
    expect(atelier.corrige()?.open).toBe(true);
    expect(atelier.texte()).toContain(DEMANDE);
    expect(atelier.texte()).not.toContain('disait');
  });

  it('un atelier sans demande de départ n’en parle jamais', async () => {
    const { avant, avis } = await corriger([reussi('source')], 'automatiser-avec-ia');

    expect(avis[0]).toContain('Vous écrivez');
    expect(`${avant} ${avis.join(' ')}`).not.toContain('demande de départ');
  });
});
