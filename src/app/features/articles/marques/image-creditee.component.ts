import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export interface ImageCreditee {
  readonly url: string;
  readonly credit: string;
}

@Component({
  selector: 'app-image-creditee',
  standalone: true,
  template: `
    <figure>
      <img
        [src]="image().url"
        alt=""
        loading="lazy"
        decoding="async"
        referrerpolicy="no-referrer"
      />
      <figcaption>© {{ image().credit }}</figcaption>
    </figure>
  `,
  styles: `
    :host {
      display: block;
    }

    figure {
      margin: 0;
    }

    img {
      display: block;
      width: 100%;
      max-height: var(--hauteur-au-plus, none);
      aspect-ratio: var(--format, auto);
      border-radius: var(--r-lg);
      object-fit: cover;
    }

    figcaption {
      margin-top: 0.4rem;
      color: var(--text-mute);
      font-size: 0.8125rem;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImageCrediteeComponent {
  readonly image = input.required<ImageCreditee>();
}
