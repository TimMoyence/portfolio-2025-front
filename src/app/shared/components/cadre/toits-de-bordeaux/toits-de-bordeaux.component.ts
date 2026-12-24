import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-toits-de-bordeaux',
  standalone: true,
  template: `
    <svg viewBox="0 0 1200 90" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path
        fill-rule="evenodd"
        d="M0 90V84Q30 78 62 82V76h18v-5l9-6 9 6v5h26v-8h22l5-6h20l5 6v8h24v-6h16V48l3-3 6-42 6 42 3 3v24h20v-5l12-7 12 7v7h30v-9h26v5h16V50h5V38l5-20 5 20v12h12V38l5-20 5 20v12h5l22 8v10h14V36h2l5-14 5 14h2v32h18v-7h24l6-6h18l6 6v7h30v6h22v6h14V78H776v6h20v-8h30v-6h22v8h26v6h40V90zM590 90v-4a8 8 0 0 1 16 0v4zM610 90v-4a8 8 0 0 1 16 0v4zM630 90v-4a8 8 0 0 1 16 0v4zM650 90v-4a8 8 0 0 1 16 0v4zM670 90v-4a8 8 0 0 1 16 0v4zM690 90v-4a8 8 0 0 1 16 0v4zM710 90v-4a8 8 0 0 1 16 0v4zM730 90v-4a8 8 0 0 1 16 0v4zM750 90v-4a8 8 0 0 1 16 0v4z"
      />
      <path
        d="M928 90C926 76 936 70 946 66C957 61 958 53 954 42C949 28 956 12 973 10C980 10 981 15 977 21C970 31 972 45 981 57C989 67 994 77 992 90zM1020 90v-3h180v3zM1030 74h150v2.5h-150zM1046 90l1.5-62h3l1.5 62zM1080 90l1.5-62h3l1.5 62zM1114 90l1.5-62h3l1.5 62zM1148 90l1.5-62h3l1.5 62z"
      />
    </svg>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }

    svg {
      display: block;
      width: 100%;
      aspect-ratio: 1200 / 90;
      fill: currentColor;
      overflow: visible;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToitsDeBordeauxComponent {}
