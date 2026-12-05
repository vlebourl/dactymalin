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
