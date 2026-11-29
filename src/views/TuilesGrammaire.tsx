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
  const [tuiles] = useState(() => melanger(question.tuiles));
  const [ordre, setOrdre] = useState<number[]>([]);
  const selection = ordre.map((index) => tuiles[index]);
  const complete = ordre.length === question.longueur;
  const texte = assemblerTuiles(selection, complete && question.enonce.endsWith('.'));

  return (
    <>
      <div role="group" aria-label="Ta réponse" className={v.reponseTuiles}>
        <p>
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
      <button
        className={`${u.bouton} ${u.primaire}`}
        disabled={ordre.length === 0 || terminee}
        onClick={() => onValider(texte)}
      >
        Valider
      </button>
    </>
  );
}
