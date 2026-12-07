import v from './vues.module.css';

export function IndicesGrammaire({
  texte,
  indices = [],
  marques,
  juste,
  neutre = false,
}: {
  texte: string;
  indices?: readonly string[];
  marques?: readonly string[];
  juste?: boolean;
  /** Avant la réponse : le mot est désigné, sans vert ni rouge. */
  neutre?: boolean;
}) {
  const classe = neutre ? v.cibleGrammaire : juste ? v.indiceGrammaire : `${v.indiceGrammaire} ${v.indiceGrammaireErreur}`;
  if (marques) {
    return texte.split(' ').map((mot, index) => {
      const marque = marques[index];
      return (
        <span key={index}>
          {index > 0 && ' '}
          {marque ? <>{mot.slice(0, -marque.length)}<mark className={classe}>{marque}</mark></> : mot}
        </span>
      );
    });
  }
  const termes = indices.filter(Boolean).map((indice) =>
    indice.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (indice.endsWith('’') ? '' : '(?![\\p{L}\\p{M}])'),
  );
  if (!termes.length) return texte;
  const motif = new RegExp(`((?<![\\p{L}\\p{M}])(?:${termes.join('|')}))`, 'iu');
  return texte.split(motif).map((partie, i) =>
    i % 2 ? <mark key={i} className={classe}>{partie}</mark> : partie,
  );
}
