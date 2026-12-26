import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { instantanesParCours } from '../../lib/contrat/instantanes.mjs';
import { cheminDuDepot, empreinteDe, lireTexte } from '../../lib/depot.mjs';

const DOSSIER_DES_ASSETS = cheminDuDepot('src/assets');
const DOSSIER_DES_FIXTURES = cheminDuDepot('src/testing/fixtures/instantanes/json');
const DOSSIER_DES_COURS = cheminDuDepot('src/assets/cours');
const PIECE_JOINTE = /\.(xls[a-z]?|ods|csv|tsv|docx?|pdf|txt)$/i;

const POURQUOI =
  'les classeurs sont écrits et vérifiés par le back (src/modules/formations/infrastructure/classeurs) ; la copie du front doit rester identique octet pour octet, sinon les valeurs corrigées en séance ne correspondent plus au fichier ouvert.';

const RESERVEE_A_LA_SEANCE =
  'un classeur réservé à la séance ne doit pas être un asset public : le back ne le sert qu à un poste dont l écran est déjà projeté.';

const ecransAPieceJointe = () =>
  [...instantanesParCours(DOSSIER_DES_FIXTURES).values()].flatMap((instantane) =>
    JSON.parse(lireTexte(instantane)).deroule.ecrans.filter(
      (ecran) => ecran.pieceJointe !== undefined,
    ),
  );

const piecesPubliques = () => [
  ...new Set(
    ecransAPieceJointe()
      .filter(({ pieceJointe }) => pieceJointe.reservee !== true)
      .map(({ pieceJointe }) => pieceJointe.fichier),
  ),
];

const cheminDeLaPiece = (fichier) => join(DOSSIER_DES_ASSETS, fichier.slice('/assets/'.length));

const racinesDesAssetsPublies = () => {
  const { projects } = JSON.parse(lireTexte(cheminDuDepot('angular.json')));
  const entrees = Object.values(projects).flatMap((projet) =>
    Object.values(projet.architect ?? {}).flatMap((cible) => cible.options?.assets ?? []),
  );
  return [
    ...new Set(
      entrees.map((asset) => cheminDuDepot(typeof asset === 'string' ? asset : asset.input)),
    ),
  ];
};

const fichiersPublies = () =>
  racinesDesAssetsPublies()
    .filter((racine) => existsSync(racine))
    .flatMap((racine) => readdirSync(racine, { recursive: true, withFileTypes: true }))
    .filter((entree) => entree.isFile())
    .map((entree) => join(entree.parentPath, entree.name));

test('lit au moins une pièce jointe dans les instantanés des cours servis', () => {
  assert.ok(ecransAPieceJointe().length > 0, 'aucune pièce jointe : la garde ne garde rien.');
});

test('PJ-01 · chaque pièce jointe publique d un cours servi est copiée sous src/assets, octet pour octet', () => {
  for (const fichier of piecesPubliques()) {
    const chemin = cheminDeLaPiece(fichier);
    const [, debut] = /\.([0-9a-f]{8})\.[a-z]+$/.exec(fichier) ?? [];

    assert.ok(
      existsSync(chemin),
      `${fichier} servi par l instantané mais absent de src/assets. ${POURQUOI}`,
    );
    assert.ok(debut !== undefined, `${fichier} ne porte pas le début de son empreinte`);
    assert.equal(empreinteDe(chemin).slice(0, 8), debut, `${fichier} diffère. ${POURQUOI}`);
  }
});

test('PJ-01 · src/assets/cours ne copie aucune pièce jointe qu aucun cours ne sert en public', () => {
  const publics = new Set(piecesPubliques().map(cheminDeLaPiece));

  assert.deepEqual(
    readdirSync(DOSSIER_DES_COURS, { recursive: true, withFileTypes: true })
      .filter((entree) => entree.isFile() && dirname(entree.parentPath) === DOSSIER_DES_COURS)
      .map((entree) => join(entree.parentPath, entree.name))
      .filter((chemin) => !publics.has(chemin)),
    [],
    RESERVEE_A_LA_SEANCE,
  );
});

test('PJ-01 · aucun dossier publié ne contient un classeur qu aucun cours ne sert en public', () => {
  const publics = new Set(piecesPubliques().map(cheminDeLaPiece));

  assert.deepEqual(
    fichiersPublies().filter((chemin) => PIECE_JOINTE.test(chemin) && !publics.has(chemin)),
    [],
    RESERVEE_A_LA_SEANCE,
  );
});

test('PJ-01 · seul un écran du catalogue porte une pièce jointe publique', () => {
  assert.deepEqual(
    ecransAPieceJointe()
      .filter(
        ({ diffusion, pieceJointe }) => diffusion !== 'catalogue' && pieceJointe.reservee !== true,
      )
      .map(({ id }) => id),
    [],
    RESERVEE_A_LA_SEANCE,
  );
});

test('PJ-01 · l instantané sert chaque pièce réservée sans nommer son classeur', () => {
  assert.deepEqual(
    ecransAPieceJointe()
      .filter(({ pieceJointe }) => pieceJointe.reservee === true)
      .filter(({ pieceJointe }) => Object.keys(pieceJointe).sort().join() !== 'libelle,reservee')
      .map(({ id }) => id),
    [],
    RESERVEE_A_LA_SEANCE,
  );
});

test('fouille chaque dossier qu angular.json publie, src/assets compris', () => {
  assert.deepEqual(
    [DOSSIER_DES_ASSETS].filter((racine) => !racinesDesAssetsPublies().includes(racine)),
    [],
  );
});

test('ne sert aucun manifeste de classeurs, qui nommerait les reprises réservées à la séance', () => {
  assert.deepEqual(
    fichiersPublies().filter((chemin) => chemin.endsWith('classeurs.manifest.json')),
    [],
  );
});
