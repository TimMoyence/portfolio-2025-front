import type { EpreuveResponseDto } from '../../../../../../../contrat/types.gen';

const ESSAIS_PAR_LOT = 512;

const reprendreLaMain = (): Promise<void> => new Promise((suite) => setTimeout(suite));

const bitsNulsEnTete = (empreinte: ArrayBuffer): number =>
  Math.clz32(new DataView(empreinte).getUint32(0));

export async function resoudreLEpreuve({ jeton, difficulte }: EpreuveResponseDto): Promise<number> {
  const texte = new TextEncoder();
  for (let debut = 0; ; debut += ESSAIS_PAR_LOT) {
    const empreintes = await Promise.all(
      Array.from({ length: ESSAIS_PAR_LOT }, (_, rang) =>
        crypto.subtle.digest('SHA-256', texte.encode(`${jeton}:${debut + rang}`)),
      ),
    );
    const trouvee = empreintes.findIndex((empreinte) => bitsNulsEnTete(empreinte) >= difficulte);
    if (trouvee >= 0) {
      return debut + trouvee;
    }
    await reprendreLaMain();
  }
}
