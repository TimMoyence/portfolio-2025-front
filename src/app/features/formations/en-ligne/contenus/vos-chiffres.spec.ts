import { formationMontee } from '../../../../../testing/formations/formation-montee';
import {
  type ChiffresMontes,
  chiffresMontes,
} from '../../../../../testing/formations/chiffres-montes';
import { texteDe, textes } from '../../../../../testing/texte/textes-dom';

const DIAGNOSTICS = ['Peu montrée', 'Montrée mais mal placée', 'Bien placée mais peu choisie'];
const JAMAIS_MONTREE = 'Google n’a pas encore montré cette page.';
const REFUS_IMPRESSIONS = 'Indiquez un nombre entier d’impressions.';
const REFUS_CLICS = 'Indiquez un nombre entier de clics.';
const REFUS_POSITION = 'Indiquez la position moyenne, à partir de 1.';
const REFUS_COMPARAISON = 'Il ne peut pas y avoir plus de clics que d’impressions.';

function sansResultat(chiffres: ChiffresMontes): void {
  expect(chiffres.taux()).toBe('');
  expect(chiffres.diagnostics()).toEqual([]);
}

describe('REF-2 · le lecteur lit ses propres chiffres', () => {
  for (const [impressions, clics, position, taux] of [
    ['2 098', '0', '10,7', '0\u00a0%'],
    ['2\u202f098', '0', '10,7', '0\u00a0%'],
    ['1 540', '4', '3', '0,3\u00a0%'],
    ['1000', '200', '2', '20\u00a0%'],
    ['2 930', '1', '10.7', 'moins de 0,1\u00a0%'],
    ['1 500', '1', '4', '0,1\u00a0%'],
  ] as const) {
    it(`${impressions} impressions, ${clics} clic(s), position ${position} → « ${taux} », les trois diagnostics, aucun choisi`, () => {
      const chiffres = chiffresMontes();
      chiffres.saisir(impressions, clics, position);

      expect(chiffres.taux()).toBe(taux);
      expect(chiffres.refus()).toBe('');
      expect(chiffres.diagnostics()).toEqual(DIAGNOSTICS);
      expect(chiffres.choisis()).toBe(0);
      expect(chiffres.conseil()).toBe('');
    });
  }

  it('position 10,7 → rappelée avec le taux', () => {
    const chiffres = chiffresMontes();
    chiffres.saisir('2 098', '0', '10,7');

    expect(texteDe(chiffres.resultat())).toContain('10,7');
  });

  for (const [rang, conseil] of [
    [0, 'le contenu ne répond pas à ces recherches'],
    [1, 'Le contenu d’abord, le titre ensuite'],
    [2, 'Le titre, puis la description'],
  ] as const) {
    it(`« ${DIAGNOSTICS[rang]} » choisi → le conseil de la méthode`, () => {
      const chiffres = chiffresMontes();
      chiffres.saisir('1 540', '4', '3');
      chiffres.choisir(rang);

      expect(chiffres.conseil().toLowerCase()).toContain(conseil.toLowerCase());
    });
  }

  for (const [impressions, clics, position, refus] of [
    ['', '', '', REFUS_IMPRESSIONS],
    ['12,5', '1', '3', REFUS_IMPRESSIONS],
    ['100', '', '', REFUS_CLICS],
    ['100', '−3', '3', REFUS_CLICS],
    ['100', '-3', '3', REFUS_CLICS],
    ['100', '1,5', '3', REFUS_CLICS],
    ['100', '3', '', REFUS_POSITION],
    ['100', '3', '0,5', REFUS_POSITION],
    ['100', '200', '', REFUS_POSITION],
    ['100', '200', '3', REFUS_COMPARAISON],
    ['0', '5', '', REFUS_COMPARAISON],
    ['0', '5', '3', REFUS_COMPARAISON],
  ] as const) {
    it(`« ${impressions} », « ${clics} », « ${position} » → un seul refus : ${refus}`, () => {
      const chiffres = chiffresMontes();
      chiffres.saisir(impressions, clics, position);

      expect(chiffres.refus()).toBe(refus);
      sansResultat(chiffres);
    });
  }

  for (const position of ['', '3']) {
    it(`0 impression, 0 clic, position « ${position} » → jamais montrée, sans taux ni refus`, () => {
      const chiffres = chiffresMontes();
      chiffres.saisir('0', '0', position);

      expect(texteDe(chiffres.resultat())).toContain(JAMAIS_MONTREE);
      expect(texteDe(chiffres.resultat())).not.toContain('%');
      expect(chiffres.refus()).toBe('');
      sansResultat(chiffres);
    });
  }

  it('un résultat puis une saisie refusée → l’ancien taux et l’ancien choix disparaissent', () => {
    const chiffres = chiffresMontes();
    chiffres.saisir('1000', '200', '2');
    chiffres.choisir(2);
    chiffres.saisir('1000', '', '2');

    expect(chiffres.refus()).toBe(REFUS_CLICS);
    sansResultat(chiffres);
  });

  it('page rouverte après saisie et choix → champs vides, rien dans le stockage, rien dans l’adresse', () => {
    const garder = spyOn(Storage.prototype, 'setItem').and.callThrough();
    const adresse = location.href;
    const chiffres = chiffresMontes();
    chiffres.saisir('1 540', '4', '3');
    chiffres.choisir(1);

    expect(chiffres.taux()).toBe('0,3\u00a0%');
    expect(garder).not.toHaveBeenCalled();
    expect(location.href).toBe(adresse);
    expect(chiffres.rouvrir().valeurs()).toEqual(['', '', '']);
  });

  it('étape Comprendre de audit-seo-diy → la saisie ; les deux autres formations à cas réel → aucune', () => {
    const etapeDe = (page: HTMLElement): string | undefined =>
      page.querySelector('app-vos-chiffres')?.closest<HTMLElement>('[data-etape]')?.dataset[
        'etape'
      ];

    expect(etapeDe(formationMontee('audit-seo-diy'))).toBe('4');
  });

  for (const slug of ['automatiser-avec-ia', 'prouver-son-code-avec-une-ia'] as const) {
    it(`${slug} → aucune saisie de chiffres`, () => {
      const page = formationMontee(slug);

      expect(textes(page, 'h2').length).toBeGreaterThan(3);
      expect(page.querySelector('app-vos-chiffres')).toBeNull();
    });
  }
});
