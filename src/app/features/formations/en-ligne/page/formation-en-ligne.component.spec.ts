import { formationMontee } from '../../../../../testing/formations/formation-montee';
import { texteDe, textes } from '../../../../../testing/texte/textes-dom';
import { FORMATIONS_EN_LIGNE } from '../../../../core/config/formations/formations-en-ligne';
import { CONTENUS } from '../contenus/contenus';
import { FORMATIONS_A_HYPOTHESES } from '../../../../../testing/formations/formations-a-etudes';

const JOUR = /^\d{4}-\d{2}-\d{2}$/;

describe('GAB-1 · PUB-3 · les parties d’une formation', () => {
  for (const { slug } of FORMATIONS_EN_LIGNE) {
    const estUnNiveau = FORMATIONS_A_HYPOTHESES.includes(slug);

    it(`${slug} → chacune de ses parties a un nom et un corps`, () => {
      const page = formationMontee(slug);
      const attendues = textes(page, '.partie__nom');

      expect(attendues.length).toBe(estUnNiveau ? 5 : 7);
      const corps = [...page.querySelectorAll('.partie')].map((partie) =>
        texteDe(partie)
          .replace(texteDe(partie.querySelector('.partie__nom')), '')
          .trim(),
      );
      expect(corps.length).toBe(attendues.length);
      expect(corps.filter((texte) => texte.length < 40)).toEqual([]);
    });

    it(`${slug} → ${estUnNiveau ? 'aucun cas réel' : 'le cas réel porte sa date et sa pièce'}`, () => {
      const cas = CONTENUS[slug]?.cas;

      if (estUnNiveau) {
        const niveau = formationMontee(slug);
        expect(niveau.querySelector('.cas')).toBeNull();
        expect(niveau.querySelectorAll('.hypothese').length).toBeGreaterThan(4);
        return;
      }

      expect(cas?.date).toMatch(JOUR);
      const page = formationMontee(slug);
      expect(texteDe(page.querySelector('.cas__piece'))).toContain(
        (cas?.piece.texte ?? 'pièce absente').replace(/[ \t\n\r\f]+/g, ' '),
      );
      expect(page.querySelector('.cas time')?.getAttribute('datetime')).toBe(
        cas?.date ?? 'absente',
      );
    });

    it(`${slug} → chaque source a un titre, une date affichée et un lien https`, () => {
      const contenu = CONTENUS[slug];
      const sources =
        contenu.sources ??
        contenu.hypotheses
          .flatMap(({ preuves }) => preuves.map(({ etude }) => etude))
          .filter(({ lien }, rang, etudes) => etudes.findIndex((e) => e.lien === lien) === rang);

      expect(sources.length).toBeGreaterThan(0);
      for (const { titre, date, lien } of sources) {
        expect(titre.trim()).not.toBe('');
        expect(date).toMatch(JOUR);
        expect(new URL(lien).protocol).toBe('https:');
      }
      const page = formationMontee(slug);
      expect(
        [...page.querySelectorAll('.source')].map((source) => [
          source.querySelector('a')?.getAttribute('href'),
          source.querySelector('time')?.getAttribute('datetime'),
        ]),
      ).toEqual(sources.map(({ lien, date }) => [lien, date]));
    });

    it(`${slug} → aucun texte vide dans son contenu`, () => {
      const feuilles = (valeur: unknown): unknown[] =>
        valeur !== null && typeof valeur === 'object'
          ? Object.values(valeur).flatMap(feuilles)
          : [valeur];
      const contenu = feuilles(CONTENUS[slug]);

      expect(contenu.length).toBeGreaterThan(20);
      expect(contenu.filter((feuille) => String(feuille ?? '').trim() === '')).toEqual([]);
    });
  }
});
