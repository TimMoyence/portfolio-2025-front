import { ID_JE_NE_SAIS_PAS } from '../blocks/rendu/projection';

export const tokens = `
:where(.fp-root) {
  --fp-givre: #f6f9fc;
  --fp-brume: #eef3f8;
  --fp-embrun: #e1e9f1;
  --fp-line: #d5dfe8;

  --fp-ink: #0a1220;
  --fp-ink-soft: #344152;
  --fp-ink-mute: #566476;

  --fp-teal: #4fb3a2;
  --fp-teal-deep: #277465;
  --fp-teal-ink: #1c5a50;
  --fp-gold: #e6aa46;
  --fp-gold-deep: #b8822c;
  --fp-gold-ink: #8a5f14;

  --fp-confirme: var(--fp-teal-ink);
  --fp-confirme-fond: #eaf6f3;
  --fp-a-revoir: var(--fp-gold-ink);
  --fp-a-revoir-fond: #fdf0cc;
  --fp-en-cours: var(--fp-ink-soft);
  --fp-en-cours-fond: var(--fp-embrun);
  --fp-en-attente: var(--fp-ink-mute);
  --fp-en-attente-fond: var(--fp-givre);
  --fp-erreur: #a4402b;
  --fp-erreur-fond: #fbeae5;
  --fp-juste: #2e7d4f;
  --fp-juste-fond: #e7f4ec;

  --fp-font-display: 'Instrument Serif', 'Indices Serif', Georgia, 'Times New Roman', serif;
  --fp-font-sans: 'Hanken Grotesk', system-ui, -apple-system, 'Indices Serif', sans-serif;
  --fp-font-mono: 'Geist Mono', ui-monospace, 'SF Mono', 'Indices Serif', monospace;

  --fp-densite: var(--fp-densite-imposee, 1);
  --fp-s-1: calc(0.375rem * var(--fp-densite));
  --fp-s-2: calc(0.75rem * var(--fp-densite));
  --fp-s-3: calc(1.25rem * var(--fp-densite));
  --fp-s-4: calc(2rem * var(--fp-densite));

  --fp-r-sm: 0.5rem;
  --fp-r: 0.75rem;
  --fp-r-lg: 1.25rem;
  --fp-r-pill: 999px;

  --fp-shadow-card: 0 0.25rem 0.875rem rgba(16, 32, 56, 0.06), 0 1.375rem 3.125rem rgba(16, 32, 56, 0.09);
  --fp-ease: cubic-bezier(0.22, 1, 0.36, 1);

  --fp-echelle: var(--fp-echelle-imposee, 1.125);
  --fp-corps: calc(1rem * var(--fp-echelle));
  --fp-titre: var(--fp-titre-impose, calc(2rem * var(--fp-echelle)));
  --fp-marge-carte: var(--fp-marge-carte-imposee, var(--fp-s-4));
  --fp-hauteur-de-toile: var(--fp-hauteur-de-toile-imposee, 100cqh);

  --fp-fond: var(--fp-givre);
  --fp-surface: #ffffff;
  --fp-texte: var(--fp-ink-soft);
  --fp-texte-fort: var(--fp-ink);
  --fp-bordure: var(--fp-line);
  --fp-line-champ: #6f7e90;

  --fp-piste: var(--fp-embrun);
  --fp-remplissage: var(--fp-teal-deep);

  --defileur-fond: var(--fp-surface);
}
`;

export const base = `
:where(.fp-root) {
  box-sizing: border-box;
}

:where(.fp-root) *,
:where(.fp-root) *::before,
:where(.fp-root) *::after {
  box-sizing: inherit;
  margin: 0;
  padding: 0;
}

:where(.fp-root) {
  color: var(--fp-texte);
  background: var(--fp-fond);
  font-family: var(--fp-font-sans);
  font-size: var(--fp-corps);
  line-height: 1.5;
  overflow-wrap: anywhere;
}

:where(.fp-root) .fp-ligne-de-calcul {
  display: block;
}

:where(.fp-root) img,
:where(.fp-root) svg,
:where(.fp-root) video {
  display: block;
  max-width: 100%;
}

:where(.fp-root) :is(input, select, textarea) {
  max-inline-size: 100%;
}

:where(.fp-root) h1,
:where(.fp-root) h2,
:where(.fp-root) h3 {
  font-family: var(--fp-font-display);
  color: var(--fp-texte-fort);
  font-weight: 400;
  line-height: 1.2;
}

:where(.fp-root) button {
  font: inherit;
  color: inherit;
}

:where(.fp-root) fieldset {
  display: flow-root;
  min-inline-size: 0;
}

:where(.fp-root) fieldset > legend {
  float: left;
  inline-size: 100%;
}

:where(.fp-root) fieldset > legend + * {
  clear: both;
}

:where(.fp-root) fieldset > legend:last-child {
  margin-block-end: 0;
}

:where(.fp-root) {
  --fp-gouttiere: clamp(1.25rem, calc(0.5rem + 3.3333cqi), 4.5rem);
  --fp-respiration: clamp(2rem, calc(1.25rem + 3.3333cqi), 5.25rem);
}

:where(.fp-root) .fp-grille {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 17.5rem), 1fr));
  gap: var(--fp-gouttiere);
  width: 100%;
  max-width: 120rem;
  margin-inline: auto;
  padding: var(--fp-respiration) var(--fp-gouttiere);
}

@media (prefers-reduced-motion: reduce) {
  :where(.fp-root) *,
  :where(.fp-root) *::before,
  :where(.fp-root) *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
    scroll-behavior: auto !important;
  }
}

:where(.fp-root) .fp-carte {
  position: relative;
  background: var(--fp-surface);
  border: 1px solid var(--fp-bordure);
  border-radius: var(--fp-r-lg);
  box-shadow: var(--fp-shadow-card);
  padding: var(--fp-marge-carte);
}

:where(.fp-root) .fp-scene {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--fp-s-4);
}

:where(.fp-root) .fp-enonce {
  font-family: var(--fp-font-display);
  font-size: var(--fp-titre);
  line-height: 1.2;
  color: var(--fp-texte-fort);
}

:where(.fp-root) :is(.fp-enonce, .fp-texte-servi) {
  white-space: pre-line;
}

:where(.fp-root) .fp-cases {
  margin: 0;
  padding: 0;
  list-style: none;
}

:where(.fp-root) .fp-cases li::before {
  content: '☐ ';
}

:where(.fp-root) .fp-badge {
  display: inline-flex;
  align-items: center;
  padding: var(--fp-s-1) var(--fp-s-2);
  border-radius: var(--fp-r-pill);
  font-size: 0.75em;
  font-weight: 600;
  letter-spacing: 0.02em;
  background: var(--fp-embrun);
  color: var(--fp-texte-fort);
}

:where(.fp-root) .fp-encadre {
  border: 1px solid var(--fp-bordure);
  border-left-width: var(--fp-s-1);
  border-radius: var(--fp-r);
  padding: var(--fp-s-3);
  background: var(--fp-brume);
}

:where(.fp-root) .fp-explications {
  display: grid;
  gap: var(--fp-s-1);
  margin-top: var(--fp-s-2);
  border-left-color: var(--fp-confirme);
}

:where(.fp-root) .fp-explications__titre {
  margin: 0;
  font-weight: 700;
}

:where(.fp-root) .fp-explications ul {
  margin: 0;
  padding-left: 1.2em;
}

:where(.fp-root) .fp-explications ul:has(> li + li) {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(max(min(100%, 22rem), 40%), 1fr));
  gap: var(--fp-s-1) var(--fp-s-4);
}

:where(:host(:not([data-papier])) .fp-root[data-role='presentateur']:has(> .fp-explications)) {
  --fp-densite: calc(0.5 * var(--fp-densite-imposee, 1));
  --fp-marge-carte: calc(0.8 * var(--fp-marge-carte-imposee, 2rem));
  --fp-titre: calc(0.9 * var(--fp-titre-impose, 2.25rem));
  --fp-titre-serre: var(--fp-titre);
  line-height: 1.35;
}

:where(:host(:not([data-papier])) .fp-root[data-role='presentateur']) .fp-encadre {
  padding: var(--fp-s-1) var(--fp-s-2);
}

:where(:host(:not([data-papier])) .fp-root[data-role='presentateur']) .fp-explications,
:where(:host(:not([data-papier])) .fp-root[data-role='presentateur']) .fp-explications li {
  display: block;
}

:where(:host(:not([data-papier])) .fp-root[data-role='presentateur']) .fp-explications:has(li + li) {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
}

:where(:host(:not([data-papier])) .fp-root[data-role='presentateur']) .fp-explications ul:has(> li + li) {
  display: flex;
  flex-wrap: wrap;
  padding: 0;
}

:where(:host(:not([data-papier])) .fp-root[data-role='presentateur']) .fp-explications__titre,
:where(:host(:not([data-papier])) .fp-root[data-role='presentateur']) .fp-explications ul:not(:has(> li + li)),
:where(:host(:not([data-papier])) .fp-root[data-role='presentateur']) .fp-explications ul:not(:has(> li + li)) > li {
  display: inline;
  margin-inline-end: 0.4em;
  padding: 0;
}

:where(.fp-root) .fp-dossier {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
  gap: var(--fp-s-2);
  margin: 0;
  padding: var(--fp-s-3);
  border: 1px solid var(--fp-bordure);
  border-radius: var(--fp-r);
  background: var(--fp-surface);
}

:where(.fp-root) .fp-dossier__ligne {
  display: grid;
  gap: calc(var(--fp-s-1) / 2);
}

:where(.fp-root) .fp-dossier__ligne dt {
  color: var(--fp-ink-mute);
  font-size: calc(0.85rem * var(--fp-echelle));
  font-weight: 600;
}

:where(.fp-root) .fp-dossier__ligne dd {
  margin: 0;
  color: var(--fp-texte-fort);
  font-size: var(--fp-corps);
  font-variant-numeric: tabular-nums;
}

:where(.fp-root) [data-etat='confirme'] {
  color: var(--fp-confirme);
  background: var(--fp-confirme-fond);
  border-color: var(--fp-confirme);
}

:where(.fp-root) [data-etat='a-revoir'] {
  color: var(--fp-a-revoir);
  background: var(--fp-a-revoir-fond);
  border-color: var(--fp-a-revoir);
}

:where(.fp-root) [data-etat='en-cours'] {
  color: var(--fp-en-cours);
  background: var(--fp-en-cours-fond);
  border-color: var(--fp-en-cours);
}

:where(.fp-root) [data-etat='en-attente'] {
  color: var(--fp-en-attente);
  background: var(--fp-en-attente-fond);
  border-color: var(--fp-en-attente);
}

:where(.fp-root) .fp-montant {
  font-variant-numeric: tabular-nums;
}

:where(.fp-root) .fp-prose {
  max-width: 62ch;
  color: var(--fp-texte);
  font-size: var(--fp-corps);
  line-height: 1.65;
}

:where(.fp-root) .fp-reperes {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fp-s-1);
}

:where(.fp-root) .fp-verdict {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fp-s-1) var(--fp-s-2);
  align-items: baseline;
  padding: var(--fp-s-2) var(--fp-s-3);
  border: 1px solid var(--fp-bordure);
  border-left-width: var(--fp-s-1);
  border-radius: var(--fp-r);
}

:where(.fp-root) .fp-verdict__confusion {
  font-size: 0.9em;
}

:where(.fp-root) .fp-alerte {
  padding: var(--fp-s-2) var(--fp-s-3);
  border-left: var(--fp-s-1) solid var(--fp-erreur);
  border-radius: var(--fp-r-sm);
  background: var(--fp-a-revoir-fond);
  color: var(--fp-texte-fort);
}

:where(.fp-root) .fp-annonce {
  color: var(--fp-texte);
  font-size: 0.92em;
}

:where(.fp-root) .fp-bouton-neutre {
  justify-self: start;
  min-height: 2.75rem;
  padding: var(--fp-s-1) var(--fp-s-3);
  border: 1px dashed var(--fp-bordure);
  border-radius: var(--fp-r-pill);
  background: transparent;
  cursor: pointer;
}

:where(.fp-root) .fp-bouton-neutre:disabled {
  cursor: default;
  opacity: 0.6;
}
`;

export const impression = `
@media print {
  :where(.fp-root) {
    --fp-givre: #ffffff;
    --fp-brume: #ffffff;
    --fp-embrun: #ffffff;
    --fp-a-revoir-fond: #ffffff;
  }

  :where(.fp-root) .fp-carte {
    box-shadow: none;
  }

  :where(.fp-root) textarea {
    block-size: auto !important;
  }

  :where(.fp-root) :is(.fp-story__video, .fp-pro__metier) {
    --fp-ink: #ffffff;
    --fp-gold-ink: #ffffff;
    --fp-givre: var(--fp-ink-soft);
    --fp-embrun: var(--fp-ink-soft);
  }

  :where(.fp-root) [data-testid='valider'],
  :where(.fp-root) [data-testid='je-ne-sais-pas'],
  :where(.fp-root) [data-option='${ID_JE_NE_SAIS_PAS}'] {
    display: none;
  }
}
`;

export const correction = `
:where(.fp-root) [data-option][aria-pressed='true'] {
  border-color: var(--fp-teal-deep);
  box-shadow: inset 0 0 0 1px var(--fp-teal-deep);
  background: var(--fp-confirme-fond);
  color: var(--fp-texte-fort);
  font-weight: 600;
}

:where(.fp-root) [data-correction='juste'] {
  border-color: var(--fp-juste);
  box-shadow: inset 0 0 0 2px var(--fp-juste);
  background: var(--fp-juste-fond);
  color: var(--fp-texte-fort);
}

:where(.fp-root) [data-correction='fausse'] {
  border-color: var(--fp-erreur);
  box-shadow: inset 0 0 0 2px var(--fp-erreur);
  background: var(--fp-erreur-fond);
  color: var(--fp-texte-fort);
}

:where(.fp-root) table[data-correction='juste'] {
  box-shadow: none;
  background: transparent;
}

:where(.fp-root[data-role='presentateur']) button:disabled,
:where(.fp-root[data-role='presentateur']) input:disabled,
:where(.fp-root[data-role='presentateur']) textarea:disabled {
  opacity: 1;
  cursor: default;
}
`;
