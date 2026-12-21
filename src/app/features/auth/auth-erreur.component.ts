import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DansLaVueDirective } from '../../shared/directives/dans-la-vue.directive';

@Component({
  selector: 'app-auth-erreur',
  standalone: true,
  imports: [DansLaVueDirective],
  template: `
    @if (message()) {
      <p class="auth-msg err" role="alert" aria-live="assertive" appDansLaVue>
        {{ message() }}
      </p>
    }
  `,
  styles: `
    @use './auth-msg';

    :host {
      display: block;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthErreurComponent {
  readonly message = input<string | undefined>();
}
