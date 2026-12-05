/* Espaces insécables de la typographie française. Sans elles, un « ? » ou un
   guillemet fermant part SEUL à la ligne dès que le texte se replie — c'est
   arrivé sur les cartes du menu de grammaire. Les textes des banques restent
   écrits avec des espaces ordinaires : on les pose ici, à l'affichage. */
export function insecables(texte: string): string {
  return texte
    .replace(/ ([?!;])/g, ' $1')
    .replace(/ ([:»])/g, ' $1')
    .replace(/« /g, '« ');
}

/** « 1 leçon », « 3 leçons » : un nombre et son nom accordé. En français, zéro
    reste au singulier. Ne vaut que pour les pluriels en « s ». */
export function accorder(nombre: number, nom: string): string {
  return `${nombre} ${nom}${nombre > 1 ? 's' : ''}`;
}
