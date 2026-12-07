import { useState } from 'react';
import { PHRASES_PAR_SERIE } from '../core/grammaire';
import { BANQUES, tirerSerie } from '../core/grammaire-banque';
import { useApp } from '../state';
import { IndicesGrammaire } from './IndicesGrammaire';
import { BoutonChoix, FinDeSerie } from './PiecesGrammaire';
import { TuilesGrammaire } from './TuilesGrammaire';
import { sonItem } from '../ui/son';
import { insecables } from '../ui/typo';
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

  const question = serie.questions[position];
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
            <h1 className={v.titrePetit}>{insecables(question.consigne)}</h1>
            <p className={v.phraseGrammaire} data-enonce>
              {reponse !== null
                ? <IndicesGrammaire juste={juste} texte={question.enonce} indices={question.indices} marques={question.marques} />
                : question.cible
                  /* Le mot à classer se perdait dans la phrase : il est désigné
                     dès l'énoncé, sans couleur de verdict. */
                  ? <IndicesGrammaire neutre texte={question.enonce} indices={[question.cible]} />
                  : question.enonce}
            </p>
            {'choix' in question ? (
              <div className={v.choixGrammaire}>
                {question.choix.map((choix) => (
                  <BoutonChoix
                    key={choix}
                    etat={
                      reponse === null
                        ? undefined
                        : choix === question.solution
                          ? 'juste'
                          : choix === reponse
                            ? 'rate'
                            : 'autre'
                    }
                    disabled={reponse !== null}
                    onClick={() => valider(choix)}
                  >
                    {choix}
                  </BoutonChoix>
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
              {reponse !== null &&
                insecables(
                  juste
                    ? question.solution === 'Affirmative'
                      ? `Bravo ! ${question.indice}`
                      : 'Bravo !'
                    : 'choix' in question
                      ? `${question.solution}. ${question.indice}`
                      : question.indice,
                )}
            </p>
            {/* Place réservée et focus à l'arrivée : voir VGrammaire. */}
            <div className={v.suiteGrammaire}>
              {reponse !== null && (
                <button className={`${u.bouton} ${u.primaire} ${u.geant}`} autoFocus onClick={suivant}>
                  Suivant
                </button>
              )}
            </div>
            <button className={u.bouton} onClick={autreExercice}>Autre exercice</button>
          </>
        ) : (
          <FinDeSerie
            justes={score}
            encore={encore}
            autreExercice={autreExercice}
            changerDeMode={changerDeMode}
          />
        )}
      </div>
    </div>
  );
}
