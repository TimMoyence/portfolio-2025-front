import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import ATELIERS_SERVIS from '../../../../../../contrat/ateliers-servis.gen.json';
import type { CorrectionRendueDto } from '../../../../../../contrat/types.gen';
import { zCorrigerUnAtelierRequestDto } from '../../../../../../contrat/zod.gen';
import { longueurDeLaSaisie } from '../../../../../cours/runtime/core/texte/longueur-de-texte';
import {
  type SlugDAtelier,
  SUFFIXE_DU_REFAIRE,
} from '../../../../core/config/formations/formations-en-ligne';
import { injecterLocaleDeLaPage } from '../../../../core/config/locale-de-la-page';
import { limiteDeLaReponse } from '../../../../core/http/limite-de-debit';
import { HoneypotDirective } from '../../../../shared/directives/honeypot.directive';
import { DansLaVueDirective } from '../../../../shared/directives/dans-la-vue.directive';
import { bornesDu } from '../../../../shared/utils/saisie/regles-de-saisie';
import { reprendreLaSaisieDejaPresente } from '../../../../shared/utils/saisie/reprise-de-la-saisie';
import { saisieAntiRobot } from '../../../../shared/utils/saisie/saisie-anti-robot';
import type { EtatsDesCriteres } from '../reprise/progres';
import { CorrecteurDAtelier } from './correcteur-d-atelier';
import { type CritereRendu, criteresGardes, ETATS_EN_CLAIR } from '../reprise/criteres-gardes';

const BORNES = bornesDu(zCorrigerUnAtelierRequestDto.shape.reponse);

const TROP_D_ENVOIS = $localize`:@@atelier.tropDEnvois:Trop d’envois depuis votre connexion. Réessayez dans une minute, ou comparez avec le corrigé.`;
const INDISPONIBLE = $localize`:@@atelier.indisponible:La correction est indisponible pour le moment. Comparez avec le corrigé.`;

function ecartDeLongueur(reponse: string): string {
  const longueur = longueurDeLaSaisie(reponse);
  const manque = BORNES.min - longueur;
  const surplus = longueur - BORNES.max;
  if (manque > 0) {
    return manque === 1
      ? $localize`:@@atelier.encoreUn:encore 1 caractère`
      : $localize`:@@atelier.encorePlusieurs:encore ${manque}:nombre: caractères`;
  }
  if (surplus > 0) {
    return surplus === 1
      ? $localize`:@@atelier.unDeTrop:1 caractère de trop`
      : $localize`:@@atelier.plusieursDeTrop:${surplus}:nombre: caractères de trop`;
  }
  return '';
}

@Component({
  selector: 'app-atelier',
  standalone: true,
  imports: [DansLaVueDirective, HoneypotDirective, RouterLink],
  providers: [CorrecteurDAtelier],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './atelier.component.html',
  styleUrl: './atelier.component.scss',
})
export class AtelierComponent {
  readonly slug = input.required<SlugDAtelier>();
  readonly etats = input<EtatsDesCriteres>();
  readonly fini = output<EtatsDesCriteres>();

  private readonly zone = viewChild.required<ElementRef<HTMLTextAreaElement>>('zone');
  private readonly correcteur = inject(CorrecteurDAtelier);
  private readonly langue = injecterLocaleDeLaPage();

  protected readonly antiRobot = saisieAntiRobot();
  protected readonly reponse = signal('');
  protected readonly enCours = signal(false);
  protected readonly avis = signal<CorrectionRendueDto | null>(null);
  protected readonly echec = signal('');
  protected readonly corrigeOuvert = signal(false);

  protected readonly enonce = computed(() => ATELIERS_SERVIS[this.slug()][this.langue]);
  protected readonly enClair = ETATS_EN_CLAIR;
  protected readonly criteres = computed<readonly CritereRendu[]>(() => {
    const enAttente = this.enCours() || this.echec() !== '';
    return (
      this.avis()?.criteres ??
      (enAttente ? [] : criteresGardes(this.slug(), this.langue, this.etats()))
    );
  });
  protected readonly ecart = computed(() => ecartDeLongueur(this.reponse()));
  protected readonly prefixe = computed(() =>
    this.slug().endsWith(SUFFIXE_DU_REFAIRE) ? 'refaire' : 'atelier',
  );

  constructor() {
    reprendreLaSaisieDejaPresente(this.zone, this.reponse);
  }

  protected departDe(id: string): string | null {
    return this.enonce().criteres.find((critere) => critere.id === id)?.depart ?? null;
  }

  protected ecrire(texte: string): void {
    this.reponse.set(texte);
    this.correcteur.preparer(this.slug());
  }

  protected async envoyer(): Promise<void> {
    if (this.enCours() || this.ecart() !== '') {
      return;
    }
    this.enCours.set(true);
    this.avis.set(null);
    this.echec.set('');
    let etats: EtatsDesCriteres = {};
    try {
      const correction = await this.correcteur.corriger(this.slug(), {
        ...this.antiRobot.champs(),
        langue: this.langue,
        reponse: this.reponse(),
      });
      if (correction.statut === 'corrigee') {
        this.avis.set(correction);
        etats = Object.fromEntries(correction.criteres.map(({ id, etat }) => [id, etat]));
      } else {
        this.renvoyerAuCorrige(INDISPONIBLE);
      }
    } catch (erreur) {
      this.renvoyerAuCorrige(limiteDeLaReponse(erreur) === null ? INDISPONIBLE : TROP_D_ENVOIS);
    } finally {
      this.enCours.set(false);
      this.fini.emit(etats);
    }
  }

  private renvoyerAuCorrige(message: string): void {
    this.echec.set(message);
    this.corrigeOuvert.set(true);
  }
}
