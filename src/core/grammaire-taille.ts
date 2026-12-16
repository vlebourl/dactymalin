import { choisir, COULEURS, IDS_FORMES, melanger, moitieMoitie, type IdForme } from './grammaire-formes';

/* « Le grand ou le petit ? » : deux fois la même forme, de la même couleur,
   côte à côte ; seule la taille change. La consigne dit lequel toucher.
   Fondé sur la littérature (rapport de recherche du 16 décembre 2026) :
   - la différence de taille est d'abord énorme, puis s'estompe de palier en
     palier : l'aide est dans l'image même (Schreibman 1975) ;
   - « grand » et « petit » sont mêlés dès le début, cinq et cinq par série
     (Dunne et al. 2014 ; Grow et al. 2011) ;
   - la place du grand ne suit pas la consigne : un biais de côté ne paie pas ;
   - après une erreur, le même essai revient avec l'écart du premier palier. */

export type Taille = 'grand' | 'petit';
export const ESSAIS_PAR_SERIE = 10;

/** Combien de fois le grand est plus grand que le petit, palier par palier. */
export const RAPPORTS: readonly number[] = [4, 2.5, 1.7, 1.35];
export const rapportDu = (palier: number) => RAPPORTS[Math.min(RAPPORTS.length, Math.max(1, palier)) - 1];

export const CONSIGNE_TAILLE: Record<Taille, string> = {
  grand: 'Touche le grand.',
  petit: 'Touche le petit.',
};

export type EssaiTaille = {
  forme: IdForme;
  couleur: string;
  cible: Taille;
  /** De gauche à droite. */
  tailles: readonly [Taille, Taille];
  /** Taille du grand, en fraction de la case (varie un peu d'un essai à l'autre). */
  echelleDuGrand: number;
  rapport: number;
  ratees: readonly number[];
  trouvee: number | null;
};

export function tirerSerieTaille(palier: number, alea: () => number = Math.random): EssaiTaille[] {
  const cibles = moitieMoitie<Taille>('grand', 'petit', alea, ESSAIS_PAR_SERIE);
  const grandAGauche = moitieMoitie(true, false, alea, ESSAIS_PAR_SERIE);
  /* Toutes les formes passent avant qu'une ne revienne : des exemples variés
     apprennent la relation plutôt qu'une image (Dunne et al. 2014). */
  const formes: IdForme[] = [];
  while (formes.length < ESSAIS_PAR_SERIE) {
    const lot = melanger(IDS_FORMES, alea);
    if (formes.length && lot[0] === formes.at(-1)) lot.push(lot.shift()!);
    formes.push(...lot);
  }
  return cibles.map((cible, i) => ({
    forme: formes[i],
    couleur: choisir(COULEURS, alea),
    cible,
    tailles: grandAGauche[i] ? ['grand', 'petit'] : ['petit', 'grand'],
    echelleDuGrand: 0.78 + alea() * 0.17,
    rapport: rapportDu(palier),
    ratees: [],
    trouvee: null,
  }));
}

export const echelleDe = (essai: EssaiTaille, taille: Taille) =>
  taille === 'grand' ? essai.echelleDuGrand : essai.echelleDuGrand / essai.rapport;

/* Une erreur : la case ratée reste marquée, et l'écart revient au plus grand
   pour aider à trouver la bonne. Une case déjà jugée ne compte pas deux fois. */
export function toucherTaille(essai: EssaiTaille, index: number): EssaiTaille {
  if (essai.trouvee !== null || essai.ratees.includes(index)) return essai;
  return essai.tailles[index] === essai.cible
    ? { ...essai, trouvee: index }
    : { ...essai, ratees: [...essai.ratees, index], rapport: Math.max(essai.rapport, RAPPORTS[0]) };
}
