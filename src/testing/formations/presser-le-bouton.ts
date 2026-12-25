import { texteDe } from '../texte/textes-dom';

export function presserLeBouton(zone: HTMLElement | null, libelle: string): void {
  const bouton = [...(zone?.querySelectorAll('button') ?? [])].find(
    (candidat) => texteDe(candidat) === libelle,
  );
  expect(bouton).withContext(`« ${libelle} »`).toBeDefined();
  bouton?.click();
}
