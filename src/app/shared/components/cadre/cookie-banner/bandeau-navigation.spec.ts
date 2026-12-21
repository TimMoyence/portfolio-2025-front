import {
  type BandeauMonte,
  monterLeBandeau,
  monterLeBandeauApres,
  oublierLeBandeau,
  VERSION_LUE,
} from '../../../../../testing/dom/bandeau-monte';

const PARCOURS_QUI_FERMENT = [
  ['/', '/formations'],
  ['/formations', '/formations/prompt-grand-public'],
  ['/', '/privacy#cookies'],
  ['/ancien', '/'],
] as const;

const PARCOURS_QUI_GARDENT = [
  ['/'],
  ['/ancien'],
  ['/ancien', '/formations'],
  ['/formations', '/formations?public=decideurs'],
  ['/formations', '/formations#atelier'],
  ['/formations#atelier', '/formations?public=decideurs'],
  ['/', '/interdit'],
] as const;

const MONTAGES: readonly (readonly [
  string,
  (parcours: readonly string[]) => Promise<readonly [BandeauMonte, readonly string[]]>,
])[] = [
  ['monté avant la navigation initiale', async (parcours) => [monterLeBandeau(), parcours]],
  [
    'monté après la navigation initiale (@defer on idle, retour de coquille)',
    async ([avant, ...suite]) => [await monterLeBandeauApres(avant), suite],
  ],
];

for (const [montage, monter] of MONTAGES) {
  describe(`BAN-3 · le bandeau s’en va à la première navigation, ${montage}`, () => {
    beforeEach(oublierLeBandeau);

    const ATTENDUS = [
      ...PARCOURS_QUI_FERMENT.map((parcours) => [parcours, true] as const),
      ...PARCOURS_QUI_GARDENT.map((parcours) => [parcours, false] as const),
    ];

    for (const [parcours, ferme] of ATTENDUS) {
      const issue = ferme ? 'absent, la version lue est notée' : 'visible, rien n’est noté';
      it(`${parcours.join(' puis ')} → ${issue}`, async () => {
        const [bandeau, suite] = await monter(parcours);
        for (const url of suite) {
          await bandeau.naviguer(url);
        }

        expect(bandeau.visible()).toBe(!ferme);
        expect(bandeau.versionNotee()).toBe(ferme ? VERSION_LUE : null);
      });
    }
  });
}
