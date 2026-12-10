import { useState } from 'react';
import {
  casse, LIBELLES, nouveauPlateau, PLATEAUX_PAR_SERIE, resteATrouver, toucher,
  type Casse, type Plateau, type SortePlateau,
} from '../core/grammaire-plateau';
import { useApp } from '../state';
import { FinDeSerie } from './PiecesGrammaire';
import { Coche, Croix } from '../ui/Icones';
import { sonItem } from '../ui/son';
import { insecables } from '../ui/typo';
import u from '../ui/ui.module.css';
import v from './vues.module.css';

const AUTRE: Record<Casse, Casse> = { majuscule: 'minuscule', minuscule: 'majuscule' };

/* « Trouve tous les… » : un plateau de cases, chacune jugée dès l'appui. Le
   parent choisit d'abord la sorte à chercher ; la série compte ensuite les
   plateaux finis sans erreur. */
export function VGrammairePlateau({
  sorte,
  autreExercice,
  changerDeMode,
}: {
  sorte: SortePlateau;
  autreExercice: () => void;
  changerDeMode: () => void;
}) {
  const app = useApp();
  const [cible, setCible] = useState<Casse>('majuscule');
  const [plateau, setPlateau] = useState<Plateau | null>(null);
  const [numero, setNumero] = useState(1);
  const [sansErreur, setSansErreur] = useState(0);
  /* La dernière case touchée à tort : c'est d'elle que parle le retour. */
  const [derniereRatee, setDerniereRatee] = useState<number | null>(null);

  const ouvrir = (n: number) => {
    setNumero(n);
    setDerniereRatee(null);
    setPlateau(n > PLATEAUX_PAR_SERIE ? null : nouveauPlateau(sorte, cible));
  };

  if (!plateau && numero === 1) {
    return (
      <div className={v.ecran}>
        <div className={`${v.centre} ${v.centreGrammaire}`}>
          <h1 className={v.titre}>{insecables('Que cherche-t-on ?')}</h1>
          <div className={v.niveauxGrammaire} role="radiogroup" aria-label="Ce que l’enfant cherche">
            {(['majuscule', 'minuscule'] as const).map((c) => (
              <label key={c} className={`${v.niveauGrammaire} ${v.choixUnique}`}>
                <input type="radio" name="cible" checked={cible === c} onChange={() => setCible(c)} />
                <span>
                  <strong>{LIBELLES[sorte][c].choix}</strong>
                  <br />
                  <span>{LIBELLES[sorte][c].exemple}</span>
                </span>
              </label>
            ))}
          </div>
          <button className={[u.bouton, u.primaire, u.geant].join(' ')} onClick={() => ouvrir(1)}>
            Commencer
          </button>
          <button className={u.bouton} onClick={autreExercice}>Autre exercice</button>
        </div>
      </div>
    );
  }

  if (!plateau) {
    return (
      <div className={v.ecran}>
        <div className={`${v.centre} ${v.centreGrammaire}`}>
          <FinDeSerie
            justes={sansErreur}
            sur={PLATEAUX_PAR_SERIE}
            quoi={['plateau sans erreur', 'plateaux sans erreur']}
            encore={() => {
              setSansErreur(0);
              ouvrir(1);
            }}
            autreExercice={autreExercice}
            changerDeMode={changerDeMode}
          />
        </div>
      </div>
    );
  }

  const libelle = LIBELLES[sorte][cible];
  const reste = resteATrouver(plateau);
  const fini = reste === 0;
  const erreurs = plateau.ratees.length;

  const appuyer = (index: number) => {
    const suite = toucher(plateau, index);
    if (suite === plateau) return;
    setPlateau(suite);
    if (suite.ratees.length > erreurs) {
      setDerniereRatee(index);
      return;
    }
    setDerniereRatee(null);
    if (resteATrouver(suite) === 0) {
      if (erreurs === 0) setSansErreur(sansErreur + 1);
      sonItem(app.reglages.sons);
    }
  };

  const retour = fini
    ? erreurs === 0
      ? 'Bravo ! Tout est trouvé, sans erreur.'
      : `Tout est trouvé, avec ${erreurs} ${erreurs > 1 ? 'erreurs' : 'erreur'}.`
    : derniereRatee !== null
      ? `« ${plateau.cases[derniereRatee]} » est ${LIBELLES[sorte][AUTRE[cible]].une}.`
      : '';

  return (
    <div className={v.ecran}>
      <div className={`${v.centre} ${v.centreGrammaire}`}>
        <p className={v.sousTitre}>Plateau {numero} sur {PLATEAUX_PAR_SERIE}</p>
        <h1 className={v.titrePetit}>Trouve {libelle.toutes}.</h1>
        <p className={v.restePlateau} data-reste={reste}>
          {fini ? 'Tout est trouvé' : `Encore ${reste} à trouver`}
        </p>
        <div
          role="group"
          aria-label="Plateau"
          className={`${v.plateauGrammaire} ${sorte === 'lettres' ? v.plateauLettres : v.plateauNoms}`}
        >
          {plateau.cases.map((texte, index) => {
            const trouvee = plateau.trouvees.includes(index);
            const ratee = plateau.ratees.includes(index);
            return (
              <button
                key={index}
                className={[
                  v.casePlateau,
                  trouvee ? v.caseTrouvee : '',
                  ratee ? v.caseRatee : '',
                  fini && !trouvee && !ratee ? v.caseEteinte : '',
                ].join(' ')}
                /* Une case jugée ne se rejoue pas, mais reste lisible : `disabled`
                   l'aurait grisée et sortie du parcours au clavier. */
                aria-disabled={trouvee || ratee || fini}
                data-casse={casse(texte)}
                data-etat={trouvee ? 'trouvee' : ratee ? 'ratee' : undefined}
                onClick={() => appuyer(index)}
              >
                {texte}
                {(trouvee || ratee) && (
                  <span className={v.pastillePlateau}>
                    {trouvee ? <Coche taille={15} /> : <Croix taille={15} />}
                  </span>
                )}
                {trouvee && <span className={v.pourLecteur}> : trouvé</span>}
                {ratee && <span className={v.pourLecteur}> : ce n’est pas {libelle.une}</span>}
              </button>
            );
          })}
        </div>
        <p className={v.retourGrammaire} role="status">{insecables(retour)}</p>
        {/* Place réservée et focus à l'arrivée : voir VGrammaire. */}
        <div className={v.suiteGrammaire}>
          {fini && (
            <button
              className={`${u.bouton} ${u.primaire} ${u.geant}`}
              autoFocus
              onClick={() => ouvrir(numero + 1)}
            >
              Suivant
            </button>
          )}
        </div>
        <button className={u.bouton} onClick={autreExercice}>Autre exercice</button>
      </div>
    </div>
  );
}
