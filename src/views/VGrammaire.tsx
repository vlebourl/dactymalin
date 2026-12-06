import { IndicesGrammaire } from './IndicesGrammaire';
import { useRef, useState } from 'react';
import {
  NIVEAUX,
  PHRASES_PAR_SERIE,
  phraseSuivante,
  repondre,
  serieFinie,
  type Categorie,
  type Niveau,
  type Serie,
} from '../core/grammaire';
import { useApp } from '../state';
import { sonItem } from '../ui/son';
import { insecables } from '../ui/typo';
import { BoutonChoix, FinDeSerie } from './PiecesGrammaire';
import u from '../ui/ui.module.css';
import v from './vues.module.css';

const CHOIX: { categorie: Categorie; libelle: string }[] = [
  { categorie: 'passe', libelle: 'Passé' },
  { categorie: 'present', libelle: 'Présent' },
  { categorie: 'futur', libelle: 'Futur' },
];
const libelle = (c: Categorie) => CHOIX.find((x) => x.categorie === c)!.libelle;

const SERIE_VIDE: Serie = { faites: 0, justes: 0, courante: null, reponse: null };

export function VGrammaire({
  changerDeMode,
  autreExercice,
}: {
  changerDeMode: () => void;
  autreExercice: () => void;
}) {
  const app = useApp();
  const [serie, setSerie] = useState<Serie>(SERIE_VIDE);
  /* Niveaux cochés ; la série démarre sur « Commencer ». */
  const [niveaux, setNiveaux] = useState<Niveau[]>(NIVEAUX.map((n) => n.id));
  const [demarre, setDemarre] = useState(false);
  const vues = useRef(new Set<string>());

  const afficherSuivante = (repart: Serie) =>
    setSerie({ ...repart, courante: phraseSuivante(vues.current, niveaux), reponse: null });

  const courante = serie.courante;

  const avancer = (s: Serie) => {
    if (serieFinie(s)) setSerie({ ...s, courante: null, reponse: null });
    else afficherSuivante(s);
  };

  const choisir = (choix: Categorie) => {
    const apres = repondre(serie, choix);
    if (apres === serie) return;
    setSerie(apres);
    if (choix === serie.courante!.categorie) sonItem(app.reglages.sons);
  };

  const encore = () => {
    setSerie(SERIE_VIDE);
    afficherSuivante(SERIE_VIDE);
  };

  const commencer = () => {
    setDemarre(true);
    afficherSuivante(SERIE_VIDE);
  };
  const basculer = (id: Niveau) =>
    setNiveaux((n) => (n.includes(id) ? n.filter((x) => x !== id) : [...n, id]));

  if (!demarre) {
    return (
      <div className={v.ecran}>
        <div className={v.centre}>
          <h1 className={v.titre}>{insecables('Quels niveaux ?')}</h1>
          <div className={v.niveauxGrammaire}>
            {NIVEAUX.map((n) => (
              <label key={n.id} className={v.niveauGrammaire}>
                <input
                  type="checkbox"
                  checked={niveaux.includes(n.id)}
                  onChange={() => basculer(n.id)}
                />
                <span>
                  <strong>{n.libelle}</strong>
                  <br />
                  <span>{n.exemple}</span>
                </span>
              </label>
            ))}
          </div>
          <button
            className={[u.bouton, u.primaire, u.geant].join(' ')}
            disabled={niveaux.length === 0}
            onClick={commencer}
          >
            Commencer
          </button>
          <button className={u.bouton} onClick={autreExercice}>
            Autre exercice
          </button>
        </div>
      </div>
    );
  }

  if (!courante) {
    if (!serieFinie(serie)) return null;
    return (
      <div className={v.ecran}>
        <div className={v.centre}>
          <FinDeSerie
            justes={serie.justes}
            encore={encore}
            autreExercice={autreExercice}
            changerDeMode={changerDeMode}
          />
        </div>
      </div>
    );
  }

  const juste = serie.reponse === courante.categorie;
  return (
    <div className={v.ecran}>
      <div className={v.centre}>
        <p className={v.sousTitre}>
          Question {serie.faites + (serie.reponse ? 0 : 1)} sur {PHRASES_PAR_SERIE}
        </p>
        <p className={v.phraseGrammaire} data-enonce>
          {serie.reponse
            ? <IndicesGrammaire juste={juste} texte={courante.phrase} indices={courante.indices} />
            : courante.phrase}
        </p>
        <div className={v.choixGrammaire}>
          {CHOIX.map(({ categorie, libelle: l }) => {
            return (
              <BoutonChoix
                key={categorie}
                etat={
                  !serie.reponse
                    ? undefined
                    : categorie === courante.categorie
                      ? 'juste'
                      : serie.reponse === categorie
                        ? 'rate'
                        : 'autre'
                }
                aria-pressed={serie.reponse === categorie}
                onClick={() => choisir(categorie)}
              >
                {l}
              </BoutonChoix>
            );
          })}
        </div>
        <p className={v.retourGrammaire} role="status">
          {serie.reponse
            ? insecables(juste ? 'Bravo !' : `C'était : ${libelle(courante.categorie)}`)
            : ''}
        </p>
        {/* La place de « Suivant » est réservée : sans elle, toute la colonne
            remontait à chaque erreur, et le bouton apparaissait là où se
            trouvait « Autre exercice » l'instant d'avant. Il prend le focus à
            son arrivée — au clavier, Entrée suffit pour continuer.
            Juste ou faux, c'est l'ENFANT qui passe à la suite : la question
            ne part plus toute seule pendant qu'il relit les indices. */}
        <div className={v.suiteGrammaire}>
          {serie.reponse && (
            <button
              className={[u.bouton, u.primaire, u.geant].join(' ')}
              autoFocus
              onClick={() => avancer(serie)}
            >
              Suivant
            </button>
          )}
        </div>
        {/* Sortir en cours de série, comme dans les autres exercices : sans ce
            bouton, l'enfant restait enfermé jusqu'à la dixième phrase. */}
        <button className={u.bouton} onClick={autreExercice}>
          Autre exercice
        </button>
      </div>
    </div>
  );
}
