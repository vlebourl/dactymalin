import { tirerPhrase, type Categorie, type Niveau, type PhraseGrammaire } from './grammaire-temps';

export type { Categorie, Niveau, PhraseGrammaire };

/* Exercices du mode grammaire : le menu les liste tels quels. Ajouter un
   exercice = une entrée ici (et son id dans IdExercice). */
export type IdExercice = 'temps' | 'forme' | 'negation' | 'grand_petit' | 'avant_apres' | 'majuscule_minuscule' | 'trouve_lettres' | 'trouve_noms' | 'propre_commun' | 'nombre' | 'changement';
export const EXERCICES_GRAMMAIRE: readonly { id: IdExercice; titre: string; consigne: string }[] = [
  { id: 'temps', titre: 'Passé, présent ou futur ?', consigne: 'Trouve le temps de la phrase.' },
  { id: 'forme', titre: 'Affirmative ou négative ?', consigne: 'Trouve la forme de la phrase.' },
  { id: 'negation', titre: 'Mets la phrase à la forme négative', consigne: 'Assemble les mots.' },
  { id: 'grand_petit', titre: 'Le grand ou le petit ?', consigne: 'Deux formes : touche celle qu’on te demande.' },
  { id: 'avant_apres', titre: 'Avant ou après ?', consigne: 'Une rangée : touche ce qui vient avant ou après.' },
  { id: 'majuscule_minuscule', titre: 'La majuscule ou la minuscule ?', consigne: 'Deux lettres : touche celle qu’on te demande.' },
  { id: 'trouve_lettres', titre: 'Trouve les lettres', consigne: 'Majuscules ou minuscules : coche-les toutes.' },
  { id: 'trouve_noms', titre: 'Trouve les noms', consigne: 'Noms propres ou noms communs : coche-les tous.' },
  { id: 'propre_commun', titre: 'Nom propre ou nom commun ?', consigne: 'Classe le mot de la phrase.' },
  { id: 'nombre', titre: 'Singulier ou pluriel ?', consigne: 'Trouve le nombre du groupe.' },
  { id: 'changement', titre: 'Change le nombre', consigne: 'Passe du singulier au pluriel ou l’inverse.' },
];

export const PHRASES_PAR_SERIE = 10;

/* Niveaux de l'exercice « temps », cochés au début. */
export const NIVEAUX: readonly { id: Niveau; libelle: string; exemple: string }[] = [
  { id: 'marqueurs', libelle: 'Marqueurs de temps', exemple: 'Hier, Léa a mangé une pomme.' },
  { id: 'imparfait', libelle: 'Imparfait', exemple: 'Léa mangeait une pomme.' },
  { id: 'passe_compose', libelle: 'Passé composé', exemple: 'Léa a mangé une pomme.' },
];

/* Une phrase déjà vue dans la série est retirée, quelques fois au plus : la
   banque est assez large pour que cela suffise presque toujours, et garder un
   doublon vaut mieux que bloquer l'enfant. */
export function phraseSuivante(
  dejaVues: Set<string>,
  niveaux: readonly Niveau[],
  alea: () => number = Math.random,
): PhraseGrammaire {
  let p = tirerPhrase(niveaux, alea);
  for (let essai = 0; essai < 5 && dejaVues.has(p.phrase); essai++) p = tirerPhrase(niveaux, alea);
  dejaVues.add(p.phrase);
  return p;
}

export type Serie = {
  faites: number;
  justes: number;
  courante: PhraseGrammaire | null;
  reponse: Categorie | null;
};

/* Une réponse déjà donnée verrouille la phrase : le double-clic ne compte pas deux fois. */
export function repondre(serie: Serie, choix: Categorie): Serie {
  if (serie.reponse !== null || !serie.courante) return serie;
  return {
    ...serie,
    reponse: choix,
    faites: serie.faites + 1,
    justes: serie.justes + (choix === serie.courante.categorie ? 1 : 0),
  };
}

export function serieFinie(serie: Serie): boolean {
  return serie.faites >= PHRASES_PAR_SERIE;
}
