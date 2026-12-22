import { TestBed } from '@angular/core/testing';
import {
  buildCadrans,
  buildCurseur,
  buildDuel,
} from '../../../../../../testing/factories/formations/pari.factory';
import { parisDe, parisMontes } from '../../../../../../testing/formations/paris-montes';
import { texteDe } from '../../../../../../testing/texte/textes-dom';
import { FORMATIONS_A_PARIER } from '../../contenus/titres';

const SANS_CHOIX = 'Choisissez une réponse avant de parier.';
const CADRANS_INCOMPLETS = 'Répondez aux deux questions avant de parier.';

const contenuDuStockage = (): string =>
  JSON.stringify([{ ...localStorage }, { ...sessionStorage }]);

describe('PAR-1 · un pari cache son résultat, puis se verrouille', () => {
  const monter = () => parisMontes([buildDuel(), buildCurseur(), buildCadrans()]);
  const parierSurLaPremiere = () => {
    const paris = monter();
    paris.repondre(1, [0]);
    paris.parier(1);
    return paris;
  };

  it('avant le pari → ni effet, ni issue, ni chiffre d’étude, ni lien arXiv', () => {
    const paris = monter();

    for (const numero of [1, 2, 3]) {
      const carte = paris.carte(numero);
      expect(carte.querySelector('.pari__resultat')).toBeNull();
      expect(carte.innerHTML).not.toContain('arxiv.org');
      expect(texteDe(carte)).not.toMatch(/Pari (confirmé|démenti)|Ça (aide|nuit|dépend|ne change)/);
      expect(texteDe(carte)).not.toContain(buildDuel().preuves[0].mesure);
      expect(texteDe(carte)).not.toContain('39');
    }
  });

  it('« La première » puis « Je parie » → verrouillé, résultat sur place, les autres intacts', () => {
    const paris = parierSurLaPremiere();
    const carte = paris.carte(1);

    expect(paris.resultat(1)).toContain('Votre pari\u00a0: La première');
    expect(paris.resultat(1)).toContain('Pari démenti');
    expect(paris.resultat(1)).toContain('Ça ne change rien');
    expect(paris.resultat(1)).toContain(buildDuel().preuves[0].mesure);
    expect(carte.querySelector('a')?.getAttribute('href')).toBe('https://arxiv.org/abs/2512.05858');
    expect([...carte.querySelectorAll('input')].every((champ) => champ.matches(':disabled'))).toBe(
      true,
    );
    expect([...carte.querySelectorAll('button')].map(texteDe)).not.toContain('Je parie');
    expect(paris.carte(2).querySelector('.pari__resultat')).toBeNull();
    expect(paris.carte(3).querySelector('.pari__resultat')).toBeNull();
  });

  it('un pari démenti dit ce qui a été mesuré', () => {
    const paris = parierSurLaPremiere();

    expect(paris.resultat(1)).toContain('La mesure\u00a0: Aucune différence');
  });

  it('le focus va au titre du résultat', async () => {
    parierSurLaPremiere();
    await Promise.resolve();

    expect(texteDe(document.activeElement)).toBe('Pari démenti');
  });

  it('curseur posé à 35 → « Votre pari : 35 % », mesure et tolérance distinctes', () => {
    const paris = monter();
    paris.repondre(2, [35]);
    paris.parier(2);

    expect(paris.resultat(2)).toContain('Pari confirmé');
    expect(paris.resultat(2)).toContain('Votre pari\u00a0: 35\u00a0%');
    expect(paris.resultat(2)).toContain('La mesure\u00a0: 39\u00a0%');
    expect(paris.resultat(2)).toContain('accepté de 35 à 45\u00a0%');
  });

  it('curseur jamais déplacé → refusé, sans valeur affichée', () => {
    const paris = monter();

    expect(texteDe(paris.carte(2).querySelector('output'))).toBe('');

    paris.parier(2);

    expect(paris.refus(2)).toBe(SANS_CHOIX);
    expect(paris.carte(2).querySelector('.pari__resultat')).toBeNull();
  });

  it('curseur déplacé puis ramené à 0 → « Votre pari : 0 % »', () => {
    const paris = monter();
    paris.repondre(2, [20]);
    paris.repondre(2, [0]);

    expect(texteDe(paris.carte(2).querySelector('output'))).toBe('0\u00a0%');

    paris.parier(2);

    expect(paris.resultat(2)).toContain('Votre pari\u00a0: 0\u00a0%');
    expect(paris.resultat(2)).toContain('Pari démenti');
  });

  it('sans choix → refus ; une réponse choisie ensuite l’efface et ouvre le résultat', () => {
    const paris = monter();
    paris.parier(1);

    expect(paris.refus(1)).toBe(SANS_CHOIX);

    paris.repondre(1, [2]);
    paris.parier(1);

    expect(paris.refus(1)).toBe('');
    expect(paris.resultat(1)).toContain('Pari confirmé');
  });

  it('deux cadrans, un seul ou aucun rempli → refus qui le dit', () => {
    const paris = monter();
    paris.parier(3);

    expect(paris.refus(3)).toBe(CADRANS_INCOMPLETS);

    paris.repondre(3, [1]);
    paris.parier(3);

    expect(paris.refus(3)).toBe(CADRANS_INCOMPLETS);
    expect(paris.carte(3).querySelector('.pari__resultat')).toBeNull();
  });

  it('option cochée avant que la page réponde → elle compte', () => {
    const paris = monter();
    const option = paris.carte(1).querySelectorAll<HTMLInputElement>('input[type="radio"]')[1];
    option.checked = true;
    paris.parier(1);

    expect(paris.resultat(1)).toContain('Votre pari\u00a0: La seconde');
  });

  it('curseur déplacé avant que la page réponde → il compte', () => {
    const paris = monter();
    const curseur = paris.carte(2).querySelector('input') as HTMLInputElement;
    curseur.value = '40';
    paris.parier(2);

    expect(paris.resultat(2)).toContain('Votre pari\u00a0: 40\u00a0%');
  });

  it('page neuve → rien de coché, et le navigateur n’a pas à restaurer les champs', () => {
    const premiere = monter();
    premiere.repondre(1, [0]);
    premiere.parier(1);
    premiere.racine.remove();
    TestBed.resetTestingModule();

    const formulaires = [...monter().racine.querySelectorAll('form')];

    expect(formulaires.length).toBe(3);
    expect(formulaires.map((formulaire) => formulaire.getAttribute('autocomplete'))).toEqual([
      'off',
      'off',
      'off',
    ]);
    expect(formulaires.flatMap((f) => [...f.querySelectorAll('input:checked')])).toEqual([]);
  });

  for (const slug of FORMATIONS_A_PARIER) {
    it(`${slug} → tous les paris posés, rien n’est envoyé ni gardé`, () => {
      const requetes = [spyOn(window, 'fetch'), spyOn(XMLHttpRequest.prototype, 'open')];
      const avant = contenuDuStockage();
      const attendus = parisDe(slug);
      const paris = parisMontes(attendus);
      attendus.forEach((_, rang) => paris.poser(rang + 1, 'faux'));

      expect(attendus.length).toBeGreaterThan(4);
      expect(paris.racine.querySelectorAll('.pari__resultat').length).toBe(attendus.length);
      for (const requete of requetes) expect(requete).not.toHaveBeenCalled();
      expect(contenuDuStockage()).toBe(avant);
    });

    it(`${slug} → le résultat d’un pari ne nomme aucun autre pari`, () => {
      const attendus = parisDe(slug);

      expect(attendus.length).toBeGreaterThan(4);
      for (const { nom, lecon } of attendus) {
        for (const autre of attendus.filter((candidat) => candidat.nom !== nom)) {
          expect(lecon.toLowerCase()).not.toContain(autre.nom.toLowerCase());
        }
      }
    });
  }
});
