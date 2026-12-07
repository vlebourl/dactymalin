import { useState } from 'react';
import { assemblerTuiles, melanger, type Question } from '../core/grammaire-banque';
import { IndicesGrammaire } from './IndicesGrammaire';
import u from '../ui/ui.module.css';
import v from './vues.module.css';

export function TuilesGrammaire({
  question,
  terminee,
  juste,
  onValider,
}: {
  question: Extract<Question, { tuiles: readonly string[] }>;
  terminee: boolean;
  juste: boolean;
  onValider: (reponse: string) => void;
}) {
  const [tuiles] = useState(() => (question.ordonnees ? [...question.tuiles] : melanger(question.tuiles)));
  const [ordre, setOrdre] = useState<number[]>([]);
  const selection = ordre.map((index) => tuiles[index]);
  const complete = ordre.length === question.longueur;
  const texte = assemblerTuiles(selection);

  return (
    <>
      <div role="group" aria-label="Ta réponse" className={v.reponseTuiles}>
        {/* `aria-live` : la phrase se compose tuile après tuile, et un lecteur
            d'écran doit l'entendre grandir. */}
        <p className={terminee || texte ? undefined : v.reponseVide} aria-live="polite">
          {terminee
            ? <>{!juste && 'Correction · '}<IndicesGrammaire juste={juste} texte={question.solution} {...question.indicesSolution} /></>
            : texte || 'Choisis les tuiles dans l’ordre.'}
        </p>
      </div>
      <div role="group" aria-label="Tuiles disponibles" className={v.choixGrammaire}>
        {tuiles.map((tuile, index) => (
          <button
            key={index}
            className={`${u.bouton} ${v.tuileGrammaire} ${ordre.includes(index) ? v.tuileUtilisee : ''}`}
            disabled={terminee || complete || ordre.includes(index)}
            onClick={() => setOrdre([...ordre, index])}
          >
            {tuile}
          </button>
        ))}
      </div>
      {/* « Effacer » reprend la DERNIÈRE tuile posée : sans lui, un doigt qui
          glisse obligeait l'enfant à valider une réponse qu'il savait fausse
          (décision du 5 décembre 2026). */}
      <div className={v.actionsTuiles}>
        <button
          className={u.bouton}
          disabled={ordre.length === 0 || terminee}
          onClick={() => setOrdre(ordre.slice(0, -1))}
        >
          Effacer
        </button>
        <button
          className={`${u.bouton} ${u.primaire}`}
          disabled={ordre.length === 0 || terminee}
          onClick={() => onValider(texte)}
        >
          Valider
        </button>
      </div>
    </>
  );
}
