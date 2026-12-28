import { HttpContext, HttpContextToken } from '@angular/common/http';

export const SANS_LE_COMPTE = new HttpContextToken<boolean>(() => false);

export const sansLeCompte = (): { readonly context: HttpContext } => ({
  context: new HttpContext().set(SANS_LE_COMPTE, true),
});
