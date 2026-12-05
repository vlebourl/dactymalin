import { useState } from 'react';
import { EXERCICES_GRAMMAIRE, type IdExercice } from '../core/grammaire';
import { insecables } from '../ui/typo';
import v from './vues.module.css';
import u from '../ui/ui.module.css';

const THEMES: readonly { titre: string; exercices: readonly IdExercice[] }[] = [
  { titre: 'Passé, présent ou futur ?', exercices: ['temps'] },
  { titre: 'Affirmatif ou négatif ?', exercices: ['forme', 'negation'] },
  { titre: 'Les noms', exercices: ['propre_commun', 'nombre', 'changement'] },
];

export function MenuGrammaire({
  tempsDisponible,
  depuis,
  onChoix,
  changerDeMode,
}: {
  tempsDisponible: boolean;
  /** L'exercice que l'enfant vient de quitter, s'il y en a un. */
  depuis?: IdExercice | null;
  onChoix: (id: IdExercice) => void;
  changerDeMode: () => void;
}) {
  const disponibles = EXERCICES_GRAMMAIRE.filter(({ id }) => id !== 'temps' || tempsDisponible);
  /* « Autre exercice » ramène à la liste d'où l'enfant est parti, pas deux
     écrans plus haut : il choisit l'exercice voisin en un geste. Un thème à un
     seul exercice n'a pas de liste — on revient alors aux thèmes. */
  const [theme, setTheme] = useState<(typeof THEMES)[number] | null>(() => {
    const quitte = depuis && THEMES.find((t) => t.exercices.includes(depuis));
    if (!quitte) return null;
    return disponibles.filter(({ id }) => quitte.exercices.includes(id)).length > 1 ? quitte : null;
  });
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
