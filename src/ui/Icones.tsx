/* Les pictogrammes DESSINÉS de l'app : un glyphe système (←, ✓, ✗) change de
   forme et de graisse d'un appareil à l'autre, et ne s'aligne pas sur le
   texte. Un seul trait, une seule épaisseur, la couleur du texte. */

const TRAIT = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.4,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

function Icone({ taille, children }: { taille: number | string; children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width={taille} height={taille} aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

/** La flèche de retour — la même que celle de « Quitter » dans la leçon. */
export function FlecheRetour({ taille = 20 }: { taille?: number | string }) {
  return (
    <Icone taille={taille}>
      <path d="M10.5 5.5 L4 12 L10.5 18.5 M4 12 H19.5" {...TRAIT} />
    </Icone>
  );
}

export function Coche({ taille = '1em' }: { taille?: number | string }) {
  return (
    <Icone taille={taille}>
      <path d="M4.5 12.5 L10 18 L19.5 6.5" {...TRAIT} strokeWidth={3} />
    </Icone>
  );
}

export function Croix({ taille = '1em' }: { taille?: number | string }) {
  return (
    <Icone taille={taille}>
      <path d="M6 6 L18 18 M18 6 L6 18" {...TRAIT} strokeWidth={3} />
    </Icone>
  );
}
