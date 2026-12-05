/* L’exercice sur les temps demande une clé d’API. Les exercices en banque
   restent disponibles si le serveur répond « non » ou ne répond pas. */
export async function grammaireDisponible(): Promise<boolean> {
  try {
    const r = await fetch('/api/grammaire/etat', { signal: AbortSignal.timeout(5_000) });
    if (!r.ok) return false;
    return ((await r.json()) as { disponible?: boolean }).disponible === true;
  } catch {
    return false;
  }
}

/* Exercices du mode grammaire : le menu les liste tels quels. Ajouter un
   exercice = une entrée ici (et son id dans IdExercice). */
export type IdExercice = 'temps' | 'forme' | 'negation' | 'propre_commun' | 'nombre' | 'changement';
export const EXERCICES_GRAMMAIRE: readonly { id: IdExercice; titre: string; consigne: string }[] = [
  { id: 'temps', titre: 'Passé, présent ou futur ?', consigne: 'Trouve le temps de la phrase.' },
  { id: 'forme', titre: 'Affirmative ou négative ?', consigne: 'Trouve la forme de la phrase.' },
  { id: 'negation', titre: 'Mets la phrase à la forme négative', consigne: 'Assemble les mots.' },
  { id: 'propre_commun', titre: 'Nom propre ou nom commun ?', consigne: 'Classe le mot de la phrase.' },
  { id: 'nombre', titre: 'Singulier ou pluriel ?', consigne: 'Trouve le nombre du groupe.' },
  { id: 'changement', titre: 'Change le nombre', consigne: 'Passe du singulier au pluriel ou l’inverse.' },
];

export type Categorie = 'passe' | 'present' | 'futur';
export type PhraseGrammaire = { phrase: string; categorie: Categorie; indices?: readonly string[] };

export const PHRASES_PAR_SERIE = 10;
export const DELAI_SUIVANTE_MS = 2200;

/* Niveaux de l'exercice « temps », cochés au début (même liste que le serveur). */
export type Niveau = 'marqueurs' | 'imparfait' | 'passe_compose';
export const NIVEAUX: readonly { id: Niveau; libelle: string; exemple: string }[] = [
  { id: 'marqueurs', libelle: 'Marqueurs de temps', exemple: 'Hier, Léa a mangé une pomme.' },
  { id: 'imparfait', libelle: 'Imparfait', exemple: 'Léa mangeait une pomme.' },
  { id: 'passe_compose', libelle: 'Passé composé', exemple: 'Léa a mangé une pomme.' },
];

async function demander(niveaux: readonly Niveau[]): Promise<PhraseGrammaire | null> {
  try {
    const r = await fetch(`/api/grammaire/phrase?niveaux=${niveaux.join(',')}`, {
      signal: AbortSignal.timeout(20_000),
    });
    if (!r.ok) return null;
    const p = (await r.json()) as Partial<PhraseGrammaire>;
    if (typeof p.phrase !== 'string' || !['passe', 'present', 'futur'].includes(p.categorie ?? '')) {
      return null;
    }
    const indices = Array.isArray(p.indices)
      ? p.indices.filter((indice) => typeof indice === 'string')
      : undefined;
    return { ...p, ...(p.indices !== undefined ? { indices } : {}) } as PhraseGrammaire;
  } catch {
    return null;
  }
}

/* Une phrase déjà vue dans la série est redemandée une fois ; si le serveur
   persiste, on la garde plutôt que de bloquer l'enfant. */
export async function phraseSuivante(
  dejaVues: Set<string>,
  niveaux: readonly Niveau[],
): Promise<PhraseGrammaire | null> {
  let p = await demander(niveaux);
  if (p && dejaVues.has(p.phrase)) p = await demander(niveaux);
  if (p) dejaVues.add(p.phrase);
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
