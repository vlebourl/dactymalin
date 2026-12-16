import { choisir, COULEURS, FORMES, IDS_FORMES, melanger, moitieMoitie, type IdForme } from './grammaire-formes';

/* « Avant ou après ? » : une rangée de formes, lue de gauche à droite. La
   consigne désigne une forme de la rangée et demande ce qui vient juste avant
   ou juste après elle.
   Décision de Vincent (16 décembre 2026) : la place dans une suite, pas
   l'ordre dans le temps.
   Fondé sur la littérature (rapport de recherche du 16 décembre 2026) :
   « avant » est mieux compris que « après », chez tous les enfants et chez
   les enfants autistes (Overweg et al. 2018 ; Blything et al. 2015) ; on
   commence donc par « avant » seul, sur des suites courtes, avant « après »
   puis le mélange ; la suite s'allonge en dernier (la mémoire de travail
   pèse). */

export type Sens = 'avant' | 'apres';
export const ESSAIS_PAR_SERIE = 10;

export const PALIERS_SUITE: readonly { longueur: number; sens: readonly Sens[] }[] = [
  { longueur: 3, sens: ['avant'] },
  { longueur: 3, sens: ['apres'] },
  { longueur: 3, sens: ['avant', 'apres'] },
  { longueur: 5, sens: ['avant', 'apres'] },
];

const MOT: Record<Sens, string> = { avant: 'avant', apres: 'après' };
export const consigneSuite = (sens: Sens, forme: IdForme) =>
  `Touche ce qui vient juste ${MOT[sens]} ${FORMES[forme].nom}.`;

/** Toutes les consignes possibles : le serveur ne lit que celles-là. */
export const CONSIGNES_SUITE: readonly string[] = (['avant', 'apres'] as const).flatMap((sens) =>
  IDS_FORMES.map((forme) => consigneSuite(sens, forme)),
);

export type Element = { forme: IdForme; couleur: string };
export type EssaiSuite = {
  elements: readonly Element[];
  sens: Sens;
  /** La forme que la consigne nomme. */
  repere: number;
  ratees: readonly number[];
  trouvee: number | null;
};

export const bonneReponse = (essai: EssaiSuite) => essai.repere + (essai.sens === 'avant' ? -1 : 1);

export function tirerSerieSuite(palier: number, alea: () => number = Math.random): EssaiSuite[] {
  const { longueur, sens: sensPossibles } = PALIERS_SUITE[Math.min(PALIERS_SUITE.length, Math.max(1, palier)) - 1];
  const sens = sensPossibles.length === 1
    ? Array<Sens>(ESSAIS_PAR_SERIE).fill(sensPossibles[0])
    : moitieMoitie<Sens>('avant', 'apres', alea, ESSAIS_PAR_SERIE);
  return sens.map((s) => {
    const elements = melanger(IDS_FORMES, alea)
      .slice(0, longueur)
      .map((forme) => ({ forme, couleur: choisir(COULEURS, alea) }));
    /* Le repère a toujours un voisin du bon côté ; sa place varie, et la bonne
       réponse avec elle : ni « toujours à gauche » ni « toujours au milieu ». */
    const premier = s === 'avant' ? 1 : 0;
    const repere = premier + Math.floor(alea() * (longueur - 1));
    return { elements, sens: s, repere, ratees: [], trouvee: null };
  });
}

/* Toucher le repère lui-même est une erreur comme une autre : c'est la plus
   probable, et la vue dit alors que c'est la forme nommée, pas sa voisine. */
export function toucherSuite(essai: EssaiSuite, index: number): EssaiSuite {
  if (essai.trouvee !== null || essai.ratees.includes(index)) return essai;
  return index === bonneReponse(essai)
    ? { ...essai, trouvee: index }
    : { ...essai, ratees: [...essai.ratees, index] };
}
