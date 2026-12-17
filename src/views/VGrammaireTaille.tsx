import { useState } from 'react';
import { palierApres, palierDe, PALIER_MAX } from '../core/grammaire-paliers';
import {
  CONSIGNE_TAILLE, echelleDe, ESSAIS_PAR_SERIE, tirerSerieTaille, toucherTaille, type EssaiTaille,
} from '../core/grammaire-taille';
import { useApp, useEnvoi } from '../state';
import { Forme } from '../ui/Formes';
import { sonItem } from '../ui/son';
import { insecables } from '../ui/typo';
import { ConsigneDite, FinDeSerie, useEnchainement } from './PiecesGrammaire';
import { Pastille } from './VGrammairePaire';
import u from '../ui/ui.module.css';
import v from './vues.module.css';

const premierCoup = (e: EssaiTaille) => e.trouvee !== null && e.ratees.length === 0;

/* « Le grand ou le petit ? » : deux, trois ou quatre fois la même forme,
   seule la taille change. Le palier (l'écart de taille) est mémorisé ; 9 sur 10 du premier
   coup fait passer au suivant. */
export function VGrammaireTaille({
  autreExercice,
  changerDeMode,
}: {
  autreExercice: () => void;
  changerDeMode: () => void;
}) {
  const app = useApp();
  const envoi = useEnvoi();
  const palierActuel = palierDe(app.paliersGrammaire, 'grand_petit');
  const [palier, setPalier] = useState(palierActuel);
  const [serie, setSerie] = useState(() => tirerSerieTaille(palier));
  const [numero, setNumero] = useState(1);
  const essai = numero <= ESSAIS_PAR_SERIE ? serie[numero - 1] : null;
  const trouvee = essai?.trouvee ?? null;
  useEnchainement(trouvee !== null, numero, () => setNumero(numero + 1));

  if (!essai) {
    const justes = serie.filter(premierCoup).length;
    const suivant = palierApres('grand_petit', palier, justes);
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
              setSerie(tirerSerieTaille(palierActuel));
              setNumero(1);
            }}
            autreExercice={autreExercice}
            changerDeMode={changerDeMode}
          />
        </div>
      </div>
    );
  }

  const cible = essai.cible;
  const derniereRatee = essai.ratees.at(-1);
  const nombre = essai.tailles.length;

  const appuyer = (index: number) => {
    const suite = toucherTaille(essai, index);
    if (suite === essai) return;
    const nouvelle = serie.map((e, i) => (i === numero - 1 ? suite : e));
    setSerie(nouvelle);
    if (suite.trouvee === null) return;
    sonItem(app.reglages.sons);
    if (numero === ESSAIS_PAR_SERIE) {
      const passe = palierApres('grand_petit', palier, nouvelle.filter(premierCoup).length);
      if (passe > palier) envoi({ type: 'palierGrammaire', exercice: 'grand_petit', palier: passe });
    }
  };

  const retour = trouvee !== null
    ? `Bravo ! C’est le ${cible}.`
    : derniereRatee !== undefined
      ? `Non, ça, c’est le ${essai.tailles[derniereRatee]}. Touche le ${cible}.`
      : '';

  return (
    <div className={v.ecran}>
      <div className={`${v.centre} ${v.centreGrammaire}`}>
        <p className={v.sousTitre}>
          {numero} sur {ESSAIS_PAR_SERIE} · niveau {palier} sur {PALIER_MAX.grand_petit}
        </p>
        <ConsigneDite texte={CONSIGNE_TAILLE[cible]} cle={numero}>
          Touche le <mark className={v.cibleGrammaire}>{cible}</mark>.
        </ConsigneDite>
        <div
          role="group"
          aria-label={`Les ${['deux', 'trois', 'quatre'][nombre - 2]} formes`}
          className={v.paireGrammaire}
          data-nombre={nombre}
        >
          {essai.tailles.map((taille, index) => {
            const juste = trouvee === index;
            const ratee = essai.ratees.includes(index);
            return (
              <button
                key={`${numero}-${index}`}
                className={[v.casePlateau, v.casePaire, v.caseForme, juste ? v.caseTrouvee : '', ratee ? v.caseRatee : ''].join(' ')}
                aria-disabled={juste || ratee || trouvee !== null}
                aria-label={`Le ${taille}`}
                data-taille={taille}
                data-etat={juste ? 'trouvee' : ratee ? 'ratee' : undefined}
                onClick={() => appuyer(index)}
              >
                <Forme forme={essai.forme} couleur={essai.couleur} echelle={echelleDe(essai, taille)} />
                <Pastille juste={juste} ratee={ratee} />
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
