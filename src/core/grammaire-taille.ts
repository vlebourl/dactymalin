import { choisir, COULEURS, IDS_FORMES, melanger, moitieMoitie, type IdForme } from './grammaire-formes';

/* « Le grand ou le petit ? » : deux, trois ou quatre fois la même forme, de la
   même couleur, côte à côte ; seule la taille change. La consigne dit laquelle
   toucher.
   Fondé sur la littérature (rapport de recherche du 16 décembre 2026) :
   - la différence de taille est d'abord énorme, puis s'estompe de palier en
     palier : l'aide est dans l'image même (Schreibman 1975) ;
   - toutes les tailles demandées sont mêlées dès le début de leur palier, en
     parts égales par série (Dunne et al. 2014 ; Grow et al. 2011) ;
   - la place de chaque taille ne suit pas la consigne : un biais de côté ne
     paie pas ;
   - après une erreur, le même essai revient avec l'écart le plus large de son
     nombre de formes.
   Décision de Vincent (17 décembre 2026) : six paliers, deux par nombre de
   formes. À trois formes : le petit, le moyen, le grand. À quatre : le petit,
   le moyen petit, le moyen grand, le grand. */

export type Taille = 'petit' | 'moyen petit' | 'moyen' | 'moyen grand' | 'grand';
export const ESSAIS_PAR_SERIE = 10;

/** Les tailles d'un essai, de la plus petite à la plus grande. */
export const TAILLES_PAR_NOMBRE: Record<2 | 3 | 4, readonly Taille[]> = {
  2: ['petit', 'grand'],
  3: ['petit', 'moyen', 'grand'],
  4: ['petit', 'moyen petit', 'moyen grand', 'grand'],
};

/** Palier par palier : combien de formes, et combien de fois chacune est plus
    grande que sa voisine plus petite. Les écarts restent visibles : à quatre
    formes, le plus petit tient encore dans un quart de case. */
export const PALIERS_TAILLE: readonly { nombre: 2 | 3 | 4; rapport: number }[] = [
  { nombre: 2, rapport: 4 },
  { nombre: 2, rapport: 2.5 },
  { nombre: 3, rapport: 2 },
  { nombre: 3, rapport: 1.6 },
  { nombre: 4, rapport: 1.6 },
  { nombre: 4, rapport: 1.35 },
];
export const palierTaille = (palier: number) =>
  PALIERS_TAILLE[Math.min(PALIERS_TAILLE.length, Math.max(1, palier)) - 1];

/** L'écart le plus large pour un nombre de formes : celui de son premier palier. */
export const rapportLePlusLarge = (nombre: 2 | 3 | 4) =>
  Math.max(...PALIERS_TAILLE.filter((p) => p.nombre === nombre).map((p) => p.rapport));

export const CONSIGNE_TAILLE: Record<Taille, string> = {
  petit: 'Touche le petit.',
  'moyen petit': 'Touche le moyen petit.',
  moyen: 'Touche le moyen.',
  'moyen grand': 'Touche le moyen grand.',
  grand: 'Touche le grand.',
};

export type EssaiTaille = {
  forme: IdForme;
  couleur: string;
  cible: Taille;
  /** De gauche à droite. */
  tailles: readonly Taille[];
  /** Taille du grand, en fraction de la case (varie un peu d'un essai à l'autre). */
  echelleDuGrand: number;
  /** Combien de fois chaque forme est plus grande que sa voisine plus petite. */
  rapport: number;
  ratees: readonly number[];
  trouvee: number | null;
};

/** Dix cibles en parts aussi égales que possible ; le reste est tiré au sort. */
function ciblesEquilibrees(tailles: readonly Taille[], alea: () => number): Taille[] {
  if (tailles.length === 2) return moitieMoitie(tailles[0], tailles[1], alea, ESSAIS_PAR_SERIE);
  const base = Math.floor(ESSAIS_PAR_SERIE / tailles.length);
  const cibles = tailles.flatMap((t) => Array<Taille>(base).fill(t));
  cibles.push(...melanger(tailles, alea).slice(0, ESSAIS_PAR_SERIE - cibles.length));
  return melanger(cibles, alea);
}

/** Un ordre de gauche à droite où la cible n'est pas à la même place qu'au
    coup d'avant : un biais de côté ne paie pas. */
function disposer(tailles: readonly Taille[], cible: Taille, placeAvant: number | null, alea: () => number) {
  let ordre = melanger(tailles, alea);
  if (tailles.length > 2 && ordre.indexOf(cible) === placeAvant) ordre = melanger(tailles, alea);
  return ordre;
}

export function tirerSerieTaille(palier: number, alea: () => number = Math.random): EssaiTaille[] {
  const { nombre, rapport } = palierTaille(palier);
  const tailles = TAILLES_PAR_NOMBRE[nombre];
  const cibles = ciblesEquilibrees(tailles, alea);
  const grandAGauche = moitieMoitie(true, false, alea, ESSAIS_PAR_SERIE);
  /* Toutes les formes passent avant qu'une ne revienne : des exemples variés
     apprennent la relation plutôt qu'une image (Dunne et al. 2014). */
  const formes: IdForme[] = [];
  while (formes.length < ESSAIS_PAR_SERIE) {
    const lot = melanger(IDS_FORMES, alea);
    if (formes.length && lot[0] === formes.at(-1)) lot.push(lot.shift()!);
    formes.push(...lot);
  }
  let placeAvant: number | null = null;
  return cibles.map((cible, i) => {
    /* À deux formes, la place du grand est elle-même équilibrée, cinq et cinq. */
    const ordre: readonly Taille[] = nombre === 2
      ? (grandAGauche[i] ? ['grand', 'petit'] : ['petit', 'grand'])
      : disposer(tailles, cible, placeAvant, alea);
    placeAvant = ordre.indexOf(cible);
    return {
      forme: formes[i],
      couleur: choisir(COULEURS, alea),
      cible,
      tailles: ordre,
      echelleDuGrand: 0.78 + alea() * 0.17,
      rapport,
      ratees: [],
      trouvee: null,
    };
  });
}

/** Le rang d'une taille parmi celles de l'essai, 0 pour la plus petite. */
const rangDe = (essai: EssaiTaille, taille: Taille) =>
  TAILLES_PAR_NOMBRE[essai.tailles.length as 2 | 3 | 4].indexOf(taille);

export const echelleDe = (essai: EssaiTaille, taille: Taille) =>
  essai.echelleDuGrand / essai.rapport ** (essai.tailles.length - 1 - rangDe(essai, taille));

/* Une erreur : la case ratée reste marquée, et l'écart revient au plus large
   pour aider à trouver la bonne. Une case déjà jugée ne compte pas deux fois. */
export function toucherTaille(essai: EssaiTaille, index: number): EssaiTaille {
  if (essai.trouvee !== null || essai.ratees.includes(index)) return essai;
  if (essai.tailles[index] === essai.cible) return { ...essai, trouvee: index };
  const plusLarge = rapportLePlusLarge(essai.tailles.length as 2 | 3 | 4);
  return { ...essai, ratees: [...essai.ratees, index], rapport: Math.max(essai.rapport, plusLarge) };
}
