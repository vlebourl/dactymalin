import { useState } from 'react';
import { EXERCICES_GRAMMAIRE, type IdExercice } from '../core/grammaire';
import { insecables } from '../ui/typo';
import v from './vues.module.css';
import u from '../ui/ui.module.css';

const THEMES: readonly { titre: string; exercices: readonly IdExercice[] }[] = [
  { titre: 'Passé, présent ou futur ?', exercices: ['temps'] },
  { titre: 'Affirmatif ou négatif ?', exercices: ['forme', 'negation'] },
  { titre: 'Singulier ou pluriel ?', exercices: ['nombre', 'changement'] },
];

export function MenuGrammaire({
  tempsDisponible,
  onChoix,
  changerDeMode,
}: {
  tempsDisponible: boolean;
  onChoix: (id: IdExercice) => void;
  changerDeMode: () => void;
}) {
  const [theme, setTheme] = useState<(typeof THEMES)[number] | null>(null);
  const disponibles = EXERCICES_GRAMMAIRE.filter(({ id }) => id !== 'temps' || tempsDisponible);
  return (
    <div className={v.ecran}>
      <div className={`${v.centre} ${v.centreGrammaire}`}>
        <h1 className={v.titre}>{insecables(theme ? 'Quel exercice ?' : 'Quel thème ?')}</h1>
        <div className={v.menuGrammaire}>
          {theme ? disponibles.filter(({ id }) => theme.exercices.includes(id)).map((exercice) => (
            <button
              key={exercice.id}
              className={`${u.bouton} ${v.carteGrammaire}`}
              onClick={() => onChoix(exercice.id)}
            >
              <strong>{insecables(exercice.titre)}</strong>
              <span>{insecables(exercice.consigne)}</span>
            </button>
          )) : THEMES.map((option) => {
            const exercices = disponibles.filter(({ id }) => option.exercices.includes(id));
            if (exercices.length === 0) return null;
            return (
              <button
                key={option.titre}
                className={`${u.bouton} ${v.carteGrammaire}`}
                onClick={() => exercices.length === 1 ? onChoix(exercices[0].id) : setTheme(option)}
              >
                <strong>{insecables(option.titre)}</strong>
              </button>
            );
          })}
        </div>
        {theme && <button className={u.bouton} onClick={() => setTheme(null)}>Autre thème</button>}
        <button className={u.bouton} onClick={changerDeMode}>
          Changer de mode
        </button>
      </div>
    </div>
  );
}
