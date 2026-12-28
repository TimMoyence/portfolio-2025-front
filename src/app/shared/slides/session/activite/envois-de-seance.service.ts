import { Injectable, inject, signal } from '@angular/core';
import type { Observable } from 'rxjs';
import { firstValueFrom, Subject } from 'rxjs';
import type {
  MotifRefusReponseLibre,
  ReponseLibreEtudiant,
} from '../../../../core/ports/formations.port';
import {
  FORMATIONS_PORT,
  limiteDuRefus,
  ReponseLibreRefusee,
} from '../../../../core/ports/formations.port';
import type { LimiteDeDebit } from '../../../../core/models/limite-de-debit';
import { reprendreLAncienneFileLibre } from '../reprise/ancienne-file-libre';
import type { EtatParticipant } from '../../../../../cours/content/types';
import { readIdentity } from '../../../../../cours/runtime/core/participant/identity';
import type { EnvoiReponse, Envoyeur } from '../../../../../cours/runtime/core/reseau/queue';
import {
  enqueue,
  flush,
  pending,
  purgerLesAutresEnvois,
  retirerLaReponseLibre,
} from '../../../../../cours/runtime/core/reseau/queue';
import {
  type EtatEnvoiLibre,
  ETATS_EN_FILE,
  estUnRefus,
} from '../../../../../cours/runtime/core/envoi/etat-libre';

type MotifDefinitif = Exclude<MotifRefusReponseLibre, 'reseau' | 'ecran-non-servi'>;

const ETAT_APRES_REFUS: Readonly<Record<MotifDefinitif, EtatEnvoiLibre>> = {
  'seance-non-demarree': 'seance_non_demarree',
  'seance-terminee': 'seance_terminee',
  'phase-fermee': 'phase_fermee',
  refusee: 'echec',
};

export function cleDeReponseLibre(sessionId: string, screenId: string, activityId: string): string {
  return `${sessionId}:${screenId}:${activityId}`;
}

interface TexteGarde {
  readonly lu: string | null;
  readonly enFile: string | null;
}

function texteApres(
  connu: TexteGarde | undefined,
  texte: string,
  etat: EtatEnvoiLibre,
): TexteGarde {
  const lu = connu?.lu ?? null;
  if (etat === 'enregistre') {
    return { lu: texte, enFile: null };
  }
  return { lu, enFile: ETATS_EN_FILE.includes(etat) ? texte : null };
}

export interface ReflexionRefusee {
  readonly screenId: string;
  readonly etat: EtatEnvoiLibre;
}

type EnvoiEnFile = Omit<EnvoiReponse, 'id' | 'studentKey' | 'horodatage'>;

type ReponseLibreEnFile = Omit<EnvoiReponse, 'id'>;

function cleLogiqueDe(envoi: ReponseLibreEnFile): string {
  return cleDeReponseLibre(envoi.sessionId, envoi.screenId ?? '', envoi.questionId);
}

function memeReponse(a: ReponseLibreEnFile, b: ReponseLibreEnFile): boolean {
  return a.studentKey === b.studentKey && cleLogiqueDe(a) === cleLogiqueDe(b);
}

function texteDe(envoi: ReponseLibreEnFile): string {
  return typeof envoi.valeur === 'string' ? envoi.valeur : '';
}

function neRenvoiePas(): boolean {
  return false;
}

function cleDeTexteGarde(sessionId: string, activityId: string): string {
  return `${sessionId}:${activityId}`;
}

@Injectable({ providedIn: 'root' })
export class EnvoisDeSeanceService {
  private readonly port = inject(FORMATIONS_PORT, { optional: true });
  private readonly etats = signal<ReadonlyMap<string, EtatEnvoiLibre>>(new Map());
  private readonly gardes = signal<ReadonlyMap<string, TexteGarde>>(new Map());

  readonly etatsDesEnvois = this.etats.asReadonly();
  private readonly reussites = new Subject<void>();
  readonly envoisReussis: Observable<void> = this.reussites.asObservable();
  private readonly limites = new Subject<LimiteDeDebit>();
  readonly limitesAtteintes: Observable<LimiteDeDebit> = this.limites.asObservable();
  private readonly refusees = new Subject<ReflexionRefusee>();
  readonly reflexionsRefusees: Observable<ReflexionRefusee> = this.refusees.asObservable();
  private readonly series = new Map<string, Promise<unknown>>();
  private readonly enVol = new Map<string, number>();
  private readonly refus = signal(false);
  readonly fileRefusee = this.refus.asReadonly();

  texteGarde(sessionId: string, activityId: string): string | null {
    const garde = this.gardes().get(cleDeTexteGarde(sessionId, activityId));
    return garde?.enFile ?? garde?.lu ?? null;
  }

  restaurer(sessionId: string, reponses: EtatParticipant['reponsesLibres']): void {
    this.gardes.update(
      (connus) =>
        new Map([
          ...connus,
          ...reponses.map(({ activityId, response }) => {
            const cle = cleDeTexteGarde(sessionId, activityId);
            return [cle, { lu: response, enFile: connus.get(cle)?.enFile ?? null }] as const;
          }),
        ]),
    );
  }

  ouvrir(sessionId: string): void {
    this.refus.set(!purgerLesAutresEnvois(sessionId));
    reprendreLAncienneFileLibre(() => new Date()).catch(() => this.refuser());
  }

  mettreEnFile(envoi: EnvoiEnFile): boolean {
    const studentKey = readIdentity()?.studentKey ?? '';
    if (studentKey === '') {
      return this.refuser();
    }
    try {
      enqueue({ ...envoi, studentKey, horodatage: new Date().toISOString() });
      return true;
    } catch {
      return this.refuser();
    }
  }

  private refuser(): false {
    this.refus.set(true);
    return false;
  }

  reponsesEnAttente(sessionId: string): boolean {
    return pending().some((envoi) => envoi.sessionId === sessionId && envoi.nature !== 'libre');
  }

  secondsEssaisEnFile(sessionId: string | null): ReadonlySet<string> {
    return new Set(
      pending()
        .filter((envoi) => envoi.sessionId === sessionId && envoi.nature === 'second-essai')
        .map(({ questionId }) => questionId),
    );
  }

  private noter(envoi: ReponseLibreEnFile, etat: EtatEnvoiLibre): EtatEnvoiLibre {
    const cleLogique = cleLogiqueDe(envoi);
    this.etats.update((connus) => new Map(connus).set(cleLogique, etat));
    const cle = cleDeTexteGarde(envoi.sessionId, envoi.questionId);
    this.gardes.update((connus) =>
      new Map(connus).set(cle, texteApres(connus.get(cle), texteDe(envoi), etat)),
    );
    return etat;
  }

  async envoyer(
    sessionId: string,
    jeton: string,
    reponse: ReponseLibreEtudiant,
  ): Promise<EtatEnvoiLibre> {
    const texte = reponse.response.trim();
    if (texte.length === 0) {
      return 'vide';
    }
    const envoi: ReponseLibreEnFile = {
      nature: 'libre',
      sessionId,
      studentKey: readIdentity()?.studentKey ?? '',
      screenId: reponse.screenId,
      questionId: reponse.activityId,
      valeur: texte,
      dureeMs: Math.max(0, reponse.dureeMs),
      horodatage: '',
    };
    const cle = cleLogiqueDe(envoi);
    const enVol = this.enVol.get(cle) ?? 0;
    this.enVol.set(cle, enVol + 1);
    this.etats.update((connus) => new Map(connus).set(cle, 'envoi'));
    return this.enSerie(
      sessionId,
      async () => {
        try {
          return this.apresLEnvoi(cle, await this.transmettreOuGarder(jeton, envoi));
        } finally {
          this.liberer(cle);
        }
      },
      enVol > 0 ||
        pending().some((enFile) => enFile.nature === 'libre' && memeReponse(enFile, envoi)),
    );
  }

  private async transmettreOuGarder(
    jeton: string,
    envoi: ReponseLibreEnFile,
  ): Promise<EtatEnvoiLibre> {
    const etat = await this.transmettre(jeton, envoi);
    if (!ETATS_EN_FILE.includes(etat)) {
      return this.retirerOuRefuser(envoi, etat);
    }
    return this.mettreEnFile(envoi) ? etat : this.noter(envoi, 'echec');
  }

  private apresLEnvoi(cle: string, etat: EtatEnvoiLibre): EtatEnvoiLibre {
    if ((this.enVol.get(cle) ?? 0) <= 1) {
      return etat;
    }
    this.etats.update((connus) => new Map(connus).set(cle, 'envoi'));
    return 'envoi';
  }

  private liberer(cle: string): void {
    const reste = (this.enVol.get(cle) ?? 1) - 1;
    if (reste > 0) {
      this.enVol.set(cle, reste);
    } else {
      this.enVol.delete(cle);
    }
  }

  reprendre(
    sessionId: string,
    jeton: string,
    renvoyer: Envoyeur = neRenvoiePas,
  ): Promise<ReadonlyMap<string, EtatEnvoiLibre>> {
    return this.enSerie(sessionId, () => this.repasserLaFile(sessionId, jeton, renvoyer));
  }

  private enSerie<T>(sessionId: string, travail: () => Promise<T>, attendre = true): Promise<T> {
    const precedent = this.series.get(sessionId) ?? Promise.resolve();
    const passe = attendre ? precedent.then(travail) : travail();
    this.series.set(sessionId, Promise.all([precedent, passe.catch(() => undefined)]));
    return passe;
  }

  private retirerOuRefuser(envoi: ReponseLibreEnFile, etat: EtatEnvoiLibre): EtatEnvoiLibre {
    try {
      retirerLaReponseLibre(envoi);
    } catch {
      this.refuser();
    }
    return etat;
  }

  private async repasserLaFile(
    sessionId: string,
    jeton: string,
    renvoyer: Envoyeur,
  ): Promise<ReadonlyMap<string, EtatEnvoiLibre>> {
    const etats = new Map<string, EtatEnvoiLibre>();
    const studentKey = readIdentity()?.studentKey;
    if (studentKey === undefined) {
      return etats;
    }
    try {
      await flush(async (envoi) => {
        if (envoi.sessionId !== sessionId) {
          return false;
        }
        if (envoi.nature !== 'libre') {
          return renvoyer(envoi);
        }
        const etat = await this.transmettre(jeton, envoi);
        etats.set(cleLogiqueDe(envoi), etat);
        return !ETATS_EN_FILE.includes(etat);
      }, studentKey);
    } catch {
      this.refuser();
    }
    return etats;
  }

  private async transmettre(jeton: string, envoi: ReponseLibreEnFile): Promise<EtatEnvoiLibre> {
    const etat = this.noter(envoi, await this.issueDeLEnvoi(jeton, envoi));
    if (etat === 'enregistre') {
      this.reussites.next();
    } else if (estUnRefus(etat)) {
      this.refusees.next({ screenId: envoi.screenId ?? '', etat });
    }
    return etat;
  }

  private async issueDeLEnvoi(jeton: string, envoi: ReponseLibreEnFile): Promise<EtatEnvoiLibre> {
    if (this.port === null) {
      return 'echec';
    }
    try {
      await firstValueFrom(
        this.port.enregistrerReponseLibre(envoi.sessionId, jeton, {
          screenId: envoi.screenId ?? '',
          activityId: envoi.questionId,
          response: texteDe(envoi),
          dureeMs: envoi.dureeMs,
        }),
      );
    } catch (erreur) {
      return this.etatApresLeRefus(erreur);
    }
    return 'enregistre';
  }

  private etatApresLeRefus(erreur: unknown): EtatEnvoiLibre {
    const motif = erreur instanceof ReponseLibreRefusee ? erreur.motif : 'reseau';
    if (motif !== 'reseau' && motif !== 'ecran-non-servi') {
      return ETAT_APRES_REFUS[motif];
    }
    const limite = limiteDuRefus(erreur);
    if (limite !== null) {
      this.limites.next(limite);
      return 'attente_limite';
    }
    return motif === 'reseau' ? 'attente_reseau' : 'ecran_non_servi';
  }
}
