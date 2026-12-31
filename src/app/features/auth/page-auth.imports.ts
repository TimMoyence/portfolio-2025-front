import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthShellComponent } from '../../shared/components/auth/auth-shell/auth-shell.component';
import { AuthSuccessComponent } from '../../shared/components/auth/auth-success/auth-success.component';

export const IMPORTS_PAGE_AUTH = [
  CommonModule,
  RouterModule,
  AuthShellComponent,
  AuthSuccessComponent,
] as const;
