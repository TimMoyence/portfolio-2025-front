import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { slugDuRefaire } from '../../../../core/config/formations/formations-en-ligne';
import { injecterLocaleDeLaPage } from '../../../../core/config/locale-de-la-page';
import { criteresGardes, ETATS_EN_CLAIR } from '../reprise/criteres-gardes';
import { fragmentDeLEtape, NOMS_DES_ETAPES, numeroDeLHypothese } from '../etapes/etapes';
import type { Hypothese, Passage } from '../hypotheses/hypothese.model';
import { hypotheseARefaire, issueDeLHypothese } from '../hypotheses/issue-d-une-hypothese';
import type { Lecture, Progres } from '../reprise/progres';
import { BilanDesHypothesesComponent } from './bilan-des-hypotheses.component';

type EtatDUnPoint = 'acquis' | 'a-revoir' | 'a-faire';

const A_REFAIRE = $localize`:@@hypothese.refaire.titre:À refaire`;

const POINTS_EN_CLAIR: Readonly<Record<EtatDUnPoint, string>> = {
  acquis: $localize`:@@bilan.acquis:Acquis`,
  'a-revoir': $localize`:@@bilan.aRevoir:À revoir`,
  'a-faire': $localize`:@@bilan.aFaire:Pas encore fait`,
};

function etatDuPoint(hypothese: Hypothese, passage: Passage | undefined): EtatDUnPoint {
  if (passage === undefined) {
    return 'a-faire';
  }
  const essai = passage.essais.at(-1);
  const issue =
    essai === undefined
      ? issueDeLHypothese(hypothese, passage.reponse)
      : issueDeLHypothese(hypotheseARefaire(hypothese), essai);
  return issue === 'confirme' ? 'acquis' : 'a-revoir';
}

@Component({
  selector: 'app-bilan',
  standalone: true,
  imports: [BilanDesHypothesesComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './bilan.component.html',
  styleUrl: './bilan.component.scss',
})
export class BilanComponent {
  readonly lecture = input.required<Lecture>();
  readonly progres = input.required<Progres>();
  readonly revoir = output<string>();

  private readonly langue = injecterLocaleDeLaPage();

  protected readonly etats = ETATS_EN_CLAIR;

  protected readonly points = computed(() =>
    (this.lecture().contenu.hypotheses ?? []).map((hypothese, rang) => {
      const etat = etatDuPoint(hypothese, this.progres().passages[hypothese.pratique]);
      return {
        hypothese,
        etat,
        enClair: POINTS_EN_CLAIR[etat],
        fragment: fragmentDeLEtape(numeroDeLHypothese(rang)),
      };
    }),
  );

  protected readonly ateliers = computed(() => {
    const { slug } = this.lecture();
    const { atelier, refaire } = this.progres().criteres;
    return [
      { nom: NOMS_DES_ETAPES.atelier, criteres: criteresGardes(slug, this.langue, atelier) },
      {
        nom: A_REFAIRE,
        criteres: criteresGardes(slugDuRefaire(slug), this.langue, refaire),
      },
    ].filter(({ criteres }) => criteres.length > 0);
  });
}
