import {
  detailsEmis,
  installerBrique,
  noeudOmbre,
  noeudsOmbre,
  texteOmbre,
} from '../../../../testing/briques/banc-de-brique';
import { fondEffectif, rapportDeContraste } from '../../../../testing/rendu/contraste';
import { classesEmises, classesOrphelines } from '../../../../testing/briques/classes-briques';
import {
  buildCardsortPlan,
  buildVerdictDeProduction,
} from '../../../../testing/factories/formations/cours.factory';
import { FpCardsort } from './FpCardsort';

const PLAN = buildCardsortPlan();
const CHARGE_XSS = '<img src=x onerror="alert(1)">';
const CLASSES_ATTENDUES = 23;
const ROLES = ['etudiant', 'presentateur'] as const;
const PIOCHE = '';
const FIXE = 'fixe';
const VARIABLE = 'variable';
const LOYER = 'loyer';
const MATIERES = 'matieres';
const TOUS_LES_IDS = PLAN.cartes.map((carte) => carte.id);
const ATTENDUS_FORMATEUR = {
  type: 'classement',
  attendus: [
    { carteId: LOYER, categorieId: FIXE, justification: 'Le loyer ne suit pas le volume' },
  ],
};
const ATTENDUS_DES_DEUX_CARTES = {
  type: 'classement',
  attendus: [
    ...ATTENDUS_FORMATEUR.attendus,
    { carteId: MATIERES, categorieId: VARIABLE, justification: 'Suit le volume produit' },
  ],
};
const DEBUT = new Date('2026-09-14T09:00:00.000Z');

function carte(hote: FpCardsort, id: string): HTMLElement {
  const trouvee = hote.shadowRoot?.querySelector<HTMLElement>(
    `[data-testid="carte"][data-carte="${id}"]`,
  );
  if (trouvee === null || trouvee === undefined) {
    throw new Error(`aucune carte ${id} sur le plateau`);
  }
  return trouvee;
}

function zoneDe(hote: FpCardsort, id: string): string {
  const pile = carte(hote, id).closest('ul');
  if (pile === null) {
    throw new Error(`la carte ${id} n est posee dans aucune pile`);
  }
  return pile.getAttribute('data-zone') ?? 'pile sans zone';
}

function titreDeZone(hote: FpCardsort, zone: Element): string {
  return (
    hote.shadowRoot
      ?.querySelector(`#${zone.getAttribute('aria-labelledby')}`)
      ?.firstChild?.textContent?.trim() ?? ''
  );
}

function cible(hote: FpCardsort): HTMLSelectElement {
  const trouvee = noeudOmbre(hote, 'cible');
  if (!(trouvee instanceof HTMLSelectElement)) {
    throw new Error('aucun selecteur de destination');
  }
  return trouvee;
}

function activerAuClavier(element: Element | null): void {
  element?.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
  );
}

function viserAuClavier(hote: FpCardsort, zone: string): void {
  const selecteur = cible(hote);
  selecteur.value = zone;
  selecteur.dispatchEvent(new Event('change', { bubbles: true }));
}

function deplacerAuClavier(hote: FpCardsort, id: string, zone: string): void {
  activerAuClavier(carte(hote, id));
  viserAuClavier(hote, zone);
  activerAuClavier(noeudOmbre(hote, 'deplacer'));
}

function glisser(hote: FpCardsort, id: string, zone: string): void {
  carte(hote, id).dispatchEvent(new DragEvent('dragstart', { bubbles: true }));
  const pile = hote.shadowRoot?.querySelector(`[data-testid="pile"][data-zone="${zone}"]`);
  pile?.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true }));
  carte(hote, id).dispatchEvent(new DragEvent('dragend', { bubbles: true }));
}

function ordreAffiche(hote: FpCardsort): string[] {
  return noeudsOmbre(hote, 'carte').map((element) => element.getAttribute('data-carte') ?? '');
}

function toutClasser(hote: FpCardsort): void {
  for (const id of TOUS_LES_IDS) {
    deplacerAuClavier(hote, id, FIXE);
  }
}

function envois(hote: FpCardsort): Record<string, unknown>[] {
  return detailsEmis(hote, 'fp-cardsort-submit');
}

function brouillonsDe(hote: FpCardsort): unknown[] {
  return detailsEmis(hote, 'fp-brouillon');
}

describe('FpCardsort', () => {
  let hote: FpCardsort;
  const traces = installerBrique<FpCardsort>({
    balise: 'fp-cardsort',
    classe: FpCardsort,
    instant: DEBUT,
    poser: (brique) => {
      hote = brique;
      brique.plan = buildCardsortPlan();
    },
  });

  it('pose une zone nommee par carte a trier et par categorie', () => {
    const zones = noeudsOmbre(hote, 'zone');
    expect(zones.length).toBe(PLAN.categories.length + 1);
    expect(zones.map((zone) => titreDeZone(hote, zone))).toEqual([
      'Cartes à trier',
      'Charges fixes',
      'Charges variables',
    ]);
    expect(noeudsOmbre(hote, 'carte').length).toBe(PLAN.cartes.length);
    expect(TOUS_LES_IDS.every((id) => zoneDe(hote, id) === PIOCHE)).toBe(true);
  });

  it('imprime sur papier une grille carte par categorie a cocher, sans liste, bouton ni compteur', () => {
    hote.setAttribute('data-papier', '');

    const grille = hote.shadowRoot?.querySelector('table.fp-cardsort__grille');
    expect(
      [...(grille?.querySelectorAll('thead th[scope="col"]') ?? [])]
        .slice(1)
        .map((th) => th.textContent?.trim()),
    ).toEqual(PLAN.categories.map((categorie) => categorie.libelle));
    expect(
      [...(grille?.querySelectorAll('tbody th[scope="row"]') ?? [])].map((th) =>
        th.textContent?.trim(),
      ),
    ).toEqual(PLAN.cartes.map((carteDuPlan) => carteDuPlan.libelle));
    expect(hote.shadowRoot?.querySelectorAll('button, select').length).toBe(0);
    expect(noeudOmbre(hote, 'progression')).toBeNull();
    expect(texteOmbre(hote, 'consigne-papier')).toContain('Cochez la catégorie');
  });

  it('garde l ordre des cartes servi par le serveur, sans melange local', () => {
    expect(ordreAffiche(hote)).toEqual(TOUS_LES_IDS);
  });

  it('offre chaque carte au clavier comme un bouton pressable etiquete par sa zone', () => {
    const premiere = carte(hote, LOYER);
    expect(premiere.tagName).toBe('BUTTON');
    expect(premiere.getAttribute('aria-pressed')).toBe('false');
    expect(premiere.getAttribute('aria-label')).toBe('Loyer de l atelier — Cartes à trier');
    expect(noeudsOmbre(hote, 'carte').some((element) => element.hasAttribute('tabindex'))).toBe(
      false,
    );
  });

  it('deplace une carte sans le moindre pointeur : choix, destination, validation du geste', () => {
    activerAuClavier(carte(hote, LOYER));
    expect(carte(hote, LOYER).getAttribute('aria-pressed')).toBe('true');
    expect(hote.shadowRoot?.activeElement).toBe(cible(hote));
    viserAuClavier(hote, FIXE);
    activerAuClavier(noeudOmbre(hote, 'deplacer'));
    expect(zoneDe(hote, LOYER)).toBe(FIXE);
    expect(carte(hote, LOYER).getAttribute('aria-pressed')).toBe('false');
    expect(hote.shadowRoot?.activeElement).toBe(carte(hote, LOYER));
  });

  it('annonce chaque deplacement dans une region aria-live', () => {
    expect(noeudOmbre(hote, 'annonce')?.getAttribute('aria-live')).toBe('polite');
    activerAuClavier(carte(hote, MATIERES));
    expect(texteOmbre(hote, 'annonce')).toBe('Carte choisie\u00a0: Achat de matieres premieres');
    viserAuClavier(hote, VARIABLE);
    activerAuClavier(noeudOmbre(hote, 'deplacer'));
    expect(texteOmbre(hote, 'annonce')).toBe(
      'Achat de matieres premieres déplacée vers Charges variables',
    );
  });

  it('ramene une carte a la pioche par le meme chemin au clavier', () => {
    deplacerAuClavier(hote, LOYER, FIXE);
    deplacerAuClavier(hote, LOYER, PIOCHE);
    expect(zoneDe(hote, LOYER)).toBe(PIOCHE);
    expect(texteOmbre(hote, 'annonce')).toBe('Loyer de l atelier déplacée vers Cartes à trier');
  });

  it('relache la carte deja choisie et refuse de deplacer sans carte', () => {
    activerAuClavier(carte(hote, LOYER));
    activerAuClavier(carte(hote, LOYER));
    expect(carte(hote, LOYER).getAttribute('aria-pressed')).toBe('false');
    activerAuClavier(noeudOmbre(hote, 'deplacer'));
    expect(texteOmbre(hote, 'annonce')).toBe('Choisissez d’abord une carte à déplacer');
    expect(zoneDe(hote, LOYER)).toBe(PIOCHE);
  });

  it('garde la destination choisie visible dans le selecteur apres un deplacement', () => {
    deplacerAuClavier(hote, LOYER, VARIABLE);
    expect(cible(hote).querySelector('option[selected]')?.getAttribute('value')).toBe(VARIABLE);
    expect([...cible(hote).options].map((option) => option.value)).toEqual([
      PIOCHE,
      FIXE,
      VARIABLE,
    ]);
  });

  it('deplace aussi une carte a la souris par glisser deposer', () => {
    glisser(hote, MATIERES, VARIABLE);
    expect(zoneDe(hote, MATIERES)).toBe(VARIABLE);
    expect(texteOmbre(hote, 'annonce')).toBe(
      'Achat de matieres premieres déplacée vers Charges variables',
    );
  });

  it('ramene a sa place une carte lachee hors d une zone', () => {
    deplacerAuClavier(hote, LOYER, FIXE);
    carte(hote, LOYER).dispatchEvent(new DragEvent('dragstart', { bubbles: true }));
    carte(hote, LOYER).dispatchEvent(new DragEvent('dragend', { bubbles: true }));
    expect(zoneDe(hote, LOYER)).toBe(FIXE);
    expect(texteOmbre(hote, 'annonce')).toBe(
      'Dépôt hors d’une catégorie\u00a0: la carte est revenue à sa place',
    );
  });

  it('refuse de valider tant qu une carte reste a trier, puis envoie le classement complet', () => {
    const recus = envois(hote);
    deplacerAuClavier(hote, LOYER, FIXE);
    activerAuClavier(noeudOmbre(hote, 'valider'));
    expect(texteOmbre(hote, 'annonce')).toBe(
      'Placez chaque carte dans une catégorie avant de valider',
    );
    expect(recus).toEqual([]);

    jasmine.clock().tick(6000);
    toutClasser(hote);
    activerAuClavier(noeudOmbre(hote, 'valider'));

    expect(texteOmbre(hote, 'annonce')).toBe('Réponse enregistrée');
    expect(recus).toEqual([
      {
        planId: PLAN.id,
        classement: Object.fromEntries(TOUS_LES_IDS.map((id) => [id, FIXE])),
        dureeMs: 6000,
      },
    ]);
  });

  it('envoie je ne sais pas sans classement', () => {
    const recus = envois(hote);
    activerAuClavier(noeudOmbre(hote, 'je-ne-sais-pas'));
    expect(recus).toEqual([{ planId: PLAN.id, neSaitPas: true, dureeMs: 0 }]);
  });

  it('n ecrit dans aucun stockage et n envoie qu une seule fois le classement', () => {
    const recus = envois(hote);
    toutClasser(hote);
    activerAuClavier(noeudOmbre(hote, 'valider'));
    activerAuClavier(noeudOmbre(hote, 'valider'));
    expect(recus.length).toBe(1);
    expect(traces.ecritures).toEqual([]);
    expect(carte(hote, LOYER).hasAttribute('disabled')).toBe(true);
  });

  it('confie chaque placement au brouillon de l hote, puis le restaure', () => {
    const brouillons = brouillonsDe(hote);
    deplacerAuClavier(hote, LOYER, FIXE);
    expect(brouillons).toEqual([{ id: PLAN.id, valeur: { [LOYER]: FIXE } }]);

    hote.plan = buildCardsortPlan({ id: 'K-CHARGES-RECHARGE' });
    hote.brouillon = { [MATIERES]: VARIABLE, inconnue: FIXE, [LOYER]: 'categorie-inconnue' };

    expect(zoneDe(hote, MATIERES)).toBe(VARIABLE);
    expect(zoneDe(hote, LOYER)).toBe(PIOCHE);
    expect(texteOmbre(hote, 'brouillon-restaure')).toBe('Brouillon restauré');
  });

  it('n emet aucun brouillon en apercu hors seance', () => {
    hote.setAttribute('data-apercu', '');
    const brouillons = brouillonsDe(hote);
    deplacerAuClavier(hote, LOYER, FIXE);
    expect(brouillons).toEqual([]);
  });

  function validerPuisRecevoirLeVerdict(confusionSurMatieres: string | null): void {
    toutClasser(hote);
    activerAuClavier(noeudOmbre(hote, 'valider'));
    hote.verdict = buildVerdictDeProduction({
      questionId: PLAN.id,
      details: [
        { cle: LOYER, juste: true, libelleConfusion: null },
        { cle: MATIERES, juste: false, libelleConfusion: confusionSurMatieres },
      ],
    });
  }

  it('marque chaque carte selon le verdict recu et garde le classement affiche', () => {
    validerPuisRecevoirLeVerdict('Charge liée au volume');

    expect(carte(hote, LOYER).getAttribute('data-etat')).toBe('confirme');
    expect(carte(hote, MATIERES).getAttribute('data-etat')).toBe('a-revoir');
    expect(carte(hote, LOYER).getAttribute('data-correction')).toBe('juste');
    expect(carte(hote, MATIERES).getAttribute('data-correction')).toBe('fausse');
    expect(carte(hote, 'assurance').hasAttribute('data-correction')).toBeFalse();
    expect(texteOmbre(hote, 'confusion')).toBe('Charge liée au volume');
    expect(texteOmbre(hote, 'decompte')).toBe('Cartes bien placées\u00a0: 1/6');
    expect(zoneDe(hote, MATIERES)).toBe(FIXE);
  });

  it('nomme la confusion d une carte mal placee a 4,5:1 sur sa zone', () => {
    validerPuisRecevoirLeVerdict('Charge liée au volume');
    const confusion = noeudOmbre<HTMLElement>(hote, 'confusion');
    if (confusion === null) throw new Error('confusion absente');

    expect(
      rapportDeContraste(getComputedStyle(confusion).color, fondEffectif(confusion)),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it('R7 · entoure de vert la carte bien placee et de rouge la carte mal placee', () => {
    validerPuisRecevoirLeVerdict(null);
    const contour = (
      id: string,
    ): { rouge: number; vert: number; bleu: number; epaisseur: number } => {
      const style = getComputedStyle(carte(hote, id));
      const [rouge = 0, vert = 0, bleu = 0] = (style.borderTopColor.match(/\d+/g) ?? []).map(
        Number,
      );
      return { rouge, vert, bleu, epaisseur: parseFloat(style.borderTopWidth) };
    };
    const juste = contour(LOYER);
    const fausse = contour(MATIERES);

    expect(juste.vert).toBeGreaterThan(juste.rouge + 60);
    expect(juste.vert).toBeGreaterThan(juste.bleu + 30);
    expect(fausse.rouge).toBeGreaterThan(fausse.vert + 60);
    expect(fausse.rouge).toBeGreaterThan(fausse.bleu + 60);
    expect(Math.min(juste.epaisseur, fausse.epaisseur)).toBeGreaterThanOrEqual(2);
  });

  it('ignore un verdict adresse a un autre plan', () => {
    hote.verdict = buildVerdictDeProduction({ questionId: 'K-AUTRE' });
    expect(noeudOmbre(hote, 'verdict')).toBeNull();
  });

  it('decompte le temps de jeu quand le plan en fixe un, sans bloquer l envoi a echeance', () => {
    hote.plan = buildCardsortPlan({ id: 'K-CHARGES-CHRONO', dureeJeuMs: 90_000 });
    expect(texteOmbre(hote, 'chrono')).toBe('Temps restant\u00a0: 1:30');
    jasmine.clock().tick(31_000);
    expect(texteOmbre(hote, 'chrono')).toBe('Temps restant\u00a0: 0:59');
    jasmine.clock().tick(60_000);
    expect(texteOmbre(hote, 'chrono')).toBe(
      'Le temps est écoulé\u00a0: vous pouvez encore envoyer',
    );
    expect(noeudOmbre(hote, 'valider')?.hasAttribute('disabled')).toBeFalse();
  });

  it('trie un plan sans carte sans casser le plateau', () => {
    const recus = envois(hote);
    hote.plan = buildCardsortPlan({ id: 'K-CHARGES-VIDE', cartes: [] });
    expect(noeudsOmbre(hote, 'carte')).toEqual([]);
    expect(texteOmbre(hote, 'vide')).toContain('Aucune carte à trier');
    activerAuClavier(noeudOmbre(hote, 'valider'));
    expect(recus).toEqual([]);
  });

  it('efface un regroupement attendu niche dans les metadonnees', () => {
    const piege = buildCardsortPlan({ id: 'K-CHARGES-PIEGE' });
    const metadonnees = { ...piege.metadonnees, categorieAttendue: 'fixe-pour-le-loyer' };
    hote.plan = { ...piege, metadonnees };
    expect(JSON.stringify(hote.plan)).not.toContain('fixe-pour-le-loyer');
  });

  it('projette au presentateur le classement de reference, seules les cartes attendues marquees', () => {
    hote.setAttribute('data-cours-role', 'presentateur');
    expect(TOUS_LES_IDS.every((id) => zoneDe(hote, id) === PIOCHE)).toBe(true);

    hote.corrige = ATTENDUS_FORMATEUR;

    expect(zoneDe(hote, LOYER)).toBe(FIXE);
    expect(zoneDe(hote, MATIERES)).toBe(PIOCHE);
    expect(carte(hote, LOYER).getAttribute('data-correction')).toBe('juste');
    expect(carte(hote, MATIERES).hasAttribute('data-correction')).toBe(false);
  });

  it('T6 · laisse l etudiant a son classement, colore en vert et rouge d apres le corrige', () => {
    deplacerAuClavier(hote, LOYER, FIXE);
    deplacerAuClavier(hote, MATIERES, FIXE);
    hote.corrige = ATTENDUS_DES_DEUX_CARTES;

    expect(zoneDe(hote, LOYER)).toBe(FIXE);
    expect(zoneDe(hote, MATIERES)).toBe(FIXE);
    expect(carte(hote, LOYER).getAttribute('data-correction')).toBe('juste');
    expect(carte(hote, MATIERES).getAttribute('data-correction')).toBe('fausse');
  });

  it('T6 · affiche aux deux roles le meme corrige justifie, jamais avant sa pose', () => {
    for (const role of ROLES) {
      hote.setAttribute('data-cours-role', role);
      hote.corrige = null;
      expect(noeudOmbre(hote, 'cardsort-correction')).withContext(role).toBeNull();

      hote.corrige = ATTENDUS_FORMATEUR;

      expect(noeudsOmbre(hote, 'cardsort-justification').map((ligne) => ligne.textContent?.trim()))
        .withContext(role)
        .toEqual(['Loyer de l atelier — Charges fixes Le loyer ne suit pas le volume']);
    }
  });

  it('imprime sur papier la correction du classement sur deux colonnes, chaque justification d un seul tenant', () => {
    hote.setAttribute('data-cours-role', 'presentateur');
    hote.setAttribute('data-papier', '');
    hote.corrige = ATTENDUS_FORMATEUR;

    const liste = noeudOmbre(hote, 'cardsort-correction')?.querySelector('ul') as Element;
    expect(getComputedStyle(liste).columnCount).toBe('2');
    expect(
      getComputedStyle(noeudOmbre(hote, 'cardsort-justification') as Element).breakInside,
    ).toBe('avoid');
  });

  it('R-03 · met a l ecran la correction du classement sur deux colonnes d une toile large, sur une seule d un poste etroit', () => {
    hote.setAttribute('data-cours-role', 'presentateur');
    hote.corrige = ATTENDUS_DES_DEUX_CARTES;
    const positions = (): DOMRect[] =>
      noeudsOmbre(hote, 'cardsort-justification').map((ligne) => ligne.getBoundingClientRect());

    hote.style.cssText = 'display:block;width:1216px;';
    const [premiereLarge, secondeLarge] = positions();
    expect(secondeLarge.left).toBeGreaterThanOrEqual(premiereLarge.right);
    expect(secondeLarge.top).toBeCloseTo(premiereLarge.top, 0);

    hote.style.cssText = 'display:block;width:360px;';
    const [premiereEtroite, secondeEtroite] = positions();
    expect(secondeEtroite.top).toBeGreaterThanOrEqual(premiereEtroite.bottom);
    expect(secondeEtroite.left).toBeCloseTo(premiereEtroite.left, 0);
  });

  it('R-03 · partage toute la largeur d une toile large entre les zones de classement, sous la pioche', () => {
    hote.setAttribute('data-cours-role', 'presentateur');
    hote.corrige = ATTENDUS_FORMATEUR;
    const cadre = (): DOMRect =>
      hote.shadowRoot?.querySelector('.fp-cardsort__zones')?.getBoundingClientRect() ??
      new DOMRect();
    const categories = (): DOMRect[] =>
      noeudsOmbre(hote, 'zone')
        .filter((zone) => zone.getAttribute('data-pioche') === 'false')
        .map((zone) => zone.getBoundingClientRect());

    hote.style.cssText = 'display:block;width:1216px;';
    const [fixes, variables] = categories();
    expect(fixes.left).toBeCloseTo(cadre().left, 0);
    expect(variables.right).toBeCloseTo(cadre().right, 0);
    expect(variables.top).toBeCloseTo(fixes.top, 0);

    hote.style.cssText = 'display:block;width:360px;';
    const [fixesEtroites, variablesEtroites] = categories();
    expect(variablesEtroites.top).toBeGreaterThanOrEqual(fixesEtroites.bottom);
    expect(variablesEtroites.right).toBeCloseTo(cadre().right, 0);
  });

  it('n imprime pas sur papier la pioche videe par le corrige, que l ecran garde', () => {
    const toutRange = {
      type: 'classement',
      attendus: TOUS_LES_IDS.map((carteId) => ({
        carteId,
        categorieId: FIXE,
        justification: 'Ne suit pas le volume',
      })),
    };
    const titres = (): string[] => noeudsOmbre(hote, 'zone').map((zone) => titreDeZone(hote, zone));
    hote.setAttribute('data-cours-role', 'presentateur');
    hote.corrige = toutRange;
    expect(titres()).toEqual(['Cartes à trier', 'Charges fixes', 'Charges variables']);

    hote.setAttribute('data-papier', '');
    hote.corrige = toutRange;
    expect(titres()).toEqual(['Charges fixes', 'Charges variables']);

    hote.corrige = ATTENDUS_FORMATEUR;
    expect(titres()).toEqual(['Cartes à trier', 'Charges fixes', 'Charges variables']);
  });

  it('R1 · laisse les justifications a l ecran de correction qui suit, sans perdre la coloration', () => {
    deplacerAuClavier(hote, LOYER, FIXE);
    hote.resoluAilleurs = true;
    for (const role of ROLES) {
      hote.setAttribute('data-cours-role', role);
      hote.corrige = ATTENDUS_FORMATEUR;

      expect(noeudOmbre(hote, 'cardsort-correction')).withContext(role).toBeNull();
      expect(carte(hote, LOYER).getAttribute('data-correction')).withContext(role).toBe('juste');
    }
  });

  it('ignore un corrige d un autre type', () => {
    hote.setAttribute('data-cours-role', 'presentateur');
    hote.corrige = { ...ATTENDUS_FORMATEUR, type: 'tableau' };
    expect(zoneDe(hote, LOYER)).toBe(PIOCHE);
    expect(
      noeudsOmbre(hote, 'carte').some((element) => element.hasAttribute('data-correction')),
    ).toBe(false);
  });

  it('echappe le html injecte dans les libelles des cartes et des categories', () => {
    hote.plan = buildCardsortPlan({
      id: 'K-CHARGES-XSS',
      intitule: CHARGE_XSS,
      cartes: [{ id: LOYER, libelle: CHARGE_XSS }],
      categories: [{ id: FIXE, libelle: CHARGE_XSS }],
    });
    expect(hote.shadowRoot?.querySelector('img')).toBeNull();
    expect(carte(hote, LOYER).textContent?.trim()).toBe(CHARGE_XSS);
    expect(carte(hote, LOYER).getAttribute('aria-label')).toContain(CHARGE_XSS);
  });

  it('partage le meme plateau entre les roles et retire toute commande au presentateur', () => {
    for (const role of ROLES) {
      hote.setAttribute('data-cours-role', role);
      expect(noeudsOmbre(hote, 'zone').map((zone) => titreDeZone(hote, zone)))
        .withContext(role)
        .toEqual(['Cartes à trier', 'Charges fixes', 'Charges variables']);
      expect(ordreAffiche(hote)).withContext(role).toEqual(TOUS_LES_IDS);
      expect(hote.shadowRoot?.querySelector('.fp-cardsort__intitule')?.textContent?.trim())
        .withContext(role)
        .toBe(PLAN.intitule);
    }
    expect(hote.shadowRoot?.querySelectorAll('button').length).toBe(0);
    expect(hote.shadowRoot?.querySelectorAll('select').length).toBe(0);
    expect(hote.shadowRoot?.querySelector('.fp-cardsort__consigne')).toBeNull();
    expect(noeudOmbre(hote, 'annonce')).toBeNull();
    expect(noeudOmbre(hote, 'modalite')).toBeNull();
    expect(carte(hote, LOYER).tagName).toBe('SPAN');
  });

  it('ne projette pas au presentateur le classement en cours d un poste', () => {
    deplacerAuClavier(hote, LOYER, FIXE);
    hote.setAttribute('data-cours-role', 'presentateur');
    expect(zoneDe(hote, LOYER)).toBe(PIOCHE);
  });

  it('decompte aussi le temps de jeu en projection', () => {
    hote.setAttribute('data-cours-role', 'presentateur');
    hote.plan = buildCardsortPlan({ id: 'K-CHARGES-CHRONO-SCENE', dureeJeuMs: 90_000 });
    expect(texteOmbre(hote, 'chrono')).toBe('Temps restant\u00a0: 1:30');
    jasmine.clock().tick(31_000);
    expect(texteOmbre(hote, 'chrono')).toBe('Temps restant\u00a0: 0:59');
  });

  it('couvre par une regle de la feuille chaque classe fp emise', () => {
    hote.plan = buildCardsortPlan({ id: 'K-CHARGES-CLASSES', dureeJeuMs: 60_000 });
    toutClasser(hote);
    activerAuClavier(noeudOmbre(hote, 'valider'));
    hote.verdict = buildVerdictDeProduction({
      questionId: 'K-CHARGES-CLASSES',
      details: [{ cle: MATIERES, juste: false, libelleConfusion: 'Charge liée au volume' }],
    });
    hote.corrige = ATTENDUS_FORMATEUR;
    expect(classesEmises(hote).size).toBeGreaterThanOrEqual(CLASSES_ATTENDUES);
    expect(classesOrphelines(hote, 'cardsort')).toEqual([]);
  });
});
