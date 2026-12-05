import { spawn, type ChildProcessByStdio } from 'node:child_process';
import { createHash } from 'node:crypto';
import { accessSync, constants, existsSync, mkdirSync } from 'node:fs';
import { readdir, readFile, rename, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import type { Socket } from 'node:net';
import type { Readable, Writable } from 'node:stream';

/**
 * La voix de la dictée, synthétisée PAR LE SERVEUR (#124) : Piper, embarqué
 * dans l'image de production. Même voix sur tous les appareils de la maison,
 * et un débit lent produit par le moteur — le navigateur, lui, ralentit en
 * étirant le son.
 *
 * Piper n'existe QUE dans l'image : en développement, en CI et dans les tests,
 * `creerSynthese` rend `null`, la route répond 503 et le client n'ouvre la
 * dictée que s'il a déjà les sons. Rien d'autre n'a besoin de savoir que Piper
 * existe.
 */

/**
 * Lenteur de la diction (`--length_scale`) : 1 = débit naturel de la voix, plus
 * grand = plus lent. À régler À L'OREILLE, sur de vrais mots de dictée.
 */
export const LENTEUR_DICTEE = 1.35;

/**
 * Synthèses en attente au-delà desquelles on REFUSE : trois listes pleines.
 * `/api/listes` n'a pas de limite de débit, et une boucle de listes de mots
 * aléatoires ferait attendre les vrais enfants derrière elle. Un refus ne
 * coûte qu'un mot à redemander : le client ne garde pas un échec.
 */
export const FILE_MAX = 300;

/**
 * Sons gardés au-delà desquels le cache est VIDÉ. Un foyer plein, c'est 3 000
 * mots ; ce plafond ne sert qu'à empêcher un compte malveillant de remplir le
 * disque (~60 Ko par mot, donc ~300 Mo au plus). ponytail: tout jeter plutôt
 * qu'une éviction fine — resynthétiser coûte ~40 ms par mot.
 */
const CACHE_MAX = 5000;

/** Un mot isolé se synthétise en ~40 ms, modèle chargé ; au-delà, Piper est bloqué. */
const DELAI_MAX_MS = 20_000;

/** Sans demande pendant ce temps, Piper est arrêté : sa mémoire est rendue. */
const REPOS_MAX_MS = 5 * 60_000;

/** Lenteur d'une CONSIGNE : une phrase à la lenteur d'une dictée traînerait. */
export const LENTEUR_CONSIGNE = 1.1;

export type Synthese = (texte: string, lenteur?: number) => Promise<Buffer | null>;

type EnvVoix = { PIPER_BIN?: string; PIPER_MODELE?: string; VOIX_CACHE?: string };

/** Le dossier des sons de cette voix sous `racine`, ou `null` si on ne peut pas y écrire. */
function dossierDesSons(racine: string, modele: string): string | null {
  const dossier = join(racine, `voix-${basename(modele)}`);
  try {
    mkdirSync(dossier, { recursive: true });
    accessSync(dossier, constants.W_OK);
    return dossier;
  } catch {
    return null;
  }
}

export function creerSynthese(env: EnvVoix, racineCache = env.VOIX_CACHE ?? tmpdir()): Synthese | null {
  const { PIPER_BIN: bin, PIPER_MODELE: modele } = env;
  if (!bin || !modele || !existsSync(bin) || !existsSync(modele)) return null;

  /* Les sons sont GARDÉS d'un déploiement à l'autre quand `VOIX_CACHE` désigne
     un volume persistant (c'est le cas dans l'image, voir `Dockerfile`) : un
     mot n'est synthétisé qu'une fois pour toutes. Un volume où l'on ne peut
     pas écrire ne doit pas fermer la dictée : on se rabat sur le disque du
     conteneur, qui repart vide à chaque déploiement. La voix est DANS le
     chemin, la lenteur dans le nom du fichier : en changer ne ressert aucun
     vieux son. */
  let dossier = dossierDesSons(racineCache, modele);
  if (!dossier) {
    console.error(`Impossible d'écrire les sons dans ${racineCache} : ils sont gardés dans ${tmpdir()} et seront perdus au prochain déploiement.`);
    dossier = dossierDesSons(tmpdir(), modele);
    if (!dossier) return null;
  }
  const sons = dossier;

  /* UNE synthèse à la fois : Piper prend un cœur entier, et une liste de
     trente mots préchauffée d'un coup ne doit pas affamer le serveur qui sert
     les leçons. `enCours` fait partager la même synthèse à deux demandes
     simultanées du même mot. */
  let file: Promise<unknown> = Promise.resolve();
  let enAttente = 0;
  const enCours = new Map<string, Promise<Buffer | null>>();

  /* Piper RESTE lancé, modèle chargé, et lit ses demandes ligne à ligne
     (`--json-input`) : charger le modèle coûte ~250 ms, dire un mot ~40. Le
     relancer à chaque mot faisait payer le chargement à chaque mot. La lenteur
     est un réglage du PROCESSUS : un Piper par lenteur. */
  type Piper = {
    processus: ChildProcessByStdio<Writable, Readable, null>;
    /** La demande en cours attend UNE ligne de Piper : le chemin du son écrit. */
    repondre: ((reussi: boolean) => void) | null;
    repos: ReturnType<typeof setTimeout> | null;
  };
  const pipers = new Map<number, Piper>();

  const lancer = (lenteur: number): Piper => {
    const processus = spawn(
      bin,
      ['--model', modele, '--length_scale', String(lenteur), '--json-input', '--quiet'],
      { stdio: ['pipe', 'pipe', 'ignore'] },
    );
    const piper: Piper = { processus, repondre: null, repos: null };
    const finir = (reussi: boolean) => {
      const repondre = piper.repondre;
      piper.repondre = null;
      repondre?.(reussi);
    };
    const perdu = () => {
      if (pipers.get(lenteur) === piper) pipers.delete(lenteur);
      if (piper.repos) clearTimeout(piper.repos);
      finir(false);
    };
    processus.on('error', perdu);
    processus.on('close', perdu);
    processus.stdin.on('error', () => {});
    processus.stdout.on('data', (morceau: Buffer) => {
      if (morceau.includes(10)) finir(true);
    });
    /* Un Piper au repos ne retient pas le serveur qui s'arrête. */
    processus.unref();
    (processus.stdin as Socket).unref();
    (processus.stdout as Socket).unref();
    pipers.set(lenteur, piper);
    return piper;
  };

  const demander = (phrase: string, lenteur: number, sortie: string): Promise<boolean> =>
    new Promise<boolean>((resoudre) => {
      const piper = pipers.get(lenteur) ?? lancer(lenteur);
      if (piper.repos) clearTimeout(piper.repos);
      const garde = setTimeout(() => piper.processus.kill('SIGKILL'), DELAI_MAX_MS);
      piper.repondre = (reussi) => {
        clearTimeout(garde);
        if (reussi) {
          piper.repos = setTimeout(() => piper.processus.kill(), REPOS_MAX_MS);
          piper.repos.unref();
        }
        resoudre(reussi);
      };
      piper.processus.stdin.write(`${JSON.stringify({ text: phrase, output_file: sortie })}\n`);
    });

  const synthetiser = async (
    phrase: string,
    lenteur: number,
    chemin: string,
  ): Promise<Buffer | null> => {
    /* AVANT d'écrire : le brouillon vit dans ce dossier, le vider après
       emporterait le son qu'on vient de produire. */
    if ((await readdir(sons)).length > CACHE_MAX) {
      await rm(sons, { recursive: true, force: true });
      mkdirSync(sons, { recursive: true });
    }
    const brouillon = `${chemin}.${process.pid}.tmp`;
    if (!(await demander(phrase, lenteur, brouillon))) {
      await rm(brouillon, { force: true });
      return null;
    }
    // Renommage atomique : un fichier à moitié écrit n'est jamais servi.
    await rename(brouillon, chemin);
    return readFile(chemin);
  };

  return (texte, lenteur = LENTEUR_DICTEE) => {
    /* UNE phrase, UN énoncé : les blancs du texte, retours à la ligne compris,
       deviennent des espaces. Le point final pose la voix — un mot nu est dit
       avec l'intonation d'une phrase coupée ; une phrase déjà finie le garde. */
    const propre = texte.replace(/\s+/g, ' ').trim();
    const phrase = /[.!?…]$/.test(propre) ? propre : `${propre}.`;
    const cle = createHash('sha256').update(`${lenteur}|${phrase}`).digest('hex');
    const chemin = join(sons, `${cle}.wav`);

    const deja = enCours.get(chemin);
    if (deja) return deja;

    const promesse = (async () => {
      const garde = await readFile(chemin).catch(() => null);
      if (garde) return garde;
      if (enAttente >= FILE_MAX) return null;
      enAttente++;
      const tour = file
        .then(() => synthetiser(phrase, lenteur, chemin))
        .catch(() => null)
        .finally(() => enAttente--);
      file = tour;
      return tour;
    })().finally(() => enCours.delete(chemin));
    enCours.set(chemin, promesse);
    return promesse;
  };
}
