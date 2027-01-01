export const DUEL_DE_CONSIGNES = [
  {
    rang: $localize`:Première des deux consignes comparées@@lieuConsigneUne:La première`,
    consigne: $localize`:@@lieuConsigneUneTexte:«\u00a0Mets de côté les factures qui te paraissent anormales.\u00a0»`,
  },
  {
    rang: $localize`:Seconde des deux consignes comparées@@lieuConsigneDeux:La seconde`,
    consigne: $localize`:@@lieuConsigneDeuxTexte:«\u00a0Mets de côté une facture de plus de 500\u00a0euros ou sans numéro de commande.\u00a0»`,
  },
] as const;
