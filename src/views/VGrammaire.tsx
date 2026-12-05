import { IndicesGrammaire } from './IndicesGrammaire';
import { useEffect, useRef, useState } from 'react';
import {
  DELAI_SUIVANTE_MS,
  NIVEAUX,
  PHRASES_PAR_SERIE,
  phraseSuivante,
  repondre,
  serieFinie,
  type Categorie,
  type Niveau,
  type PhraseGrammaire,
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
  const [indisponible, setIndisponible] = useState(false);
  /* Niveaux cochés ; la série démarre sur « Commencer ». */
  const [niveaux, setNiveaux] = useState<Niveau[]>(NIVEAUX.map((n) => n.id));
  const [demarre, setDemarre] = useState(false);
  const vues = useRef(new Set<string>());
  /* Phrase d'après, demandée dès qu'une phrase s'affiche. */
  const suivante = useRef<Promise<PhraseGrammaire | null> | null>(null);
  const minuteur = useRef<number | undefined>(undefined);

  const demander = () => (suivante.current ??= phraseSuivante(vues.current, niveaux));

  /* Prend la phrase préchargée (ou la demande) et l'affiche. Le `.then` ne
     vide la réserve que si elle contient encore CETTE promesse : le double
     montage de StrictMode ne consomme ainsi qu'une phrase. */
  const afficherSuivante = (repart: Serie) => {
    const p = demander();
    void p.then((phrase) => {
      if (suivante.current === p) suivante.current = null;
      if (!phrase) return setIndisponible(true);
      setSerie({ ...repart, courante: phrase, reponse: null });
    });
  };

  useEffect(() => () => window.clearTimeout(minuteur.current), []);

  const courante = serie.courante;
  useEffect(() => {
    if (courante && serie.faites < PHRASES_PAR_SERIE - 1) void demander();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courante]);

  const avancer = (s: Serie) => {
    if (serieFinie(s)) setSerie({ ...s, courante: null, reponse: null });
    else afficherSuivante(s);
  };

  const choisir = (choix: Categorie) => {
    const apres = repondre(serie, choix);
    if (apres === serie) return;
    setSerie(apres);
    if (choix === serie.courante!.categorie) {
      sonItem(app.reglages.sons);
      minuteur.current = window.setTimeout(() => avancer(apres), DELAI_SUIVANTE_MS);
    }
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

  if (indisponible) {
    return (
      <div className={v.ecran}>
        <div className={v.centre}>
          <p className={v.sousTitre}>Les phrases ne sont pas disponibles pour le moment.</p>
          <button className={[u.bouton, u.primaire, u.geant].join(' ')} onClick={changerDeMode}>
            Changer de mode
          </button>
        </div>
      </div>
    );
  }

  if (!courante) {
    if (!serieFinie(serie)) return <div aria-busy="true" />;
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
          Phrase {serie.faites + (serie.reponse ? 0 : 1)} sur {PHRASES_PAR_SERIE}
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
            son arrivée — au clavier, Entrée suffit pour continuer. */}
        <div className={v.suiteGrammaire}>
          {serie.reponse && !juste && (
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
