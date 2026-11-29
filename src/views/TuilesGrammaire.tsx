import { useState } from 'react';
import { assemblerTuiles, melanger, type Question } from '../core/grammaire-banque';
import u from '../ui/ui.module.css';
import v from './vues.module.css';

export function TuilesGrammaire({
  question,
  terminee,
  onValider,
}: {
  question: Extract<Question, { tuiles: readonly string[] }>;
  terminee: boolean;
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
        <p className={v.phraseGrammaire}>{texte || 'Choisis les tuiles dans l’ordre.'}</p>
        <div className={v.choixGrammaire}>
          {ordre.map((index) => (
            <button
              key={index}
              className={u.bouton}
              aria-label={`Retirer ${tuiles[index]}`}
              disabled={terminee}
              onClick={() => setOrdre(ordre.filter((i) => i !== index))}
            >
              {tuiles[index]} <span aria-hidden="true">×</span>
            </button>
          ))}
        </div>
      </div>
      <div role="group" aria-label="Tuiles disponibles" className={v.choixGrammaire}>
        {tuiles.map((tuile, index) => (
          <button
            key={index}
            className={u.bouton}
            disabled={terminee || complete || ordre.includes(index)}
            onClick={() => setOrdre([...ordre, index])}
          >
            {tuile}
          </button>
        ))}
      </div>
      <button
        className={`${u.bouton} ${u.primaire}`}
        disabled={!complete || terminee}
        onClick={() => onValider(texte)}
      >
        Valider
      </button>
    </>
  );
}
