import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ImagePrioritaireDirective } from '../../image-prioritaire.directive';
import { SlideEnTeteComponent } from '../../texte/slide-en-tete/slide-en-tete.component';

@Component({
  selector: 'app-slide-image',
  standalone: true,
  imports: [NgTemplateOutlet, ImagePrioritaireDirective, SlideEnTeteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './slide-image.component.html',
  styleUrl: './slide-image.component.scss',
})
export class SlideImageComponent {
  readonly image = input.required<string>();
  readonly imageAlt = input.required<string>();
  readonly title = input<string>('');
  readonly subtitle = input<string>('');
  readonly paragraphs = input<string[]>([]);
  readonly items = input<string[]>([]);
  readonly conclusion = input('');
  readonly reverse = input<boolean>(false);
  readonly priority = input(false);
}
