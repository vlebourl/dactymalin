import { useState } from 'react';
import { EXERCICES_GRAMMAIRE, type IdExercice } from '../core/grammaire';
import { insecables } from '../ui/typo';
import { amorcerLaVoix } from '../ui/voix';
import v from './vues.module.css';
import u from '../ui/ui.module.css';

const THEMES: readonly { titre: string; exercices: readonly IdExercice[] }[] = [
  /* Les notions d'avant la grammaire (16 décembre 2026) : comparer deux
     tailles, situer dans une suite, puis la grande et la petite lettre. */
  { titre: 'Pour commencer', exercices: ['grand_petit', 'avant_apres', 'majuscule_minuscule'] },
  { titre: 'Passé, présent ou futur ?', exercices: ['temps'] },
  { titre: 'Affirmatif ou négatif ?', exercices: ['forme', 'negation'] },
  { titre: 'Les noms', exercices: ['trouve_lettres', 'trouve_noms', 'propre_commun', 'nombre', 'changement'] },
];

export function MenuGrammaire({
  depuis,
  onChoix,
  changerDeMode,
}: {
  /** L'exercice que l'enfant vient de quitter, s'il y en a un. */
  depuis?: IdExercice | null;
  onChoix: (id: IdExercice) => void;
  changerDeMode: () => void;
}) {
  const disponibles = EXERCICES_GRAMMAIRE;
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
              onClick={() => {
                /* Dans le geste : la consigne sera dite hors de tout clic. */
                amorcerLaVoix();
                onChoix(exercice.id);
              }}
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
