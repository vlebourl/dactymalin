import { MOTS_COMMUNS, MOTS_PROPRES } from './grammaire-noms';

/* Exercices « Trouve tous les… » : un plateau de cases, dont l’enfant doit
   trouver toutes celles d’une sorte. Seule la MAJUSCULE initiale distingue
   les deux sortes — une lettre majuscule d’une minuscule, un nom propre d’un
   nom commun.
   Décisions de Vincent (10 décembre 2026) : chaque case est jugée dès
   l’appui, et le plateau dit combien il en reste à trouver ; une série compte
   dix plateaux, cinq pour chaque sorte à chercher, sans choix préalable. */

export type SortePlateau = 'lettres' | 'noms';
export type Casse = 'majuscule' | 'minuscule';

export const CASES_PAR_PLATEAU = 12;
export const PLATEAUX_PAR_SERIE = 10;

/* Écartées : les lettres dont la majuscule ne diffère de la minuscule que par
   la taille (c, k, o, p, s, u, v, w, x, z), illisibles sur une case isolée, et
   le couple i / l, dont « I » et « l » se confondent. */
export const LETTRES_DU_PLATEAU: readonly string[] = [...'abdefghjmnqrty'];

/* Le même mot, nom propre et nom commun : il ne reste que la majuscule. */
export const NOMS_A_DEUX_CASSES: readonly string[] = [
  'rose', 'olive', 'pierre', 'marguerite', 'violette', 'clémentine',
];

export const LIBELLES: Record<SortePlateau, Record<Casse, {
  /** « toutes les », puis la sorte : la consigne met la sorte en évidence. */
  toutes: string;
  sorte: string;
  /** « une minuscule » : ce qu’est une case de cette sorte. */
  une: string;
}>> = {
  lettres: {
    majuscule: { toutes: 'toutes les', sorte: 'majuscules', une: 'une majuscule' },
    minuscule: { toutes: 'toutes les', sorte: 'minuscules', une: 'une minuscule' },
  },
  noms: {
    majuscule: { toutes: 'tous les', sorte: 'noms propres', une: 'un nom propre' },
    minuscule: { toutes: 'tous les', sorte: 'noms communs', une: 'un nom commun' },
  },
};

export function casse(texte: string): Casse {
  return texte[0] !== texte[0].toLowerCase() ? 'majuscule' : 'minuscule';
}

const majuscule = (texte: string) => texte[0].toUpperCase() + texte.slice(1);

function melanger<T>(elements: readonly T[], alea: () => number): T[] {
  const copie = [...elements];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

/* Un plateau : des couples (la même case dans les deux casses), puis des cases
   seules. Aucune case n’y figure deux fois dans la même casse, et chaque casse
   garde au moins quatre cases : quelle que soit la sorte cherchée, il y a de
   quoi trouver et de quoi se tromper. */
export function tirerPlateau(sorte: SortePlateau, alea: () => number = Math.random): string[] {
  const lettres = sorte === 'lettres';
  const couples = melanger(lettres ? LETTRES_DU_PLATEAU : NOMS_A_DEUX_CASSES, alea)
    .slice(0, lettres ? 2 + Math.floor(alea() * 2) : 1);
  const seules = CASES_PAR_PLATEAU - 2 * couples.length;
  const mini = Math.max(1, 4 - couples.length);
  const enMajuscule = mini + Math.floor(alea() * (seules - 2 * mini + 1));
  const pris = new Set(couples);
  const libres = (source: readonly string[]) =>
    melanger(source.filter((mot) => !pris.has(mot.toLowerCase())), alea);
  const hautes = libres(lettres ? LETTRES_DU_PLATEAU : MOTS_PROPRES).slice(0, enMajuscule);
  for (const mot of hautes) pris.add(mot.toLowerCase());
  const basses = libres(lettres ? LETTRES_DU_PLATEAU : MOTS_COMMUNS).slice(0, seules - enMajuscule);
  return melanger(
    [...couples.flatMap((mot) => [mot, majuscule(mot)]), ...hautes.map(majuscule), ...basses],
    alea,
  );
}

/* Ce qu’il faut chercher à chaque plateau de la série : autant de fois l’une
   que l’autre casse, dans un ordre tiré au hasard. */
export function tirerCibles(alea: () => number = Math.random): Casse[] {
  const moitie = PLATEAUX_PAR_SERIE / 2;
  return melanger(
    Array.from({ length: PLATEAUX_PAR_SERIE }, (_, i): Casse => (i < moitie ? 'majuscule' : 'minuscule')),
    alea,
  );
}

export type Plateau = {
  cases: readonly string[];
  cible: Casse;
  /** Indices des cases trouvées, puis de celles touchées à tort. */
  trouvees: readonly number[];
  ratees: readonly number[];
};

export function nouveauPlateau(sorte: SortePlateau, cible: Casse, alea?: () => number): Plateau {
  return { cases: tirerPlateau(sorte, alea), cible, trouvees: [], ratees: [] };
}

export function resteATrouver(plateau: Plateau): number {
  return plateau.cases.filter((c) => casse(c) === plateau.cible).length - plateau.trouvees.length;
}

/* Une case déjà jugée ne compte pas deux fois, et un plateau fini ne bouge plus. */
export function toucher(plateau: Plateau, index: number): Plateau {
  if (resteATrouver(plateau) === 0) return plateau;
  if (plateau.trouvees.includes(index) || plateau.ratees.includes(index)) return plateau;
  return casse(plateau.cases[index]) === plateau.cible
    ? { ...plateau, trouvees: [...plateau.trouvees, index] }
    : { ...plateau, ratees: [...plateau.ratees, index] };
}
