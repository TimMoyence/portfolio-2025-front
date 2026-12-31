export type FooterLink = {
  label: string;
  href: string;
};

export type SocialLink = FooterLink & {
  icon?: string | null;
};
