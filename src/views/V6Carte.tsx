import { useState } from 'react';
import { toucheDirecte, toucheMaj } from '../core/layouts';
import { questionAdulte, reponseJuste, type QuestionAdulte } from '../core/porte-adulte';
import { Cadenas } from '../ui/Key';
import {
  ensembleTouches,
  etapes,
  LECONS_PAR_ETAPE,
  NOM_PARCOURS,
  nouvellesTouches,
  parcoursFini,
} from '../core/parcours';
import { useApp, useEnvoi } from '../state';
import { FlecheRetour } from '../ui/Icones';
import { Keyboard } from '../ui/Keyboard';
import v from './vues.module.css';
import u from '../ui/ui.module.css';

export function V6Carte() {
  const app = useApp();
  const envoi = useEnvoi();
  const id = app.disposition;
  const fini = parcoursFini(app.etape, app.leconsSurEtape);

  /* D2-a — marquer une leçon faite sans la jouer (#116) avance le parcours :
     c'est un geste de parent. Le premier « ✓ » pose la question réservée aux
     adultes ; une bonne réponse vaut pour toute la visite de la carte. */
  const [porteOuverte, setPorteOuverte] = useState(
    () => !!(globalThis as { __porteAdulteOuverte?: boolean }).__porteAdulteOuverte,
  );
  const [enAttente, setEnAttente] = useState<{ etape: number; lecon: number } | null>(null);
  const [question, setQuestion] = useState<QuestionAdulte | null>(null);
  const [saisie, setSaisie] = useState('');
  const [rate, setRate] = useState(false);

  const marquerFaite = (etape: number, lecon: number) => {
    if (porteOuverte) return envoi({ type: 'leconFaite', etape, lecon });
    setEnAttente({ etape, lecon });
    setQuestion(questionAdulte());
    setSaisie('');
    setRate(false);
  };

  const fermerPorte = () => {
    setEnAttente(null);
    setQuestion(null);
  };

  const repondre = () => {
    if (question && enAttente && reponseJuste(question, saisie)) {
      setPorteOuverte(true);
      envoi({ type: 'leconFaite', ...enAttente });
      return fermerPorte();
    }
    /* Une AUTRE question, comme dans les réglages : la même reposée invite à
       réessayer au hasard. */
    setQuestion(questionAdulte(Math.random, question?.reponse));
    setSaisie('');
    setRate(true);
  };

  const acquises = new Set<string>();
  /* Parcours fini : la dixième étape est acquise elle aussi, elle n'est plus
     « en cours ». */
  for (let p = 1; p < app.etape + (fini ? 1 : 0); p++) {
    for (const c of nouvellesTouches(app.parcours, id, p)) {
      const code = (toucheDirecte(id, c) ?? toucheMaj(id, c))?.code;
      if (code) acquises.add(code);
    }
  }
  const enCours = fini
    ? new Set<string>()
    : new Set<string>(
        nouvellesTouches(app.parcours, id, app.etape)
          .map((c) => (toucheDirecte(id, c) ?? toucheMaj(id, c))?.code)
          .filter((c): c is string => !!c),
      );

  return (
    <div className={v.ecran}>
      <header className={v.entete}>
        <button className={v.retour} onClick={() => envoi({ type: 'vue', vue: 'V1' })} aria-label="Revenir">
          <FlecheRetour />
        </button>
        <span />
        <span />
      </header>

      {/* Dix étapes ne tiennent pas dans 800 px : sans défilement, le titre
          sortait par le haut et « Continuer la leçon » par le bas, hors
          d'atteinte de la souris comme du doigt. */}
      <div className={`${v.centre} ${v.centreDefilant}`}>
        <h1 className={v.titre} style={{ fontSize: 'clamp(28px, 3.4vw, 42px)' }}>
          Ma carte du clavier
        </h1>

        {/* #88 — dix étapes sans nom de parcours deviennent ambiguës dès que le
            parent bascule de Découverte à Dactylo : les deux listes portent les
            mêmes numéros et pas les mêmes touches. */}
        <p className={v.ligneClavier}>
          Parcours : <b>{NOM_PARCOURS[app.parcours]}</b>
        </p>

        {fini && <p className={v.promessePalier}>Choisis une étape à rejouer.</p>}

        <Keyboard
          id={id}
          ensemble={ensembleTouches(app.parcours, id, app.etape)}
          acquises={acquises}
          illuminees={enCours}
          taille="clamp(13px, 2.7vw, 38px)"
          espace={{ etat: 'ouvert', pouce: 'gauche' }}
        />

        <div className={v.listePaliers}>
          {etapes(app.parcours, id).map((p) => {
            /* Une fois le parcours fini, les dix étapes sont derrière : aucune
               n'est plus « courante », et toutes se rejouent — l'étape 10
               comprise, qui restait sinon éternellement en cours puisque la
               carte ne disait « finie » que d'une étape DÉPASSÉE. */
            const passe = fini || p.n < app.etape;
            const courant = !fini && p.n === app.etape;
            /* Plus aucune étape n'est verrouillée « pour toujours » : les dix
               sont réelles et atteignables. Ce qui reste devant est simplement
               à venir. */
            const aVenir = !fini && p.n > app.etape;
            return (
              <div
                key={p.n}
                className={[
                  v.lignePalier,
                  courant ? v.lignePalierCourant : '',
                  aVenir ? v.lignePalierVerrouille : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <span aria-hidden="true" style={{ display: 'grid', placeItems: 'center' }}>
                  {passe ? <Etoile /> : courant ? <Fleche /> : aVenir ? <Cadenas taille={15} classe="" /> : <Point />}
                </span>
                <span>
                  <span className={v.nomPalier}>
                    Étape {p.n} — {p.titre ?? p.nouvelles.join(' ')}
                  </span>
                  <br />
                  <span className={v.promessePalier}>
                    {p.exemples.length > 0 ? p.exemples.join(', ') : (p.promesse ?? '')}
                  </span>
                  {/* Rejouer une étape FINIE, et seulement à l'initiative de
                      l'enfant. L'app ne le propose jamais d'elle-même, surtout
                      pas après une difficulté : ce serait un rattrapage
                      déguisé. Rien n'est retiré, rien n'est recompté. */}
                  {passe && (
                    <>
                      <br />
                      <button
                        type="button"
                        className={v.rejouerEtape}
                        onClick={() => envoi({ type: 'rejouerEtape', etape: p.n })}
                      >
                        La rejouer
                      </button>
                    </>
                  )}
                  {/* #114 — choisir la leçon, sur TOUTE étape, y compris à
                      venir : le cadenas reste un repère de « pas encore
                      atteinte », plus une porte. La séance se joue « à côté »,
                      comme un rejeu : rien n'avance, rien n'est compté. */}
                  <span className={v.choixLecons} role="group" aria-label={`Étape ${p.n}, choisir la leçon`}>
                    {Array.from({ length: LECONS_PAR_ETAPE }, (_, i) => i + 1).map((l) => {
                      /* Faite : toute leçon d'une étape dépassée, et jusqu'au
                         compte sur l'étape courante. Le retour visuel du geste
                         « faite » (#116), et un repère de position. */
                      const faite = passe || (courant && l <= app.leconsSurEtape);
                      return (
                        <span key={l} className={v.lecon}>
                          <button
                            type="button"
                            className={[v.boutonLecon, faite ? v.boutonLeconFaite : ''].filter(Boolean).join(' ')}
                            aria-label={`Étape ${p.n}, leçon ${l}`}
                            onClick={() => envoi({ type: 'rejouerEtape', etape: p.n, lecon: l })}
                          >
                            {l}
                          </button>
                          {/* #116 — poser la progression juste après cette
                              leçon, sans la jouer. On reste sur la carte : le
                              geste se voit sur la rangée, et on peut enchaîner. */}
                          <button
                            type="button"
                            className={v.boutonFaite}
                            aria-label={`Étape ${p.n}, leçon ${l} faite`}
                            onClick={() => marquerFaite(p.n, l)}
                          >
                            ✓
                          </button>
                        </span>
                      );
                    })}
                  </span>
                </span>
              </div>
            );
          })}
        </div>

        <button
          className={[u.bouton, u.primaire].join(' ')}
          onClick={() => envoi({ type: 'commencer', liste: null })}
        >
          Continuer la leçon
        </button>

        {question && enAttente && (
          <div
            className={v.voileQuitter}
            role="dialog"
            aria-modal="true"
            aria-labelledby="titre-porte-carte"
            data-porte-carte
            onKeyDown={(ev) => {
              if (ev.key === 'Escape') {
                ev.stopPropagation();
                fermerPorte();
              }
            }}
          >
            <div className={v.carteQuitter}>
              <p className={v.titreQuitter} id="titre-porte-carte">
                Une question pour les grands
              </p>
              <p className={v.texteQuitter}>
                Marquer l'étape {enAttente.etape}, leçon {enAttente.lecon} comme faite, sans la
                jouer. Combien font{' '}
                <b>
                  {question.a} × {question.b}
                </b>{' '}
                ?
              </p>
              <p className={v.ligneClavier}>
                <input
                  className={v.champNom}
                  value={saisie}
                  autoFocus
                  inputMode="numeric"
                  aria-label={`Combien font ${question.a} fois ${question.b} ?`}
                  onChange={(ev) => {
                    setSaisie(ev.target.value);
                    setRate(false);
                  }}
                  onKeyDown={(ev) => ev.key === 'Enter' && repondre()}
                />
                <button className={v.petitBouton} onClick={repondre}>
                  Entrer
                </button>{' '}
                <button className={u.lien} onClick={fermerPorte}>
                  Laisser tomber
                </button>
              </p>
              {rate && (
                <p className={v.erreurCompte} role="alert">
                  Ce n'est pas ça. En voici une autre.
                </p>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

/* Repères de la liste des paliers : dessinés, jamais des emoji système. */
const Etoile = () => (
  <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true">
    <path d="M10 1.5 12.5 7l6 .6-4.5 4 1.4 5.9L10 14.4 4.6 17.5 6 11.6 1.5 7.6l6-.6z" fill="var(--teal-vif)" />
  </svg>
);

const Fleche = () => (
  <svg width="14" height="14" viewBox="0 0 12 12" aria-hidden="true">
    <path d="M2 1 L10 6 L2 11 z" fill="var(--teal-vif)" />
  </svg>
);

const Point = () => (
  <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
    <circle cx="4" cy="4" r="3" fill="var(--liseré-fort)" />
  </svg>
);
