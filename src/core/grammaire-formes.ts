/* Les formes des exercices « Pour commencer » (grand / petit, avant / après).
   Chacune a un nom avec son article, pour la consigne écrite ET dite : le
   serveur ne lit que des phrases connues d'avance (`consignes.ts`).
   Leurs couleurs ne sont ni rouge ni vert : ces deux-là disent un verdict
   dans la grammaire (`tokens.css`). */

export type IdForme = 'trait' | 'rond' | 'carre' | 'triangle' | 'etoile' | 'coeur';

export const FORMES: Record<IdForme, { nom: string }> = {
  trait: { nom: 'le trait' },
  rond: { nom: 'le rond' },
  carre: { nom: 'le carré' },
  triangle: { nom: 'le triangle' },
  etoile: { nom: 'l’étoile' },
  coeur: { nom: 'le cœur' },
};

export const IDS_FORMES = Object.keys(FORMES) as IdForme[];

export const COULEURS: readonly string[] = ['#2f5d9a', '#6a4c93', '#b2712f', '#2d8079', '#b88a12', '#33413f'];

export function melanger<T>(elements: readonly T[], alea: () => number): T[] {
  const copie = [...elements];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

/** Dix éléments, moitié l'un moitié l'autre, dans un ordre tiré au hasard. */
export function moitieMoitie<T>(a: T, b: T, alea: () => number, n = 10): T[] {
  return melanger(Array.from({ length: n }, (_, i) => (i < n / 2 ? a : b)), alea);
}

export const choisir = <T>(elements: readonly T[], alea: () => number): T =>
  elements[Math.floor(alea() * elements.length)];
