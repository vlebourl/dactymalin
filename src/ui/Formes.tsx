import type { IdForme } from '../core/grammaire-formes';

/* Les formes des exercices « Pour commencer », dessinées dans un carré de
   100. Elles reposent sur la même ligne de base, comme deux lettres : une
   différence de taille se lit alors d'un coup d'œil. Le trait ne grandit
   qu'en hauteur — c'est sa longueur qu'on compare, pas son épaisseur. */

const DESSINS: Record<Exclude<IdForme, 'trait'>, string> = {
  rond: 'M50 2a48 48 0 1 0 0.01 0Z',
  carre: 'M6 6h88v88H6Z',
  triangle: 'M50 4 97 96H3Z',
  etoile: 'M50 3 62 37h36L69 59l11 36-30-22-30 22 11-36L2 37h36Z',
  coeur: 'M50 94C20 70 3 52 3 31 3 15 15 4 29 4c9 0 16 5 21 12C55 9 62 4 71 4c14 0 26 11 26 27 0 21-17 39-47 63Z',
};

export function Forme({
  forme,
  couleur,
  echelle = 0.9,
}: {
  forme: IdForme;
  couleur: string;
  /** Fraction du carré occupée par la forme. */
  echelle?: number;
}) {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true" focusable="false">
      {forme === 'trait' ? (
        <rect x={43} y={100 - 100 * echelle} width={14} height={100 * echelle} rx={7} fill={couleur} />
      ) : (
        <g transform={`translate(50 100) scale(${echelle}) translate(-50 -100)`}>
          <path d={DESSINS[forme]} fill={couleur} />
        </g>
      )}
    </svg>
  );
}
