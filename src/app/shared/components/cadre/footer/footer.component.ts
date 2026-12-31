import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { NOM_DU_SITE } from '../../../../core/seo/pages/nom-du-site';
import { JOINDRE_PAR_ECRIT_OU_TELEPHONE } from '../../../data/contact-methods';
import { COORDONNEES_DU_SITE, profilSur } from '../../../data/coordonnees';
import type { FooterLink, SocialLink } from '../../../models/footer.model';
import { NewsletterFormComponent } from '../../sections/newsletter-form/newsletter-form.component';
import { SvgIconComponent } from '../../svg-icon.component';
import { MarqueComponent } from '../marque/marque.component';
import { CHEMINS_DE_LA_NAVIGATION, nomCourtServi } from '../../../../core/seo/site-servi';

const lienDePage = (href: string): FooterLink => ({ label: nomCourtServi(href), href });

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule, RouterModule, SvgIconComponent, NewsletterFormComponent, MarqueComponent],
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FooterComponent {
  readonly contactMethods = JOINDRE_PAR_ECRIT_OU_TELEPHONE;

  protected readonly adresse = COORDONNEES_DU_SITE.adresse;

  protected readonly carte = COORDONNEES_DU_SITE.carte;

  readonly brandBaseline = $localize`:footer.brand.baseline|Footer brand baseline@@footerBrandBaseline:«\u00a0Asili\u00a0» — la racine, l'essentiel\u00a0: des sites et des apps qui disent votre métier, et qu'on trouve.`;

  readonly copyright = $localize`:footer.copyright.asili|Footer copyright line@@footerCopyrightAsili:© 2026 ${NOM_DU_SITE}:marque: — Sites web & apps mobiles · Bordeaux`;

  readonly navLinks: FooterLink[] = [...CHEMINS_DE_LA_NAVIGATION, '/growth-audit'].map(lienDePage);

  readonly socialLinks: SocialLink[] = [
    {
      label: $localize`:footer.social.facebook|Footer social link@@footerSocialFacebook:Facebook`,
      href: profilSur(COORDONNEES_DU_SITE, 'facebook.com'),
      icon: 'network/facebook',
    },
    {
      label: $localize`:footer.social.linkedin|Footer social link@@footerSocialLinkedin:LinkedIn`,
      href: profilSur(COORDONNEES_DU_SITE, 'linkedin.com'),
      icon: 'network/linkedin',
    },
  ];

  readonly legalLinks: FooterLink[] = [lienDePage('/terms'), lienDePage('/privacy')];
}
