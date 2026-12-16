import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import type { IdExercice } from './core/grammaire';
import { profilInitial } from './core/profils';
import lettresAudio from './data/voix-lettres.json';
import { compteCourant, listesDistantes, synchroniserProfils, type Compte } from './core/sync';
import { FournisseurApp, retourDeRattachement } from './state';
import { BandeauCompte } from './ui/BandeauCompte';
import { Garde } from './ui/Garde';
import { ContexteMode } from './ui/mode';
import { ChoixMode } from './views/ChoixMode';
import { Connexion } from './views/Connexion';
import { VGrammaire } from './views/VGrammaire';
import { VGrammaireBanque } from './views/VGrammaireBanque';
import { VGrammairePaire } from './views/VGrammairePaire';
import { VGrammaireSuite } from './views/VGrammaireSuite';
import { VGrammaireTaille } from './views/VGrammaireTaille';
import { VGrammairePlateau } from './views/VGrammairePlateau';
import { MenuGrammaire } from './views/MenuGrammaire';
import { V0Profils } from './views/V0Profils';
import u from './ui/ui.module.css';
import './styles/tokens.css';

/* Le choix du joueur précède tout : l'état de l'app se charge depuis la clé
   du profil choisi — son identifiant SERVEUR. `key` remonte l'arbre entier au
   changement de joueur. */
/* Les tests de bout en bout visent presque tous l'orthographe : leur harnais
   pose ce drapeau pour y entrer sans passer par le choix du mode. */
const entreeDirecte = () => (globalThis as { __entreeDirecte?: boolean }).__entreeDirecte === true;

function Joueur({ compte }: { compte: Compte }) {
  const [idProfil, setIdProfil] = useState<string | null>(() => profilInitial());
  /* L'enfant choisit son mode en entrant. Au retour d'un rattachement de
     compte, on rouvre l'espace parent, qui vit dans l'orthographe. */
  const [mode, setMode] = useState<'orthographe' | 'grammaire' | null>(() =>
    retourDeRattachement() || entreeDirecte() ? 'orthographe' : null,
  );
  /* Exercice de grammaire choisi dans le menu ; null = on est au menu. */
  const [exercice, setExercice] = useState<IdExercice | null>(null);
  /* Le dernier exercice quitté : le menu se rouvre sur sa liste. */
  const [quitte, setQuitte] = useState<IdExercice | null>(null);
  const autreExercice = () => {
    setQuitte(exercice);
    setExercice(null);
  };
  const changerMode = (m: 'orthographe' | 'grammaire' | null) => {
    setExercice(null);
    setQuitte(null);
    setMode(m);
  };
  const choisirProfil = (id: string) => {
    setExercice(null);
    setQuitte(null);
    setMode(entreeDirecte() ? 'orthographe' : null);
    setIdProfil(id);
  };
  /* Le bandeau est posé ICI, au-dessus du choix du joueur ET du commutateur de
     vues : il couvre donc tous les écrans, n'est écrit qu'une fois, et ne se
     démonte à aucun changement de vue ni de joueur. */
  return (
    <div className={u.cadreAppli}>
      <BandeauCompte compte={compte} />
      <div className={u.contenuAppli}>
        {!idProfil ? (
          <V0Profils onChoix={choisirProfil} />
        ) : mode === null ? (
          <ChoixMode onChoix={changerMode} />
        ) : mode === 'grammaire' ? (
          /* Menu et exercice partagent le même FournisseurApp (même clé) : pas de remontage. */
          <FournisseurApp
            idProfil={idProfil}
            key={idProfil}
            repereVue={exercice ? 'GRAMMAIRE' : 'MENU_GRAMMAIRE'}
          >
            <Garde>
              {exercice === 'temps' ? (
                <VGrammaire
                  changerDeMode={() => changerMode(null)}
                  autreExercice={autreExercice}
                />
              ) : exercice === 'grand_petit' ? (
                <VGrammaireTaille
                  changerDeMode={() => changerMode(null)}
                  autreExercice={autreExercice}
                />
              ) : exercice === 'avant_apres' ? (
                <VGrammaireSuite
                  changerDeMode={() => changerMode(null)}
                  autreExercice={autreExercice}
                />
              ) : exercice === 'majuscule_minuscule' ? (
                <VGrammairePaire
                  changerDeMode={() => changerMode(null)}
                  autreExercice={autreExercice}
                />
              ) : exercice === 'trouve_lettres' || exercice === 'trouve_noms' ? (
                <VGrammairePlateau
                  key={exercice}
                  sorte={exercice === 'trouve_lettres' ? 'lettres' : 'noms'}
                  changerDeMode={() => changerMode(null)}
                  autreExercice={autreExercice}
                />
              ) : exercice ? (
                <VGrammaireBanque
                  key={exercice}
                  exercice={exercice}
                  changerDeMode={() => changerMode(null)}
                  autreExercice={autreExercice}
                />
              ) : (
                <MenuGrammaire
                  depuis={quitte}
                  onChoix={setExercice}
                  changerDeMode={() => changerMode(null)}
                />
              )}
            </Garde>
          </FournisseurApp>
        ) : (
          <ContexteMode.Provider value={{ changerDeMode: () => changerMode(null) }}>
            <FournisseurApp idProfil={idProfil} key={idProfil}>
              <Garde>
                <App />
              </Garde>
            </FournisseurApp>
          </ContexteMode.Provider>
        )}
      </div>
    </div>
  );
}

/* La connexion précède le joueur. `undefined` = on interroge encore la
   session ; afficher le portail avant la réponse le ferait clignoter chez un
   parent déjà connecté. */
function Racine() {
  const [compte, setCompte] = useState<Compte | null | undefined>(undefined);

  useEffect(() => {
    void (async () => {
      const c = await compteCourant();
      /* Les profils sont ceux du COMPTE : on va les chercher ici, une fois la
         session connue et AVANT que le joueur ne monte — sinon la leçon lirait
         un stockage qu'on est en train de réécrire. Un échec (hors ligne) ne
         doit jamais empêcher de jouer : le cache local prend alors le relais. */
      if (c) await synchroniserProfils().catch(() => {});
      setCompte(c);
    })();
  }, []);

  /* On entre par le portail comme on entre au démarrage : les profils du
     compte D'ABORD. Sans cela, le parent qui vient de se connecter tombait sur
     « Qui joue ? » avec un cache vide, alors que son compte a des enfants. */
  const entrer = async (c: Compte) => {
    await synchroniserProfils().catch(() => {});
    /* La bibliothèque est rafraîchie À LA CONNEXION (#11), et pas seulement au
       montage du joueur : un parent qui se connecte puis reste sur « Qui
       joue ? » repartirait sinon avec la bibliothèque de sa session d'avant.
       On ne fait qu'emplir le cache — l'écran la lira au montage. */
    await listesDistantes().catch(() => {});
    setCompte(c);
  };

  if (compte === undefined) return <Attente />;
  if (!compte) return <Connexion onConnecte={(c) => void entrer(c)} />;
  return <Joueur compte={compte} />;
}

function Attente() {
  useEffect(() => {
    document.body.dataset.vue = 'chargement';
  }, []);
  return <div aria-busy="true" />;
}

/* La coquille de l'application est gardée pour le prochain démarrage sans
   réseau (#3). L'enregistrement échoue silencieusement là où les service
   workers n'existent pas (navigation privée sur certains navigateurs) : c'est
   un confort, jamais une condition pour jouer. */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void (async () => {
      try {
        await navigator.serviceWorker.register('/sw.js');
        const pret = await navigator.serviceWorker.ready;
        /* Les requêtes de cette première visite sont parties AVANT que le
           worker ne prenne les commandes : il n'a donc rien vu du document ni
           du script de l'application. On lui dit ce qu'on a chargé, sans quoi
           il faudrait un SECOND passage en ligne avant de pouvoir démarrer
           sans réseau — et le parent qui ouvre l'app une fois puis part en
           voyage n'en ferait pas un. */
        const aGarder = [
          location.href,
          /* Les lettres ne sont pas chargées pendant la visite initiale.
             Les garder explicitement permet la même voix dès le premier
             passage hors ligne. */
          ...Object.values(lettresAudio),
          /* Le manifeste est demandé par le NAVIGATEUR à l'analyse du document,
             pas par ce script : selon le moment, il n'apparaît pas dans les
             entrées de performance. On le nomme donc explicitement, sinon
             l'application installée démarrerait hors ligne sans se savoir
             installable (#110). On lit `.href` et non l'attribut brut : le DOM
             le résout en URL absolue, alors que le worker résoudrait l'attribut
             contre SA portée. Résolu, il se confond aussi avec l'entrée que les
             mesures de performance rapportent parfois, et le `Set` n'en garde
             qu'une. */
          ...[document.querySelector<HTMLLinkElement>('link[rel="manifest"]')?.href].filter(
            (h): h is string => Boolean(h),
          ),
          ...performance
            .getEntriesByType('resource')
            .map((r) => r.name)
            .filter((url) => url.startsWith(location.origin) && !url.includes('/api/')),
        ];
        (pret.active ?? navigator.serviceWorker.controller)?.postMessage({
          type: 'garder',
          urls: [...new Set(aGarder)],
        });
      } catch {
        /* Pas de service worker (navigation privée, contexte non sécurisé) :
           c'est un confort de démarrage, jamais une condition pour jouer. */
      }
    })();
  });
}

createRoot(document.getElementById('racine')!).render(
  <StrictMode>
    <Racine />
  </StrictMode>,
);
