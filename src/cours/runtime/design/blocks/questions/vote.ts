export const vote = `
:where(.fp-root) .fp-vote__option {
  display: flex;
  align-items: center;
  gap: var(--fp-s-2);
  width: 100%;
  padding: var(--fp-s-2) var(--fp-s-3);
  border: 1px solid var(--fp-bordure);
  border-radius: var(--fp-r);
  background: var(--fp-surface);
  color: var(--fp-texte);
  font-size: var(--fp-corps);
  text-align: left;
  cursor: pointer;
  transition: border-color 0.2s var(--fp-ease), background-color 0.2s var(--fp-ease);
}

:where(.fp-root) .fp-vote__option:hover {
  border-color: var(--fp-teal);
}

:where(.fp-root) .fp-vote__option:focus-visible {
  outline: 2px solid var(--fp-teal);
  outline-offset: 2px;
}

:where(.fp-root) .fp-vote__option--neutre {
  color: var(--fp-en-attente);
  background: var(--fp-en-attente-fond);
  border-style: dashed;
}

:where(.fp-root) .fp-vote__histogramme {
  display: grid;
  gap: var(--fp-s-1);
  width: 100%;
  container-type: inline-size;
}

:where(.fp-root) .fp-vote__histogramme:empty {
  display: none;
}

:where(.fp-root) .fp-vote__barre {
  display: grid;
  grid-template-columns: minmax(6ch, 50%) minmax(0, 1fr) 5ch;
  align-items: center;
  gap: var(--fp-s-2);
  padding: 0.0625rem 0.375rem;
  border-radius: var(--fp-r);
}

:where(.fp-root) .fp-vote__barre__libelle {
  color: var(--fp-texte-fort);
  font-weight: 500;
}

:where(.fp-root) .fp-vote__barre__piste {
  display: block;
  height: var(--fp-s-3);
  border-radius: var(--fp-r-pill);
  background: var(--fp-piste);
  overflow: hidden;
}

:where(.fp-root) .fp-vote__barre__valeur {
  display: block;
  height: 100%;
  min-width: 2px;
  border-radius: inherit;
  background: var(--fp-remplissage);
}

:where(.fp-root) .fp-vote__barre__pourcentage {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  color: var(--fp-texte-fort);
  text-align: right;
}

@container (max-width: 28rem) {
  :where(.fp-root) .fp-vote__barre {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0 var(--fp-s-2);
    padding-block: 0 0.1875rem;
  }

  :where(.fp-root) .fp-vote__barre__pourcentage {
    grid-area: 1 / 2;
  }

  :where(.fp-root) .fp-vote__barre__piste {
    grid-area: 2 / 1 / auto / -1;
    height: 0.25rem;
  }
}

:where(.fp-root) .fp-vote__options {
  min-width: 0;
  border: 0;
}

:where(.fp-root) .fp-vote__corps {
  display: grid;
  gap: var(--fp-s-2);
}

:where(.fp-root) .fp-vote__options > legend {
  margin-bottom: calc(var(--fp-s-3) + var(--fp-s-2));
}

:where(.fp-root) .fp-vote__decompte {
  justify-self: end;
  font-size: calc(0.85rem * var(--fp-echelle));
  color: var(--fp-ink-mute);
  font-variant-numeric: tabular-nums;
}

:where(.fp-root) .fp-vote__decompte:last-of-type {
  position: absolute;
  inset: auto var(--fp-marge-carte) 0 auto;
  line-height: var(--fp-marge-carte);
}
`;
