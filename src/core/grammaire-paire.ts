import type { Casse } from './grammaire-plateau';

/* Exercice « La majuscule ou la minuscule ? », plus facile que les plateaux :
   une seule lettre, montrée dans ses deux casses côte à côte, et une consigne
   qui dit laquelle toucher. L'enfant touche jusqu'à trouver la bonne, puis la
   paire suivante arrive d'elle-même.
   Décisions de Vincent (16 décembre 2026) : la majuscule n'est pas toujours à
   gauche ; les 26 lettres servent, y compris celles dont les deux casses ne
   diffèrent que par la taille (c / C, o / O…), puisque les deux formes se
   comparent côte à côte. */

export const LETTRES_DE_LA_PAIRE: readonly string[] = [...'abcdefghijklmnopqrstuvwxyz'];
export const PAIRES_PAR_SERIE = 10;

/** La consigne, écrite et dite (`consignes.ts`). */
export const CONSIGNE_CASSE: Record<Casse, string> = {
  majuscule: 'Touche la majuscule.',
  minuscule: 'Touche la minuscule.',
};

export type Paire = {
  /** Les deux cases, de gauche à droite : la même lettre dans les deux casses. */
  cases: readonly [string, string];
  cible: Casse;
  /** Indices touchés à tort, puis celui de la bonne case une fois touchée. */
  ratees: readonly number[];
  trouvee: number | null;
};

export function casseDe(lettre: string): Casse {
  return lettre !== lettre.toLowerCase() ? 'majuscule' : 'minuscule';
}

function melanger<T>(elements: readonly T[], alea: () => number): T[] {
  const copie = [...elements];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

const moitieMoitie = <T>(a: T, b: T, alea: () => number): T[] =>
  melanger(Array.from({ length: PAIRES_PAR_SERIE }, (_, i) => (i < PAIRES_PAR_SERIE / 2 ? a : b)), alea);

/* Une série : dix lettres différentes ; autant de fois chaque casse à
   toucher, et autant de fois la majuscule à gauche qu'à droite, les deux
   tirages étant indépendants — ni la consigne ni la place ne se devinent. */
export function tirerSerie(alea: () => number = Math.random): Paire[] {
  const lettres = melanger(LETTRES_DE_LA_PAIRE, alea).slice(0, PAIRES_PAR_SERIE);
  const cibles = moitieMoitie<Casse>('majuscule', 'minuscule', alea);
  const majusculeAGauche = moitieMoitie(true, false, alea);
  return lettres.map((lettre, i) => {
    const haute = lettre.toUpperCase();
    return {
      cases: majusculeAGauche[i] ? [haute, lettre] : [lettre, haute],
      cible: cibles[i],
      ratees: [],
      trouvee: null,
    };
  });
}

/* Une case déjà jugée ne compte pas deux fois, et une paire trouvée ne bouge plus. */
export function toucherPaire(paire: Paire, index: number): Paire {
  if (paire.trouvee !== null || paire.ratees.includes(index)) return paire;
  return casseDe(paire.cases[index]) === paire.cible
    ? { ...paire, trouvee: index }
    : { ...paire, ratees: [...paire.ratees, index] };
}

export const trouveeDuPremierCoup = (paire: Paire) => paire.trouvee !== null && paire.ratees.length === 0;
