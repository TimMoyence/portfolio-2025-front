import { formationMontee } from '../../../../../testing/formations/formation-montee';
import { textes } from '../../../../../testing/texte/textes-dom';
import { FORMATIONS_EN_LIGNE } from '../../../../core/config/formations/formations-en-ligne';
import { FORMATIONS_A_HYPOTHESES } from '../../../../../testing/formations/formations-a-etudes';

const PARTIES_A_CAS_REEL = [
  'À la fin, vous saurez',
  'À vous de jouer',
  'Le cas réel',
  'Pourquoi ça marche',
  'À vous de refaire',
  'La méthode à copier',
  'Ce que cette méthode ne fait pas',
  'Sources',
];

const PARTIES_A_HYPOTHESES = [
  'À la fin, vous saurez',
  'À vous de jouer',
  'À vous de refaire',
  'La méthode à copier',
  'Ce que cette méthode ne fait pas',
  'Sources',
];

describe('ETA-3 · faire, apprendre, refaire', () => {
  for (const { slug } of FORMATIONS_EN_LIGNE) {
    const attendues = FORMATIONS_A_HYPOTHESES.includes(slug)
      ? PARTIES_A_HYPOTHESES
      : PARTIES_A_CAS_REEL;

    it(`${slug} → ${attendues.join(' · ')}`, () => {
      const page = formationMontee(slug);

      expect(textes(page, '.partie__nom')).toEqual(attendues);
      expect(textes(page, 'h3.partie__nom')).toEqual(attendues.slice(-3));
      expect(textes(page, 'h2.partie__nom')).toEqual(attendues.slice(0, -3));
    });
  }
});
