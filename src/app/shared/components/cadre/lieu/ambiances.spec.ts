import { REALISATIONS } from '../../../../features/projets/realisations.data';
import { TEINTES, teintesDuLieu } from './ambiances';

describe('teintesDuLieu', () => {
  it('RES-1 · chaque fiche de projet porte une des cinq premières teintes', () => {
    const teintes = REALISATIONS.map(({ slug }) => TEINTES.indexOf(teintesDuLieu(slug)));

    expect(teintes).toEqual([1, 2, 4, 3, 4, 0, 1, 2, 3, 4, 0, 1]);
  });

  it('RES-1 · un lieu inconnu prend la lumière de l accueil', () => {
    expect(teintesDuLieu('nulle-part')).toBe(teintesDuLieu('accueil'));
  });
});
