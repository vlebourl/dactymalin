import { useEffect, useRef, useState } from 'react';
import { DELAI_SUIVANTE_MS, PHRASES_PAR_SERIE } from '../core/grammaire';
import { BANQUES, tirerSerie } from '../core/grammaire-banque';
import { useApp } from '../state';
import { IndicesGrammaire } from './IndicesGrammaire';
import { TuilesGrammaire } from './TuilesGrammaire';
import { sonItem } from '../ui/son';
import u from '../ui/ui.module.css';
import v from './vues.module.css';

export function VGrammaireBanque({
  exercice,
  autreExercice,
  changerDeMode,
}: {
  exercice: keyof typeof BANQUES;
  autreExercice: () => void;
  changerDeMode: () => void;
}) {
  const app = useApp();
  const banque = BANQUES[exercice];
  const [serie, setSerie] = useState(() => tirerSerie(banque));
  const [position, setPosition] = useState(0);
  const [score, setScore] = useState(0);
  const [reponse, setReponse] = useState<string | null>(null);
  const minuteur = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(minuteur.current), []);

  const question = serie.questions[position];
  const choixUnique = question && 'choix' in question;
  const texteCorrection = choixUnique ? question.enonce : question?.solution;
  const juste = question && reponse === question.solution;
  const suivant = () => {
    setReponse(null);
    setPosition(position + 1);
  };
  const valider = (choix: string) => {
    if (reponse !== null) return;
    setReponse(choix);
    if (choix === question.solution) {
      setScore(score + 1);
      sonItem(app.reglages.sons);
      minuteur.current = window.setTimeout(suivant, DELAI_SUIVANTE_MS);
    }
  };

  const encore = () => {
    setSerie(tirerSerie(banque, serie.vues));
    setPosition(0);
    setScore(0);
  };

  return (
    <div className={v.ecran}>
      <div className={`${v.centre} ${v.centreGrammaire}`}>
        {question ? (
          <>
            <p className={v.sousTitre}>Question {position + 1} sur {PHRASES_PAR_SERIE}</p>
            <h1 className={v.titrePetit}>{question.consigne}</h1>
            <p className={v.phraseGrammaire} data-enonce>
              {juste && choixUnique
                ? <IndicesGrammaire texte={question.enonce} indices={question.indices} marques={question.marques} />
                : question.enonce}
            </p>
            {'choix' in question ? (
              <div className={v.choixGrammaire}>
                {question.choix.map((choix) => (
                  <button
                    key={choix}
                    className={`${u.bouton} ${u.geant}`}
                    disabled={reponse !== null}
                    onClick={() => valider(choix)}
                  >
                    {choix}
                  </button>
                ))}
              </div>
            ) : (
              <TuilesGrammaire
                key={position}
                question={question}
                terminee={reponse !== null}
                juste={juste}
                onValider={valider}
              />
            )}
            <p className={v.retourGrammaire} role="status">
              {reponse !== null && (juste
                ? question.solution === 'Affirmative'
                  ? `Bravo ! ${question.indice}`
                  : 'Bravo !'
                : <>
                    {texteCorrection && <IndicesGrammaire texte={texteCorrection} indices={question.indices} marques={question.marques} />}
                    {choixUnique ? ` · ${question.solution}. ` : question.solution.endsWith('.') ? ' ' : '. '}
                    {question.indice}
                  </>)}
            </p>
            {reponse !== null && !juste && (
              <button className={`${u.bouton} ${u.primaire} ${u.geant}`} onClick={suivant}>
                Suivant
              </button>
            )}
            <button className={u.bouton} onClick={autreExercice}>Autre exercice</button>
          </>
        ) : (
          <>
            <p className={v.phraseGrammaire}>{score} / {PHRASES_PAR_SERIE}</p>
            <button className={`${u.bouton} ${u.primaire} ${u.geant}`} onClick={encore}>
              Encore
            </button>
            <button className={u.bouton} onClick={autreExercice}>Autre exercice</button>
            <button className={u.bouton} onClick={changerDeMode}>Changer de mode</button>
          </>
        )}
      </div>
    </div>
  );
}
