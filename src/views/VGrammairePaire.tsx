import { useState } from 'react';
import {
  casseDe, CONSIGNE_CASSE, PAIRES_PAR_SERIE, tirerSerie, toucherPaire, trouveeDuPremierCoup, type Paire,
} from '../core/grammaire-paire';
import { useApp } from '../state';
import { ConsigneDite, FinDeSerie, useEnchainement } from './PiecesGrammaire';
import { Coche, Croix } from '../ui/Icones';
import { sonItem } from '../ui/son';
import { insecables } from '../ui/typo';
import u from '../ui/ui.module.css';
import v from './vues.module.css';

/* « La majuscule ou la minuscule ? » : une lettre dans ses deux casses, une
   consigne qui dit laquelle toucher. L'enfant touche jusqu'à trouver la
   bonne, puis la suite arrive seule — pas de « Suivant » à chercher. La série
   compte les lettres trouvées du premier coup. */
export function VGrammairePaire({
  autreExercice,
  changerDeMode,
}: {
  autreExercice: () => void;
  changerDeMode: () => void;
}) {
  const app = useApp();
  const [serie, setSerie] = useState<Paire[]>(() => tirerSerie());
  const [numero, setNumero] = useState(1);
  const paire = numero <= PAIRES_PAR_SERIE ? serie[numero - 1] : null;
  const trouvee = paire?.trouvee ?? null;
  useEnchainement(trouvee !== null, numero, () => setNumero(numero + 1));

  if (!paire) {
    return (
      <div className={v.ecran}>
        <div className={`${v.centre} ${v.centreGrammaire}`}>
          <FinDeSerie
            justes={serie.filter(trouveeDuPremierCoup).length}
            sur={PAIRES_PAR_SERIE}
            quoi={['lettre trouvée du premier coup', 'lettres trouvées du premier coup']}
            encore={() => {
              setSerie(tirerSerie());
              setNumero(1);
            }}
            autreExercice={autreExercice}
            changerDeMode={changerDeMode}
          />
        </div>
      </div>
    );
  }

  const cible = paire.cible;
  const autre = cible === 'majuscule' ? 'minuscule' : 'majuscule';
  const derniereRatee = paire.ratees.at(-1);

  const appuyer = (index: number) => {
    const suite = toucherPaire(paire, index);
    if (suite === paire) return;
    setSerie(serie.map((p, i) => (i === numero - 1 ? suite : p)));
    if (suite.trouvee !== null) sonItem(app.reglages.sons);
  };

  const retour = trouvee !== null
    ? `Bravo ! « ${paire.cases[trouvee]} » est la ${cible}.`
    : derniereRatee !== undefined
      ? `Non, « ${paire.cases[derniereRatee]} » est la ${autre}. Touche la ${cible}.`
      : '';

  return (
    <div className={v.ecran}>
      <div className={`${v.centre} ${v.centreGrammaire}`}>
        <p className={v.sousTitre}>Lettre {numero} sur {PAIRES_PAR_SERIE}</p>
        {/* La casse à toucher change d'une lettre à l'autre : la consigne la
            met en évidence, sans couleur de verdict. */}
        <ConsigneDite texte={CONSIGNE_CASSE[cible]} cle={numero}>
          Touche la <mark className={v.cibleGrammaire}>{cible}</mark>.
        </ConsigneDite>
        <div role="group" aria-label="Les deux lettres" className={v.paireGrammaire}>
          {paire.cases.map((lettre, index) => {
            const juste = trouvee === index;
            const ratee = paire.ratees.includes(index);
            return (
              <button
                key={`${numero}-${index}`}
                className={[v.casePlateau, v.casePaire, v.caseLettre, juste ? v.caseTrouvee : '', ratee ? v.caseRatee : ''].join(' ')}
                /* `aria-disabled` plutôt que `disabled` : voir VGrammairePlateau. */
                aria-disabled={juste || ratee || trouvee !== null}
                data-casse={casseDe(lettre)}
                data-etat={juste ? 'trouvee' : ratee ? 'ratee' : undefined}
                onClick={() => appuyer(index)}
              >
                <LettreSurLignes lettre={lettre} />
                <Pastille juste={juste} ratee={ratee} />
                {juste && <span className={v.pourLecteur}> : c’est la {cible}</span>}
                {ratee && <span className={v.pourLecteur}> : c’est la {autre}</span>}
              </button>
            );
          })}
        </div>
        <p className={v.retourGrammaire} role="status">{insecables(retour)}</p>
        <button className={u.bouton} onClick={autreExercice}>Autre exercice</button>
      </div>
    </div>
  );
}

/** Coche ou croix : le verdict ne repose pas sur la couleur seule. */
export function Pastille({ juste, ratee }: { juste: boolean; ratee: boolean }) {
  if (!juste && !ratee) return null;
  return <span className={v.pastillePlateau}>{juste ? <Coche taille={18} /> : <Croix taille={18} />}</span>;
}

/* La lettre posée sur une ligne d'écriture, comme sur un cahier (décision de
   Vincent du 17 décembre 2026) : la ligne de base est commune aux deux cases,
   la ligne pointillée marque la hauteur d'une petite lettre. Pour c / C, o / O,
   s / S…, que toute police dessine de la même forme, la minuscule s'arrête à
   la ligne pointillée et la majuscule la dépasse : la différence se lit d'un
   coup d'œil. Police Andika (SIL), faite pour apprendre à lire. Mesures
   d'Andika, en fraction du corps : hauteur d'x 0,508, descendante 0,24. */
const CORPS = 70;
const LIGNE_DE_BASE = 74;
const HAUTEUR_X = LIGNE_DE_BASE - 0.508 * CORPS;

function LettreSurLignes({ lettre }: { lettre: string }) {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" role="img" aria-label={lettre} focusable="false">
      <line x1={6} x2={94} y1={HAUTEUR_X} y2={HAUTEUR_X} className={v.ligneMediane} />
      <line x1={6} x2={94} y1={LIGNE_DE_BASE} y2={LIGNE_DE_BASE} className={v.ligneDeBase} />
      <text x={50} y={LIGNE_DE_BASE} textAnchor="middle" fontSize={CORPS} className={v.lettreSurLignes}>
        {lettre}
      </text>
    </svg>
  );
}
