import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { PHRASES_PAR_SERIE } from '../core/grammaire';
import { Coche, Croix } from '../ui/Icones';
import u from '../ui/ui.module.css';
import v from './vues.module.css';

/** Ce qu'une réponse est devenue une fois la question jouée. */
export type EtatChoix = 'juste' | 'rate' | 'autre';

/**
 * Une réponse à choisir, et son retour une fois la question jouée : la bonne
 * porte une coche, celle que l'enfant a choisie à tort une croix, les autres
 * s'effacent. Le même retour dans tous les exercices à choix — avant, seul
 * l'exercice sur les temps disait laquelle était la bonne.
 */
export function BoutonChoix({
  etat,
  children,
  ...reste
}: { etat?: EtatChoix; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...reste}
      className={[
        u.bouton,
        u.geant,
        etat === 'juste' ? v.choixJuste : '',
        etat === 'rate' ? v.choixRate : '',
        etat === 'autre' ? v.choixAutre : '',
      ].join(' ')}
      data-juste={etat === 'juste' ? 'oui' : undefined}
    >
      {etat === 'juste' && <Coche />}
      {etat === 'rate' && <Croix />}
      {/* Le dessin est muet pour un lecteur d'écran : les mots le remplacent. */}
      {etat === 'juste' && <span className={v.pourLecteur}>Bonne réponse : </span>}
      {etat === 'rate' && <span className={v.pourLecteur}>Ta réponse : </span>}
      {children}
    </button>
  );
}

/** Fin de série : le score, puis où aller. « Encore » reste le geste principal. */
export function FinDeSerie({
  justes,
  encore,
  autreExercice,
  changerDeMode,
}: {
  justes: number;
  encore: () => void;
  autreExercice: () => void;
  changerDeMode: () => void;
}) {
  return (
    <>
      <div className={v.finSerie}>
        <h1 className={v.titrePetit}>Série terminée</h1>
        <p className={v.phraseGrammaire}>
          {justes} / {PHRASES_PAR_SERIE}
        </p>
        <p className={v.sousTitre}>{justes > 1 ? 'bonnes réponses' : 'bonne réponse'}</p>
      </div>
      <button className={[u.bouton, u.primaire, u.geant].join(' ')} onClick={encore}>
        Encore
      </button>
      <button className={u.bouton} onClick={autreExercice}>
        Autre exercice
      </button>
      <button className={u.bouton} onClick={changerDeMode}>
        Changer de mode
      </button>
    </>
  );
}
