import { SEUIL_D_ANONYMAT } from '../participant/anonymat';

const LIBELLES: Readonly<Record<string, () => string>> = {
  valider: () => $localize`:@@coursRuntimeValider:Valider`,
  suivant: () => $localize`:@@coursRuntimeSuivant:Suivant`,
  precedent: () => $localize`:@@coursRuntimePrecedent:Précédent`,
  'je-ne-sais-pas': () => $localize`:@@coursRuntimeJeNeSaisPas:Je ne sais pas`,
  'ecran-ferme': () =>
    $localize`:@@coursRuntimeEcranFerme:Cet écran s’ouvrira quand votre formateur le montrera.`,
  'ecran-source-ferme': () =>
    $localize`:@@coursRuntimeEcranSourceFerme:Cette correction s’ouvrira quand votre formateur la montrera.`,
  'bilan-a-revoir': () => $localize`:@@coursRuntimeBilanARevoir:À revoir`,
  'bilan-a-venir': () => $localize`:@@coursRuntimeBilanAVenir:Correction à venir`,
  'bilan-acquis': () => $localize`:@@coursRuntimeBilanAcquis:Acquis`,
  'bilan-sans-reponse': () => $localize`:@@coursRuntimeBilanSansReponse:Sans réponse`,
  'bilan-reponse': () => $localize`:@@coursRuntimeBilanReponse:Réponse\u00a0:`,
  'bilan-calcul': () => $localize`:@@coursRuntimeBilanCalcul:Explication\u00a0:`,
  'bilan-lecon': () => $localize`:@@coursRuntimeBilanLecon:Leçon à relire\u00a0:`,
  'reponse-enregistree': () => $localize`:@@coursRuntimeReponseEnregistree:Réponse enregistrée`,
  'a-revoir': () => $localize`:@@coursRuntimeARevoir:Pas encore — regardons pourquoi`,
  confirme: () => $localize`:@@coursRuntimeConfirme:C’est juste`,
  envoyer: () => $localize`:@@coursRuntimeEnvoyer:Envoyer`,
  'rappel-consigne': () =>
    $localize`:@@coursRuntimeRappelConsigne:Écrivez votre calcul avant de voir les propositions.`,
  'rappel-champ': () => $localize`:@@coursRuntimeRappelChamp:Ce dont vous vous souvenez`,
  'rappel-restant': () =>
    $localize`:@@coursRuntimeRappelRestant:Temps d’écriture libre\u00a0: propositions de réponse dans`,
  'rappel-termine': () =>
    $localize`:@@coursRuntimeRappelTermine:Choisissez maintenant la proposition qui correspond`,
  chargement: () => $localize`:@@coursRuntimeChargement:Chargement…`,
  'hors-ligne': () => $localize`:@@coursRuntimeHorsLigne:Hors ligne\u00a0: réponses gardées`,
  'pulse-perdu': () => $localize`:@@coursRuntimePulsePerdu:Perdu`,
  'pulse-ca-va': () => $localize`:@@coursRuntimePulseCaVa:Ça va`,
  'pulse-clair': () => $localize`:@@coursRuntimePulseClair:C’est clair`,
  'pulse-anonymat': () => $localize`:@@coursRuntimePulseAnonymat:Réponses anonymes`,
  'pulse-votre-etat': () => $localize`:@@coursRuntimePulseVotreEtat:Votre état actuel\u00a0:`,
  'pulse-total': () => $localize`:@@coursRuntimePulseTotal:Réponses reçues\u00a0:`,
  'challenge-tentative-vide': () =>
    $localize`:@@coursRuntimeChallengeTentativeVide:Écrivez votre réponse avant de l’envoyer`,
  'challenge-reponse': () => $localize`:@@coursRuntimeChallengeReponse:Votre réponse`,
  'challenge-reveler': () => $localize`:@@coursRuntimeChallengeReveler:Voir la correction`,
  'challenge-strategies': () => $localize`:@@coursRuntimeChallengeStrategies:Correction`,
  'challenge-fausse': () => $localize`:@@coursRuntimeChallengeFausse:Piste fausse`,
  'challenge-modifier': () => $localize`:@@coursRuntimeChallengeModifier:Modifier ma tentative`,
  'pro-geste': () => $localize`:@@coursRuntimeProGeste:Le geste professionnel`,
  'pro-consequence': () => $localize`:@@coursRuntimeProConsequence:Sur le terrain\u00a0:`,
  'pro-modifier': () => $localize`:@@coursRuntimeProModifier:Modifier mes réponses`,
  'refus-seance-terminee': () =>
    $localize`:@@coursRuntimeRefusSeanceTerminee:La séance est terminée\u00a0: le formateur lit la réponse envoyée.`,
  'refus-phase-fermee': () =>
    $localize`:@@coursRuntimeRefusPhaseFermee:Correction révélée\u00a0: le formateur lit la réponse envoyée.`,
  'refus-modification': () =>
    $localize`:@@coursRuntimeRefusModification:Modification refusée\u00a0: le formateur lit la réponse envoyée.`,
  'reflexion-phase-fermee-non-enregistree': () =>
    $localize`:@@coursRuntimeReflexionPhaseFermeeNonEnregistree:Correction révélée\u00a0: cette réflexion n’a pas été enregistrée.`,
  'pro-non-enregistree': () =>
    $localize`:@@coursRuntimeProNonEnregistree:Vos réponses n’ont pas été enregistrées\u00a0: prévenez votre formateur.`,
  'pro-reponse-vide': () =>
    $localize`:@@coursRuntimeProReponseVide:Répondez à chaque question avant de valider`,
  'concept4-reglages': () =>
    $localize`:@@coursRuntimeConcept4Reglages:Faites varier les taux et observez l’arrivée.`,
  'concept4-reglages-papier': () =>
    $localize`:@@coursRuntimeConcept4ReglagesPapier:Valeurs retenues pour le calcul`,
  'concept4-animer': () => $localize`:@@coursRuntimeConcept4Animer:Animer le calcul`,
  'concept4-prereglages': () =>
    $localize`:@@coursRuntimeConcept4Prereglages:Couples de taux à comparer`,
  'concept4-formule': () => $localize`:@@coursRuntimeConcept4Formule:Formule`,
  'concept4-graphique': () => $localize`:@@coursRuntimeConcept4Graphique:Graphique`,
  'concept4-courbe': () =>
    $localize`:@@coursRuntimeConcept4Courbe:Courbe du résultat en fonction du paramètre`,
  'concept4-tableau': () => $localize`:@@coursRuntimeConcept4Tableau:Tableau de valeurs`,
  'concept4-phrase': () => $localize`:@@coursRuntimeConcept4Phrase:En mots`,
  'concept4-resultat': () => $localize`:@@coursRuntimeConcept4Resultat:Résultat`,
  'concept4-plage': () => $localize`:@@coursRuntimeConcept4Plage:de`,
  'concept4-plage-fin': () => $localize`:@@coursRuntimeConcept4PlageFin:à`,
  'concept4-divise-par': () => $localize`:@@coursRuntimeConcept4DivisePar:divisé par`,
  'concept4-etape': () => $localize`:@@coursRuntimeConcept4Etape:Étape`,
  'worked-consigne': () =>
    $localize`:@@coursRuntimeWorkedConsigne:Répondez à chaque étape, puis validez.`,
  'worked-consigne-papier': () =>
    $localize`:@@coursRuntimeWorkedConsignePapier:Répondez à chaque étape sur votre copie.`,
  'worked-correction': () => $localize`:@@coursRuntimeWorkedCorrection:Correction`,
  'worked-modifier': () => $localize`:@@coursRuntimeWorkedModifier:Modifier mes étapes`,
  'bonne-reponse': () => $localize`:@@coursRuntimeBonneReponse:Bonne réponse\u00a0:`,
  'worked-etape-vide': () =>
    $localize`:@@coursRuntimeWorkedEtapeVide:Répondez à chaque question encore sans correction avant de valider`,
  'plot-reglages': () => $localize`:@@coursRuntimePlotReglages:Réglage`,
  'plot-animer': () => $localize`:@@coursRuntimePlotAnimer:Voir l’évolution`,
  'plot-selon': () => $localize`:@@coursRuntimePlotSelon:en fonction de`,
  'plot-legende': () => $localize`:@@coursRuntimePlotLegende:Légende des courbes`,
  'plot-trait-plein': () => $localize`:@@coursRuntimePlotTraitPlein:trait plein`,
  'plot-trait-tirets': () => $localize`:@@coursRuntimePlotTraitTirets:trait en pointillés`,
  'plot-tableau': () => $localize`:@@coursRuntimePlotTableau:Valeurs aux deux extrémités`,
  'plot-serie': () => $localize`:@@coursRuntimePlotSerie:Courbe`,
  'plot-serie-barres': () => $localize`:@@coursRuntimePlotSerieBarres:Série`,
  'plot-ecart': () => $localize`:@@coursRuntimePlotEcart:Écart entre les deux courbes\u00a0:`,
  'plot-aucune-serie': () =>
    $localize`:@@coursRuntimePlotAucuneSerie:Aucune courbe à tracer\u00a0: la définition ne porte aucune série`,
  'plot-plage': () => $localize`:@@coursRuntimePlotPlage:de`,
  'plot-plage-fin': () => $localize`:@@coursRuntimePlotPlageFin:à`,
  'plot-prereglages': () => $localize`:@@coursRuntimePlotPrereglages:Préréglages de l’axe`,
  'plot-reference': () => $localize`:@@coursRuntimePlotReference:figé`,
  'plot-reglable': () => $localize`:@@coursRuntimePlotReglable:Votre réglage`,
  'plot-rapport-hauteurs': () => $localize`:@@coursRuntimePlotRapportHauteurs:Hauteur de la barre`,
  'plot-rapport-a': () => $localize`:@@coursRuntimePlotRapportA:rapportée à celle de`,
  'plot-evolution-reelle': () => $localize`:@@coursRuntimePlotEvolutionReelle:évolution réelle`,
  'table-build-consigne': () =>
    $localize`:@@coursRuntimeTableBuildConsigne:Remplissez les cellules à saisir.`,
  'table-build-echeance': () => $localize`:@@coursRuntimeTableBuildEcheance:Révision`,
  'table-build-a-saisir': () => $localize`:@@coursRuntimeTableBuildASaisir:à saisir`,
  'table-build-deduite': () => $localize`:@@coursRuntimeTableBuildDeduite:déduite`,
  'table-build-totaux': () => $localize`:@@coursRuntimeTableBuildTotaux:Totaux`,
  'table-build-solde': () =>
    $localize`:@@coursRuntimeTableBuildSolde:Capital restant dû après la dernière échéance\u00a0:`,
  'table-build-cellule-vide': () =>
    $localize`:@@coursRuntimeTableBuildCelluleVide:Complétez chaque cellule à saisir avant de valider`,
  'table-build-progression': () =>
    $localize`:@@coursRuntimeTableBuildProgression:Cellules saisies\u00a0:`,
  'table-build-vrai': () => $localize`:@@coursRuntimeTableBuildVrai:V`,
  'table-build-faux': () => $localize`:@@coursRuntimeTableBuildFaux:F`,
  'table-build-a-entourer': () => $localize`:@@coursRuntimeTableBuildAEntourer:V / F`,
  'table-build-vide': () =>
    $localize`:@@coursRuntimeTableBuildVide:Aucune ligne à bâtir\u00a0: le plan ne porte aucune échéance`,
  'sheet-consigne': () =>
    $localize`:@@coursRuntimeSheetConsigne:Commencez par «\u00a0=\u00a0»\u00a0; séparez les arguments par «\u00a0;\u00a0»`,
  'sheet-coin': () => $localize`:@@coursRuntimeSheetCoin:Cellule`,
  'sheet-cellule': () => $localize`:@@coursRuntimeSheetCellule:Cellule`,
  'sheet-recopier': () => $localize`:@@coursRuntimeSheetRecopier:Recopier vers le bas`,
  'sheet-recopier-droite': () =>
    $localize`:@@coursRuntimeSheetRecopierDroite:Recopier vers la droite`,
  'sheet-recopie-impossible': () =>
    $localize`:@@coursRuntimeSheetRecopieImpossible:Aucune cellule dessous`,
  'sheet-recopie-impossible-droite': () =>
    $localize`:@@coursRuntimeSheetRecopieImpossibleDroite:Aucune cellule à droite`,
  'sheet-recopie-cible-imposee': () =>
    $localize`:@@coursRuntimeSheetRecopieCibleImposee:Cellule voisine imposée\u00a0: recopie arrêtée`,
  'sheet-recopie-cible-juste': () =>
    $localize`:@@coursRuntimeSheetRecopieCibleJuste:Cellule voisine déjà juste\u00a0: recopie arrêtée`,
  'sheet-recopie-cible-non-notee': () =>
    $localize`:@@coursRuntimeSheetRecopieCibleNonNotee:Cellule voisine non demandée\u00a0: recopie arrêtée`,
  'sheet-recopie-source': () =>
    $localize`:@@coursRuntimeSheetRecopieSource:Choisissez une cellule qui contient votre formule`,
  'sheet-cellule-fautive': () =>
    $localize`:@@coursRuntimeSheetCelluleFautive:Formule refusée par le tableur`,
  'sheet-erreurs': () => $localize`:@@coursRuntimeSheetErreurs:Formules à revoir\u00a0:`,
  'sheet-aucune-formule': () =>
    $localize`:@@coursRuntimeSheetAucuneFormule:Écrivez au moins une formule avant de valider`,
  'sheet-progression': () => $localize`:@@coursRuntimeSheetProgression:Formules écrites\u00a0:`,
  'sheet-vide': () =>
    $localize`:@@coursRuntimeSheetVide:Aucune cellule à remplir\u00a0: le plan ne porte aucune ligne`,
  'cardsort-consigne': () =>
    $localize`:@@coursRuntimeCardsortConsigne:Glissez chaque carte dans sa catégorie, ou choisissez la carte, puis la catégorie.`,
  'cardsort-consigne-papier': () =>
    $localize`:@@coursRuntimeCardsortConsignePapier:Cochez la catégorie de chaque carte.`,
  'cardsort-pioche': () => $localize`:@@coursRuntimeCardsortPioche:Cartes à trier`,
  'cardsort-destination': () =>
    $localize`:@@coursRuntimeCardsortDestination:Catégorie de destination`,
  'cardsort-deplacer': () => $localize`:@@coursRuntimeCardsortDeplacer:Déplacer la carte`,
  'cardsort-selection': () => $localize`:@@coursRuntimeCardsortSelection:Carte choisie\u00a0:`,
  'cardsort-relachee': () =>
    $localize`:@@coursRuntimeCardsortRelachee:Carte relâchée\u00a0: aucune carte n’est choisie`,
  'cardsort-deplacee': () => $localize`:@@coursRuntimeCardsortDeplacee:déplacée vers`,
  'cardsort-aucune-carte': () =>
    $localize`:@@coursRuntimeCardsortAucuneCarte:Choisissez d’abord une carte à déplacer`,
  'cardsort-hors-cible': () =>
    $localize`:@@coursRuntimeCardsortHorsCible:Dépôt hors d’une catégorie\u00a0: la carte est revenue à sa place`,
  'cardsort-incomplet': () =>
    $localize`:@@coursRuntimeCardsortIncomplet:Placez chaque carte dans une catégorie avant de valider`,
  'cardsort-progression': () => $localize`:@@coursRuntimeCardsortProgression:Cartes placées\u00a0:`,
  'cardsort-vide': () =>
    $localize`:@@coursRuntimeCardsortVide:Aucune carte à trier\u00a0: le plan ne porte aucune carte`,
  'escape-consigne': () =>
    $localize`:@@coursRuntimeEscapeConsigne:Chaque réponse juste ouvre l’énigme suivante`,
  'escape-consigne-papier': () =>
    $localize`:@@coursRuntimeEscapeConsignePapier:Répondez à chaque question sur votre copie, en rédigeant vos calculs`,
  'escape-progression': () => $localize`:@@coursRuntimeEscapeProgression:Énigmes résolues\u00a0:`,
  'escape-minuteur': () =>
    $localize`:@@coursRuntimeEscapeMinuteur:Temps passé sur cette énigme\u00a0:`,
  'escape-minuteur-annonce': () => $localize`:@@coursRuntimeEscapeMinuteurAnnonce:annoncées`,
  'escape-echu': () => $localize`:@@coursRuntimeEscapeEchu:Temps écoulé, vous pouvez continuer`,
  'escape-vide': () => $localize`:@@coursRuntimeEscapeVide:Aucune énigme dans ce parcours`,
  'escape-etat-resolue': () => $localize`:@@coursRuntimeEscapeEtatResolue:Résolue`,
  'escape-etat-ouverte': () => $localize`:@@coursRuntimeEscapeEtatOuverte:Ouverte`,
  'escape-etat-verrouillee': () => $localize`:@@coursRuntimeEscapeEtatVerrouillee:Verrouillée`,
  'escape-verrouillee': () =>
    $localize`:@@coursRuntimeEscapeVerrouillee:Verrouillée\u00a0: l’énigme précédente l’ouvrira`,
  'escape-fragment': () => $localize`:@@coursRuntimeEscapeFragment:Fragment du code obtenu\u00a0:`,
  'escape-reponse': () => $localize`:@@coursRuntimeEscapeReponse:Votre réponse`,
  'escape-repondre': () => $localize`:@@coursRuntimeEscapeRepondre:Proposer cette réponse`,
  'escape-reponse-vide': () =>
    $localize`:@@coursRuntimeEscapeReponseVide:Écrivez une réponse avant de la proposer`,
  'escape-a-chercher': () =>
    $localize`:@@coursRuntimeEscapeAChercher:Pas encore\u00a0: relisez l’énoncé`,
  'escape-indice': () => $localize`:@@coursRuntimeEscapeIndice:Demander un indice`,
  'escape-indice-attente': () =>
    $localize`:@@coursRuntimeEscapeIndiceAttente:L’indice s’ouvre dans`,
  'escape-secondes': () => $localize`:@@coursRuntimeEscapeSecondes:secondes`,
  'escape-indice-pris': () => $localize`:@@coursRuntimeEscapeIndicePris:Indice ouvert`,
  'escape-indice-donne': () => $localize`:@@coursRuntimeEscapeIndiceDonne:Indice\u00a0:`,
  'escape-debloquee': () =>
    $localize`:@@coursRuntimeEscapeDebloquee:Énigme suivante déverrouillée\u00a0:`,
  'escape-termine': () =>
    $localize`:@@coursRuntimeEscapeTermine:Toutes les énigmes sont résolues, le code est reconstitué\u00a0:`,
  'escape-incomplet': () =>
    $localize`:@@coursRuntimeEscapeIncomplet:Parcours terminé sans tous les fragments, le code reste incomplet\u00a0:`,
  'escape-code': () => $localize`:@@coursRuntimeEscapeCode:Code final\u00a0:`,
  'spaced-consigne': () =>
    $localize`:@@coursRuntimeSpacedConsigne:Quelques questions sur ce que vous avez travaillé plus tôt.`,
  'spaced-progression': () => $localize`:@@coursRuntimeSpacedProgression:Question`,
  'spaced-origine': () => $localize`:@@coursRuntimeSpacedOrigine:Vu en`,
  'spaced-boite': () => $localize`:@@coursRuntimeSpacedBoite:Boîte`,
  'spaced-vide': () => $localize`:@@coursRuntimeSpacedVide:Rien à revoir pour l’instant`,
  'spaced-erreur': () =>
    $localize`:@@coursRuntimeSpacedErreur:Questions non reçues\u00a0: réessayez`,
  'spaced-termine': () =>
    $localize`:@@coursRuntimeSpacedTermine:Révision terminée\u00a0: vos réponses sont parties`,
  'spaced-diagnostics': () => $localize`:@@coursRuntimeSpacedDiagnostics:Confusions visées\u00a0:`,
  'verdict-juste': () => $localize`:@@coursRuntimeVerdictJuste:Juste`,
  'verdict-juste-au-second': () =>
    $localize`:@@coursRuntimeVerdictJusteAuSecond:Juste au second essai`,
  reessayer: () => $localize`:@@coursRuntimeReessayer:Réessayer`,
  'verdict-a-revoir': () => $localize`:@@coursRuntimeVerdictARevoir:À revoir`,
  'verdict-score': () => $localize`:@@coursRuntimeVerdictScore:Score\u00a0:`,
  'verdict-ne-sait-pas': () =>
    $localize`:@@coursRuntimeVerdictNeSaitPas:Vous avez répondu «\u00a0Je ne sais pas\u00a0».`,
  'sheet-verdict': () => $localize`:@@coursRuntimeSheetVerdict:Cellules justes\u00a0:`,
  'cardsort-verdict': () => $localize`:@@coursRuntimeCardsortVerdict:Cartes bien placées\u00a0:`,
  'cardsort-correction': () =>
    $localize`:@@coursRuntimeCardsortCorrection:Correction du classement`,
  'table-build-verdict': () => $localize`:@@coursRuntimeTableBuildVerdict:Lignes justes\u00a0:`,
  'table-build-synthese': () => $localize`:@@coursRuntimeTableBuildSynthese:Synthèse`,
  'cardsort-chrono': () => $localize`:@@coursRuntimeCardsortChrono:Temps restant\u00a0:`,
  'cardsort-chrono-echu': () =>
    $localize`:@@coursRuntimeCardsortChronoEchu:Le temps est écoulé\u00a0: vous pouvez encore envoyer`,
  'escape-tentatives-restantes': () =>
    $localize`:@@coursRuntimeEscapeTentativesRestantes:Tentatives restantes\u00a0:`,
  'escape-tentatives-epuisees': () =>
    $localize`:@@coursRuntimeEscapeTentativesEpuisees:Tentatives épuisées\u00a0: énigme suivante, sans fragment`,
  'escape-tentatives-epuisees-derniere': () =>
    $localize`:@@coursRuntimeEscapeTentativesEpuiseesDerniere:Tentatives épuisées, sans fragment`,
  'challenge-attente-revelation': () =>
    $localize`:@@coursRuntimeChallengeAttenteRevelation:Les pistes fausses seront signalées à la révélation`,
  'reponses-closes': () =>
    $localize`:@@coursRuntimeReponsesCloses:Correction révélée\u00a0: les réponses sont closes`,
  'deja-repondu': () =>
    $localize`:@@coursRuntimeDejaRepondu:Réponse déjà enregistrée\u00a0: voici votre verdict`,
  'ecran-non-servi': () =>
    $localize`:@@coursRuntimeEcranNonServi:Cet écran n’est pas encore ouvert`,
  apercu: () =>
    $localize`:@@coursRuntimeApercu:Aperçu\u00a0: les réponses s’envoient pendant la séance`,
  'ecran-verrouille': () => $localize`:@@coursRuntimeEcranVerrouille:Disponible pendant la séance`,
  'video-sous-titres': () => $localize`:@@coursRuntimeVideoSousTitres:Sous-titres`,
  'video-transcription': () => $localize`:@@coursRuntimeVideoTranscription:Transcription`,
  'spaced-carte-maitrise': () =>
    $localize`:@@coursRuntimeSpacedCarteMaitrise:Carte de maîtrise par concept`,
  'spaced-non-vus': () => $localize`:@@coursRuntimeSpacedNonVus:Non vus`,
  'pulse-masque': () =>
    $localize`:@@coursRuntimePulseMasque:Comptes affichés à partir de ${SEUIL_D_ANONYMAT}:seuil: réponses`,
  'production-vide': () =>
    $localize`:@@coursRuntimeProductionVide:Saisissez au moins une valeur ou choisissez «\u00a0Je ne sais pas\u00a0»`,
  'production-renvoyer': () =>
    $localize`:@@coursRuntimeProductionRenvoyer:Renvoyer les cases corrigées`,
  'brouillon-restaure': () => $localize`:@@coursRuntimeBrouillonRestaure:Brouillon restauré`,
  'plot-voir-donnees': () => $localize`:@@coursRuntimePlotVoirDonnees:Voir les données`,
  'tentatives-reseau': () =>
    $localize`:@@coursRuntimeTentativesReseau:Tentative non envoyée\u00a0: proposez-la de nouveau`,
  'evaluation-reseau': () =>
    $localize`:@@coursRuntimeEvaluationReseau:Calcul non reçu\u00a0: réglez de nouveau la machine`,
  'feuille-reseau': () =>
    $localize`:@@coursRuntimeFeuilleReseau:Calcul non reçu\u00a0: validez de nouveau la cellule`,
  'story-source-visuel': () => $localize`:@@coursRuntimeStorySourceVisuel:Source du visuel`,
  'story-source-media': () => $localize`:@@coursRuntimeStorySourceMedia:Source du média`,
  'duree-minutes': () => $localize`:@@coursRuntimeDureeMinutes:min`,
  'regime-ouvert': () => $localize`:@@coursRuntimeRegimeOuvert:Régime ouvert`,
  'regime-focus': () => $localize`:@@coursRuntimeRegimeFocus:Régime concentré`,
  'regime-examen': () => $localize`:@@coursRuntimeRegimeExamen:Régime d’examen`,
};

export function texte(cle: string): string {
  return Object.hasOwn(LIBELLES, cle) ? LIBELLES[cle]() : cle;
}
