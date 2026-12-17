/* Paliers des exercices « Pour commencer » : où en est l'enfant, mémorisé dans
   sa sauvegarde et partagé entre ses appareils.
   Décision de Vincent (16 décembre 2026) : l'enfant commence au palier 1, le
   plus facile ; 9 sur 10 du premier coup sur une série le fait passer au
   suivant. On ne redescend jamais : une mauvaise série se rejoue au même
   palier (Dunne et al. 2014 : critère de 9/10 par bloc mêlé). */

import { PALIERS_TAILLE } from './grammaire-taille';

export type IdExercicePalier = 'grand_petit' | 'avant_apres';
export const EXERCICES_A_PALIERS: readonly IdExercicePalier[] = ['grand_petit', 'avant_apres'];

/** Le dernier palier de chaque exercice. « Le grand ou le petit ? » en a six
    depuis le 17 décembre 2026 (deux, trois puis quatre formes). */
export const PALIER_MAX: Record<IdExercicePalier, number> = { grand_petit: PALIERS_TAILLE.length, avant_apres: 4 };
export const CRITERE_DE_PASSAGE = 9;

export type PaliersGrammaire = Partial<Record<IdExercicePalier, number>>;

export const palierDe = (paliers: PaliersGrammaire | undefined, id: IdExercicePalier): number =>
  paliers?.[id] ?? 1;

/** Le palier après une série : un de plus si le critère est atteint. */
export function palierApres(id: IdExercicePalier, palier: number, justesDuPremierCoup: number): number {
  return justesDuPremierCoup >= CRITERE_DE_PASSAGE ? Math.min(PALIER_MAX[id], palier + 1) : palier;
}

const palierValide = (id: IdExercicePalier, v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= PALIER_MAX[id];

/** Garde de lecture : un palier illisible est oublié, jamais un motif de crash. */
export function paliersValides(brut: unknown): PaliersGrammaire {
  if (!brut || typeof brut !== 'object' || Array.isArray(brut)) return {};
  const o = brut as Record<string, unknown>;
  const sortie: PaliersGrammaire = {};
  for (const id of EXERCICES_A_PALIERS) if (palierValide(id, o[id])) sortie[id] = o[id];
  return sortie;
}

/** Contrôle strict de `estIntact` : un exercice inconnu (futur) est toléré. */
export function paliersIntacts(brut: unknown): boolean {
  if (!brut || typeof brut !== 'object' || Array.isArray(brut)) return false;
  const o = brut as Record<string, unknown>;
  return EXERCICES_A_PALIERS.every((id) => o[id] === undefined || palierValide(id, o[id]));
}

/** Deux appareils : le palier le plus avancé gagne, exercice par exercice. */
export function fusionnerPaliers(a: PaliersGrammaire | undefined, b: PaliersGrammaire | undefined): PaliersGrammaire {
  const sortie: PaliersGrammaire = {};
  for (const id of EXERCICES_A_PALIERS) {
    const valeurs = [a?.[id], b?.[id]].filter((v): v is number => v !== undefined);
    if (valeurs.length) sortie[id] = Math.max(...valeurs);
  }
  return sortie;
}
