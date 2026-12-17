import { useState } from 'react';
import { FORMES } from '../core/grammaire-formes';
import { palierApres, palierDe, PALIER_MAX } from '../core/grammaire-paliers';
import {
  bonneReponse, consigneSuite, ESSAIS_PAR_SERIE, tirerSerieSuite, toucherSuite, type EssaiSuite,
} from '../core/grammaire-suite';
import { useApp, useEnvoi } from '../state';
import { Forme } from '../ui/Formes';
import { sonItem } from '../ui/son';
import { insecables } from '../ui/typo';
import { ConsigneDite, FinDeSerie, useEnchainement } from './PiecesGrammaire';
import { Pastille } from './VGrammairePaire';
import u from '../ui/ui.module.css';
import v from './vues.module.css';

const premierCoup = (e: EssaiSuite) => e.trouvee !== null && e.ratees.length === 0;
const MOT = { avant: 'avant', apres: 'après' } as const;

/* « Avant ou après ? » : une rangée de formes, lue de gauche à droite, une
   flèche pour le sens de lecture, et la forme nommée par la consigne
   entourée. Après une erreur, la rangée se remontre pas à pas, de gauche à
   droite, avant que l'enfant ne réessaie. */
export function VGrammaireSuite({
  autreExercice,
  changerDeMode,
}: {
  autreExercice: () => void;
  changerDeMode: () => void;
}) {
  const app = useApp();
  const envoi = useEnvoi();
  const palierActuel = palierDe(app.paliersGrammaire, 'avant_apres');
  const [palier, setPalier] = useState(palierActuel);
  const [serie, setSerie] = useState(() => tirerSerieSuite(palier));
  const [numero, setNumero] = useState(1);
  const essai = numero <= ESSAIS_PAR_SERIE ? serie[numero - 1] : null;
  const trouvee = essai?.trouvee ?? null;
  useEnchainement(trouvee !== null, numero, () => setNumero(numero + 1));

  if (!essai) {
    const justes = serie.filter(premierCoup).length;
    const suivant = palierApres('avant_apres', palier, justes);
    return (
      <div className={v.ecran}>
        <div className={`${v.centre} ${v.centreGrammaire}`}>
          <FinDeSerie
            justes={justes}
            sur={ESSAIS_PAR_SERIE}
            quoi={['trouvé du premier coup', 'trouvés du premier coup']}
            message={suivant > palier ? `Bravo ! Tu passes au niveau ${suivant}.` : undefined}
            encore={() => {
              setPalier(palierActuel);
              setSerie(tirerSerieSuite(palierActuel));
              setNumero(1);
            }}
            autreExercice={autreExercice}
            changerDeMode={changerDeMode}
          />
        </div>
      </div>
    );
  }

  const repere = essai.elements[essai.repere];
  const nom = FORMES[repere.forme].nom;
  const derniereRatee = essai.ratees.at(-1);

  const appuyer = (index: number) => {
    const suite = toucherSuite(essai, index);
    if (suite === essai) return;
    const nouvelle = serie.map((e, i) => (i === numero - 1 ? suite : e));
    setSerie(nouvelle);
    if (suite.trouvee === null) return;
    sonItem(app.reglages.sons);
    if (numero === ESSAIS_PAR_SERIE) {
      const passe = palierApres('avant_apres', palier, nouvelle.filter(premierCoup).length);
      if (passe > palier) envoi({ type: 'palierGrammaire', exercice: 'avant_apres', palier: passe });
    }
  };

  const retour = trouvee !== null
    ? `Bravo ! C’est juste ${MOT[essai.sens]} ${nom}.`
    : derniereRatee === essai.repere
      ? `Ça, c’est ${nom}. Touche ce qui vient juste ${MOT[essai.sens]}.`
      : derniereRatee !== undefined
        ? 'Non. Regarde la rangée dans le sens de la flèche.'
        : '';

  return (
    <div className={v.ecran}>
      <div className={`${v.centre} ${v.centreGrammaire}`}>
        <p className={v.sousTitre}>
          {numero} sur {ESSAIS_PAR_SERIE} · niveau {palier} sur {PALIER_MAX.avant_apres}
        </p>
        <ConsigneDite texte={consigneSuite(essai.sens, repere.forme)} cle={numero}>
          Touche ce qui vient juste <mark className={v.cibleGrammaire}>{MOT[essai.sens]}</mark> {nom}
          <span className={v.formeEnLigne}><Forme forme={repere.forme} couleur={repere.couleur} /></span>.
        </ConsigneDite>
        <div className={v.rangeeSuite}>
          {/* `key` change à chaque erreur : la rangée se remontre pas à pas. */}
          <div
            key={essai.ratees.length}
            role="group"
            aria-label="La rangée, de gauche à droite"
            className={`${v.elementsSuite} ${essai.ratees.length ? v.remontree : ''}`}
          >
            {essai.elements.map((element, index) => {
              const juste = trouvee === index;
              const ratee = essai.ratees.includes(index);
              const estRepere = index === essai.repere;
              return (
                <button
                  key={index}
                  style={{ '--rang': index } as React.CSSProperties}
                  className={[
                    v.casePlateau,
                    v.caseSuite,
                    estRepere ? v.repereSuite : '',
                    juste ? v.caseTrouvee : '',
                    ratee ? v.caseRatee : '',
                  ].join(' ')}
                  aria-disabled={juste || ratee || trouvee !== null}
                  aria-label={`${FORMES[element.forme].nom}${estRepere ? ', la forme nommée' : ''}`}
                  data-rang={index}
                  data-bonne={index === bonneReponse(essai) ? 'oui' : undefined}
                  data-repere={estRepere ? 'oui' : undefined}
                  data-etat={juste ? 'trouvee' : ratee ? 'ratee' : undefined}
                  onClick={() => appuyer(index)}
                >
                  <Forme forme={element.forme} couleur={element.couleur} echelle={0.8} />
                  <Pastille juste={juste} ratee={ratee} />
                </button>
              );
            })}
          </div>
          <svg className={v.flecheSuite} viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true">
            <path d="M4 10H192M180 3l12 7-12 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
        <p className={v.retourGrammaire} role="status">{insecables(retour)}</p>
        <button className={u.bouton} onClick={autreExercice}>Autre exercice</button>
      </div>
    </div>
  );
}
