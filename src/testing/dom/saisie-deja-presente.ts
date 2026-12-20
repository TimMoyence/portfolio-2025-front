export function saisieDejaPresente(balise: 'input' | 'textarea', texte: string): void {
  const creer = document.createElement.bind(document);
  spyOn(document, 'createElement').and.callFake((nom: string) => {
    const element = creer(nom);
    if (nom === balise) {
      (element as HTMLInputElement | HTMLTextAreaElement).value = texte;
    }
    return element;
  });
}
