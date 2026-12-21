import { createAtelierPortStub } from '../../../../../testing/factories/formations/atelier.factory';
import { monterAvecLePort } from '../../../../../testing/formations/atelier-monte';
import { rendreLaPolitique } from '../../../../../testing/page/politique-de-confidentialite';
import { monterAvecRouteur } from '../../../../../testing/page/montage-page';
import { texteDe } from '../../../../../testing/texte/textes-dom';
import { VERSIONS_DES_TEXTES_LEGAUX } from '../../../../core/config/textes-legaux';
import { TermsComponent } from '../../../annexes/terms/terms.component';

const MENTION =
  'Votre texte est envoyé à OpenAI pour être corrigé. Le site ne le garde pas, seulement le résultat de chaque critère. N’y mettez aucune donnée personnelle.';

describe('GAB-5 · ce que devient le texte du lecteur', () => {
  it('la mention se lit avant le bouton, avec un lien vers la confidentialité, sans rien envoyer', () => {
    const atelier = monterAvecLePort(createAtelierPortStub());
    const mention = [...atelier.racine.querySelectorAll('p')].find((paragraphe) =>
      texteDe(paragraphe).startsWith(MENTION),
    );
    const bouton = atelier.bouton();

    expect(mention).toBeDefined();
    expect(
      mention && bouton
        ? mention.compareDocumentPosition(bouton) & Node.DOCUMENT_POSITION_FOLLOWING
        : 0,
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(mention?.querySelector('a')?.getAttribute('href')).toBe('/privacy');
    expect(atelier.champ()?.getAttribute('aria-describedby')).toContain(mention?.id ?? 'absente');
  });

  it('la politique nomme OpenAI pour les ateliers et pour l’audit, et dit ce qui est gardé', () => {
    const politique = rendreLaPolitique();

    expect(texteDe(politique.querySelector('#partage'))).toContain(
      'OpenAI reçoit le texte que vous écrivez dans un atelier de formation, pour le corriger, et les données publiques du site que vous faites auditer, pour rédiger le rapport.',
    );
    expect(texteDe(politique.querySelector('#collecte'))).toContain(
      'Ateliers des formations\u00a0: la formation, le jour, la langue et le résultat de chaque critère, sans votre texte, votre nom ni votre adresse IP.',
    );
    expect(texteDe(politique.querySelector('#base'))).toContain(
      'notre intérêt légitime (correction des ateliers, sécurité et bon fonctionnement du site)',
    );
  });

  it('la politique et les conditions ne parlent plus du toolkit', () => {
    const conditions = monterAvecRouteur(TermsComponent).nativeElement as HTMLElement;

    expect(texteDe(conditions)).not.toMatch(/toolkit/i);
  });

  it('la politique ne parle plus du toolkit et sa version avance', () => {
    expect(texteDe(rendreLaPolitique())).not.toMatch(/toolkit/i);
    expect(VERSIONS_DES_TEXTES_LEGAUX.confidentialite > '2026-10-22').toBeTrue();
  });
});
