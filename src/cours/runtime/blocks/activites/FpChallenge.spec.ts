import {
  boutonModifier,
  detailsEmis,
  installerBrique,
  lignesDuRappel,
  noeudOmbre,
  noeudsOmbre,
  texteOmbre,
} from '../../../../testing/briques/banc-de-brique';
import { ROLES_DE_MONTAGE } from '../../../../testing/briques/briques-montees';
import { CHARGE_XSS } from '../../../../testing/http/charge-xss';
import { classesOrphelines } from '../../../../testing/briques/classes-briques';
import {
  buildChallengeProbleme,
  buildStrategiesServies,
} from '../../../../testing/factories/formations/cours.factory';
import { FpChallenge } from './FpChallenge';

interface DetailChallenge {
  problemeId: string;
  tentative: string;
  dureeMs: number;
}

const PROBLEME = buildChallengeProbleme();
const LIBELLE_FAUSSE = 'Diviser 100 par 7 et arrondir';
const TENTATIVE = 'A vue de nez une dizaine d annees, j ai ajoute 7 % chaque annee de tete';
const INSTANT_INITIAL = '2026-09-13T10:00:00.000Z';
const CORRIGE_DU_DEFI = { type: 'defi', strategies: buildStrategiesServies(true) };

function zoneTentative(element: FpChallenge): HTMLTextAreaElement {
  const champ = noeudOmbre<HTMLTextAreaElement>(element, 'tentative');
  if (champ === null) {
    throw new Error('zone de tentative absente');
  }
  return champ;
}

function tenter(element: FpChallenge, frappe: string): void {
  const champ = zoneTentative(element);
  champ.value = frappe;
  champ.dispatchEvent(new Event('input'));
  noeudOmbre<HTMLButtonElement>(element, 'envoyer')?.click();
}

function attendreLeDefiFerme(element: FpChallenge): void {
  expect(zoneTentative(element).disabled).toBeTrue();
  expect(noeudOmbre<HTMLButtonElement>(element, 'envoyer')?.disabled).toBeTrue();
}

function attendreLaTentativeGardee(element: FpChallenge): void {
  expect(zoneTentative(element).value).toBe(TENTATIVE);
  boutonModifier(element)?.click();
  expect(zoneTentative(element).value).toBe(TENTATIVE);
}

function strategiesDe(element: FpChallenge): Element[] {
  return noeudsOmbre(element, 'strategie');
}

function marquesDe(element: FpChallenge): string[] {
  return strategiesDe(element)
    .filter((ligne) => ligne.querySelector('[data-testid="marque"]') !== null)
    .map((ligne) => ligne.getAttribute('data-strategie') ?? '');
}

function tentativesEmises(element: FpChallenge): DetailChallenge[] {
  return detailsEmis(element, 'fp-challenge-submit');
}

describe('FpChallenge', () => {
  let hote: FpChallenge;

  installerBrique<FpChallenge>({
    balise: 'fp-challenge',
    classe: FpChallenge,
    instant: INSTANT_INITIAL,
    poser: (brique) => {
      hote = brique;
      brique.probleme = PROBLEME;
    },
  });

  it('pose le probleme sans methode ni strategie avant toute tentative', () => {
    for (const role of ROLES_DE_MONTAGE) {
      hote.setAttribute('data-cours-role', role);
      expect(hote.shadowRoot?.querySelector('legend')?.textContent?.trim())
        .withContext(`role ${role}`)
        .toBe(PROBLEME.enonce);
      expect(hote.shadowRoot?.querySelector('.fp-challenge__invite')?.textContent?.trim())
        .withContext(`role ${role}`)
        .toBe(PROBLEME.invite);
      expect(strategiesDe(hote).length).withContext(`role ${role}`).toBe(0);
      expect(hote.shadowRoot?.innerHTML).withContext(`role ${role}`).not.toContain(LIBELLE_FAUSSE);
    }
  });

  it('pose la meme carte pour les deux roles, seule la zone de reponse est reservee a l etudiant', () => {
    const carte = (): string =>
      hote.shadowRoot?.querySelector('fieldset')?.getAttribute('class') ?? '';
    const etudiant = carte();
    expect(zoneTentative(hote).getAttribute('aria-label')).toBeTruthy();
    expect(hote.shadowRoot?.querySelector('label.fp-challenge__invite')).not.toBeNull();

    hote.setAttribute('data-cours-role', 'presentateur');

    expect(carte()).toBe(etudiant);
    expect(hote.shadowRoot?.querySelector('p.fp-challenge__invite')).not.toBeNull();
    expect(hote.shadowRoot?.querySelector('textarea')).toBeNull();
    expect(noeudOmbre(hote, 'envoyer')).toBeNull();
    expect(noeudOmbre(hote, 'retour')).toBeNull();
  });

  for (const [support, attribut, valeur] of [
    ['à l étudiant', 'data-cours-role', 'etudiant'],
    ['au présentateur', 'data-cours-role', 'presentateur'],
    ['sur papier', 'data-papier', ''],
  ] as const) {
    it(`pose chaque point de l invite sur sa propre ligne, ${support}`, () => {
      hote.setAttribute(attribut, valeur);
      hote.probleme = { ...PROBLEME, invite: 'Rédigez :\n1) le constat ;\n2) la décision.' };

      expect(
        hote.shadowRoot?.querySelector<HTMLElement>('.fp-challenge__invite')?.innerText.split('\n'),
      ).toEqual(['Rédigez :', '1) le constat ;', '2) la décision.']);
    });
  }

  it('imprime sur papier l invite de l etudiant, sans zone de tentative ni envoi', () => {
    hote.setAttribute('data-papier', '');

    expect(hote.shadowRoot?.querySelector('p.fp-challenge__invite')).not.toBeNull();
    expect(hote.shadowRoot?.querySelectorAll('textarea, button').length).toBe(0);
  });

  it('imprime au corrigé papier les stratégies de référence, sans attendre la révélation', () => {
    hote.corrige = CORRIGE_DU_DEFI;
    hote.setAttribute('data-papier', '');
    expect(strategiesDe(hote).length).toBe(0);

    hote.setAttribute('data-cours-role', 'presentateur');

    expect(strategiesDe(hote).map((ligne) => ligne.getAttribute('data-strategie'))).toEqual(
      CORRIGE_DU_DEFI.strategies.map((strategie) => strategie.id),
    );

    hote.corrige = { type: 'defi', strategies: buildStrategiesServies() };

    expect(strategiesDe(hote).length).toBe(2);
    expect(noeudOmbre(hote, 'attente-revelation')).toBeNull();
  });

  it('R4 · rappelle le dossier chiffré pour chaque rôle, sans en échapper le contenu', () => {
    hote.probleme = buildChallengeProbleme({
      id: 'D-DEFI-RAPPEL',
      rappel: [
        { libelle: 'Marge brute', valeur: '289 800 € → 291 000 €' },
        { libelle: CHARGE_XSS, valeur: '34 % → 45,5 %' },
      ],
    });

    for (const role of ROLES_DE_MONTAGE) {
      hote.setAttribute('data-cours-role', role);

      expect(lignesDuRappel(hote))
        .withContext(`role ${role}`)
        .toEqual(['Marge brute', '289 800 € → 291 000 €', CHARGE_XSS, '34 % → 45,5 %']);
      expect(hote.shadowRoot?.querySelector('img')).withContext(`role ${role}`).toBeNull();
    }
  });

  it('ne prend pas une tentative vide pour un echec productif', () => {
    const emises = tentativesEmises(hote);
    tenter(hote, '   \n  ');
    expect(emises).toEqual([]);
    expect(texteOmbre(hote, 'retour')).toBe('Écrivez votre réponse avant de l’envoyer');
  });

  it('emet la tentative et sa duree au moment de la soumission, une seule fois', () => {
    const emises = tentativesEmises(hote);
    jasmine.clock().tick(90000);
    tenter(hote, TENTATIVE);
    tenter(hote, 'seconde tentative apres coup');

    expect(emises).toEqual([{ problemeId: PROBLEME.id, tentative: TENTATIVE, dureeMs: 90000 }]);
    expect(zoneTentative(hote).disabled).toBeTrue();
  });

  it('affiche les strategies servies apres l envoi, sans piste fausse avant la revelation', () => {
    tenter(hote, TENTATIVE);
    hote.strategies = buildStrategiesServies();

    expect(strategiesDe(hote).length).toBe(2);
    expect(marquesDe(hote)).toEqual([]);
    expect(noeudOmbre(hote, 'attente-revelation')?.textContent).toBe(
      'Les pistes fausses seront signalées à la révélation',
    );
  });

  it('signale la piste fausse quand le serveur la sert apres la revelation', () => {
    tenter(hote, TENTATIVE);
    hote.strategies = buildStrategiesServies(true);
    hote.revele = true;

    expect(marquesDe(hote)).toEqual(['diviser-cent']);
    expect(texteOmbre(hote, 'marque')).toBe('Piste fausse');
  });

  it('se tient pour soumise quand les strategies arrivent apres un rechargement', () => {
    hote.brouillon = { tentative: TENTATIVE };
    hote.strategies = buildStrategiesServies();

    expect(zoneTentative(hote).value).toBe(TENTATIVE);
    expect(zoneTentative(hote).disabled).toBeTrue();
  });

  it('ne reprend pas un brouillon dont la tentative n est pas un texte', () => {
    hote.brouillon = { tentative: 12 };

    expect(zoneTentative(hote).value).toBe('');
    expect(hote.shadowRoot?.textContent).not.toContain('Brouillon restauré');
  });

  it('memorise la tentative en brouillon a chaque frappe', () => {
    const brouillons = detailsEmis(hote, 'fp-brouillon');
    const champ = zoneTentative(hote);
    champ.value = 'debut';
    champ.dispatchEvent(new Event('input'));
    expect(brouillons).toEqual([{ id: PROBLEME.id, valeur: { tentative: 'debut' } }]);
  });

  for (const role of ROLES_DE_MONTAGE) {
    it(`au role ${role}, ne montre les pistes de reference, fausse comprise, qu une fois la revelation pilotee`, () => {
      hote.setAttribute('data-cours-role', role);
      hote.corrige = CORRIGE_DU_DEFI;

      expect(strategiesDe(hote).length).toBe(0);

      hote.revele = true;

      expect(marquesDe(hote)).toEqual(['diviser-cent']);
      expect(noeudOmbre(hote, 'revelation')?.hasAttribute('open')).toBeTrue();
    });
  }

  it('SEC-4 · ferme la zone de tentative une fois le defi revele, meme sans envoi', () => {
    hote.revele = true;

    attendreLeDefiFerme(hote);
  });

  it('ne montre pas au presentateur les strategies servies avant la revelation', () => {
    hote.setAttribute('data-cours-role', 'presentateur');
    hote.strategies = buildStrategiesServies();

    expect(strategiesDe(hote).length).toBe(0);

    hote.revele = true;

    expect(strategiesDe(hote).length).toBe(2);
  });

  it('a la revelation, prefere les strategies de reference aux strategies servies', () => {
    tenter(hote, TENTATIVE);
    hote.strategies = [{ id: 'x', libelle: 'piste servie' }];
    hote.corrige = CORRIGE_DU_DEFI;

    expect(strategiesDe(hote).map((ligne) => ligne.getAttribute('data-strategie'))).toEqual(['x']);

    hote.revele = true;

    expect(strategiesDe(hote).map((ligne) => ligne.getAttribute('data-strategie'))).toEqual([
      'diviser-cent',
      'ajouter-sept',
    ]);
  });

  it('ignore un corrige qui n est pas celui d un defi', () => {
    hote.corrige = { type: 'cible', cible: 'x' };
    hote.revele = true;
    expect(strategiesDe(hote).length).toBe(0);
  });

  it('ignore toute strategie posee dans l enonce public', () => {
    hote.probleme = { ...buildChallengeProbleme({ id: 'D-DEFI-08' }), strategies: [] };
    expect(JSON.stringify(hote.probleme)).not.toContain(LIBELLE_FAUSSE);
  });

  it('echappe la tentative et les libelles de strategie a l affichage', () => {
    tenter(hote, CHARGE_XSS);
    hote.strategies = [{ id: 'x', libelle: CHARGE_XSS }];
    const rendu = hote.shadowRoot?.innerHTML ?? '';
    expect(rendu).not.toContain('<img src=x');
    expect(hote.shadowRoot?.querySelector('img')).toBeNull();
    expect(zoneTentative(hote).value).toBe(CHARGE_XSS);
    expect(strategiesDe(hote)[0].textContent?.trim()).toBe(CHARGE_XSS);
  });

  it('garde les metadonnees projetees sans les afficher en badge, pour aucun role', () => {
    for (const role of ROLES_DE_MONTAGE) {
      hote.setAttribute('data-cours-role', role);
      expect(hote.probleme?.metadonnees.modalite).withContext(`role ${role}`).toBe('binome');
      expect(noeudOmbre(hote, 'modalite')).withContext(`role ${role}`).toBeNull();
      expect(noeudOmbre(hote, 'concepts')).withContext(`role ${role}`).toBeNull();
    }
  });

  it('couvre par une regle de la feuille chaque classe fp emise', () => {
    tenter(hote, TENTATIVE);
    hote.strategies = buildStrategiesServies();
    hote.setAttribute('data-cours-role', 'presentateur');
    hote.corrige = CORRIGE_DU_DEFI;
    hote.revele = true;
    expect(classesOrphelines(hote, 'challenge')).toEqual([]);
  });

  it('OUV-6 · ne propose de modifier qu’une tentative dont les stratégies sont servies', () => {
    tenter(hote, TENTATIVE);

    expect(boutonModifier(hote)).toBeNull();

    hote.strategies = buildStrategiesServies();

    expect(boutonModifier(hote)).not.toBeNull();
    expect(noeudOmbre(hote, 'envoyer')).toBeNull();
  });

  it('OUV-6 · un envoi refusé ne dit plus « Réponse enregistrée »', () => {
    tenter(hote, TENTATIVE);
    expect(texteOmbre(hote, 'retour')).toBe('Réponse enregistrée');

    hote.erreur = 'Correction révélée : envoi refusé';

    expect(texteOmbre(hote, 'retour')).toBe('');
    expect(texteOmbre(hote, 'erreur')).toBe('Correction révélée : envoi refusé');
  });

  it('OUV-6 · au remontage, montre la tentative que garde le serveur plutôt qu un brouillon refusé', () => {
    hote.brouillon = { tentative: 'Environ 10 ans' };
    hote.strategies = buildStrategiesServies();
    hote.tentativeGardee = TENTATIVE;

    attendreLaTentativeGardee(hote);
  });

  it('OUV-6 · un renvoi refusé remontre la tentative que lit le formateur, et Modifier repart d elle', () => {
    tenter(hote, TENTATIVE);
    hote.strategies = buildStrategiesServies();
    hote.tentativeGardee = TENTATIVE;
    boutonModifier(hote)?.click();
    tenter(hote, 'Environ 10 ans');

    hote.erreur = 'Correction révélée : envoi refusé';

    attendreLaTentativeGardee(hote);
  });

  describe('OUV-6 · la tentative envoyée se modifie jusqu’à la révélation', () => {
    const modifier = (): HTMLButtonElement | null => boutonModifier(hote);

    beforeEach(() => {
      tenter(hote, TENTATIVE);
      hote.strategies = buildStrategiesServies();
    });

    it('verrouille la tentative servie et propose « Modifier ma tentative »', () => {
      expect(zoneTentative(hote).disabled).toBeTrue();
      expect(modifier()?.textContent?.trim()).toBe('Modifier ma tentative');
      expect(classesOrphelines(hote, 'challenge')).toEqual([]);
    });

    it('rouvre la zone sur la tentative envoyée, puis émet le nouveau texte', () => {
      const emises = tentativesEmises(hote);
      modifier()?.click();

      expect(zoneTentative(hote).disabled).toBeFalse();
      expect(zoneTentative(hote).value).toBe(TENTATIVE);
      expect(modifier()).toBeNull();

      tenter(hote, 'Environ 10 ans');

      expect(emises.map(({ tentative }) => tentative)).toEqual(['Environ 10 ans']);
      expect(zoneTentative(hote).disabled).toBeTrue();
    });

    const FERMETURES: readonly (readonly [string, (defi: FpChallenge) => void])[] = [
      ['le défi révélé', (defi) => (defi.revele = true)],
      ['l écran clôturé', (defi) => (defi.cloture = true)],
    ];

    for (const [nom, fermer] of FERMETURES) {
      it(`ne propose plus de modifier ${nom}, même en cours de modification`, () => {
        modifier()?.click();
        fermer(hote);

        expect(modifier()).toBeNull();
        attendreLeDefiFerme(hote);
      });
    }

    it('ne confie au brouillon que la tentative envoyée, jamais la frappe d une modification', () => {
      const brouillons = detailsEmis(hote, 'fp-brouillon');
      modifier()?.click();
      const champ = zoneTentative(hote);
      champ.value = 'Environ 10 ans';
      champ.dispatchEvent(new Event('input'));

      expect(brouillons).toEqual([]);

      noeudOmbre<HTMLButtonElement>(hote, 'envoyer')?.click();

      expect(brouillons).toEqual([{ id: PROBLEME.id, valeur: { tentative: 'Environ 10 ans' } }]);
    });
  });
});
