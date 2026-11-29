import { EXERCICES_GRAMMAIRE, type IdExercice } from '../core/grammaire';
import v from './vues.module.css';
import u from '../ui/ui.module.css';

/* Le repère data-vue vient de `repereVue` (FournisseurApp) : ne pas le poser ici.
   Un bouton par exercice de EXERCICES_GRAMMAIRE : seuls les exercices jouables
   figurent ici. */
export function MenuGrammaire({
  tempsDisponible,
  onChoix,
  changerDeMode,
}: {
  tempsDisponible: boolean;
  onChoix: (id: IdExercice) => void;
  changerDeMode: () => void;
}) {
  return (
    <div className={v.ecran}>
      <div className={`${v.centre} ${v.centreGrammaire}`}>
        <h1 className={v.titre}>Quel exercice ?</h1>
        <div className={v.menuGrammaire}>
          {EXERCICES_GRAMMAIRE.filter((e) => e.id !== 'temps' || tempsDisponible).map((e) => (
            <button
              key={e.id}
              className={`${u.bouton} ${v.carteGrammaire}`}
              onClick={() => onChoix(e.id)}
            >
              <strong>{e.titre}</strong>
              <span>{e.consigne}</span>
            </button>
          ))}
        </div>
        <button className={u.bouton} onClick={changerDeMode}>
          Changer de mode
        </button>
      </div>
    </div>
  );
}
