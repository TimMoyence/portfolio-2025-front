export interface VueDuProjet {
  readonly dossier: string;
  readonly format: 'ecran' | 'telephone';
  readonly largeurs: readonly number[];
  readonly description: string;
  readonly legende: string;
}

interface InterieurDuProjet {
  readonly teinte: string;
  readonly vues: readonly VueDuProjet[];
}

const RACINE = '/assets/images/projects';

const ecran = (dossier: string, description: string, legende: string): VueDuProjet => ({
  dossier: `${RACINE}/${dossier}`,
  format: 'ecran',
  largeurs: [480, 800, 1200, 1600, 2304],
  description,
  legende,
});

const telephone = (dossier: string, description: string, legende: string): VueDuProjet => ({
  dossier: `${RACINE}/${dossier}`,
  format: 'telephone',
  largeurs: [360, 560, 800],
  description,
  legende,
});

export const INTERIEURS: Readonly<Partial<Record<string, InterieurDuProjet>>> = {
  atlanticbike: {
    teinte: '#2f7a55',
    vues: [
      ecran(
        'sites/atlanticbike-vues/flotte',
        $localize`:@@vueAtlanticbikeFlotteAlt:Capture de la page des vélos d’AtlanticBike\u00a0: six modèles en photo, avec leur prix par jour`,
        $localize`:@@vueAtlanticbikeFlotte:La flotte, triée par type de vélo`,
      ),
      telephone(
        'sites/atlanticbike-vues/reserver',
        $localize`:@@vueAtlanticbikeReserverAlt:Capture de la réservation d’AtlanticBike au téléphone\u00a0: étape 1 sur 3, choix des dates`,
        $localize`:@@vueAtlanticbikeReserver:La demande de réservation, en trois étapes`,
      ),
      telephone(
        'sites/atlanticbike-vues/atelier',
        $localize`:@@vueAtlanticbikeAtelierAlt:Capture de la page de l’atelier d’AtlanticBike au téléphone, avec la photo de l’établi`,
        $localize`:@@vueAtlanticbikeAtelier:L’atelier de réparation`,
      ),
    ],
  },
  'maria-naumenko': {
    teinte: '#7c6cf0',
    vues: [
      ecran(
        'sites/maria-naumenko-vues/coaching',
        $localize`:@@vueMariaCoachingAlt:Capture de la page de coaching de Maria Naumenko\u00a0: son portrait et sa présentation`,
        $localize`:@@vueMariaCoaching:Le coaching a sa propre page`,
      ),
      telephone(
        'sites/maria-naumenko-vues/anglais',
        $localize`:@@vueMariaAnglaisAlt:Capture de l’accueil de Maria Naumenko au téléphone, en anglais`,
        $localize`:@@vueMariaAnglais:L’accueil en anglais`,
      ),
      telephone(
        'sites/maria-naumenko-vues/russe',
        $localize`:@@vueMariaRusseAlt:Capture de l’accueil de Maria Naumenko au téléphone, en russe`,
        $localize`:@@vueMariaRusse:Le même accueil en russe`,
      ),
    ],
  },
  'gestion-de-chais': {
    teinte: '#a8641f',
    vues: [
      ecran(
        'sur-mesure/gestion-de-chais-vues/assemblage',
        $localize`:@@vueChaisAssemblageAlt:Écran redessiné de la gestion de chais\u00a0: quatre fûts et leur niveau, un assemblage de 500 litres en deux parts`,
        $localize`:@@vueChaisAssemblage:L’assemblage, fût par fût. Écran redessiné, données fictives`,
      ),
    ],
  },
  musaium: {
    teinte: '#2f5fe0',
    vues: [
      telephone(
        'apps/musaium-vues/photographier',
        $localize`:@@vueMusaiumPhotographierAlt:Capture de l’app Musaium\u00a0: photographier une œuvre ou poser une question à la voix`,
        $localize`:@@vueMusaiumPhotographier:Une photo ou une question à la voix`,
      ),
      telephone(
        'apps/musaium-vues/musees',
        $localize`:@@vueMusaiumMuseesAlt:Capture de l’app Musaium\u00a0: la liste des musées proches, à Bordeaux`,
        $localize`:@@vueMusaiumMusees:Les musées autour de soi`,
      ),
      telephone(
        'apps/musaium-vues/accueil',
        $localize`:@@vueMusaiumAccueilAlt:Capture de l’accueil de l’app Musaium\u00a0: l’œuvre du jour et le bouton pour démarrer une conversation`,
        $localize`:@@vueMusaiumAccueil:L’œuvre du jour, dès l’ouverture`,
      ),
    ],
  },
};
