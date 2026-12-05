import { useEffect, useState, useSyncExternalStore } from 'react';
import { estUneConsigne } from '../core/consignes';
import type { Liste } from '../core/listes';
import { nomDeLettre } from '../core/nomDeLettre';
import catalogue from '../data/voix-lettres.json';
import { dire } from './SpeakerButton';
import { CACHE_VOIX } from '../core/sonsGardes';

/**
 * La VOIX de l'app — le mot d'une dictée (#124), le nom d'une lettre donnée au
 * barreau 3 (#126), une consigne lue : celle du serveur (Piper), la même sur
 * tous les appareils, lente sans être étirée.
 *
 * Le MOT d'une dictée n'a QUE cette voix. Celle du navigateur disait « leuh »
 * pour « l'eau » sur certains appareils : un mot mal dit est un mot impossible
 * à écrire, et un repli silencieux le cachait. Les sons des listes sont donc
 * GARDÉS SUR L'APPAREIL (`CACHE_VOIX`), téléchargés dès l'accueil, et un son
 * absent se télécharge au moment de le dire. Lettres et consignes, elles,
 * gardent le navigateur en repli : elles s'affichent aussi à l'écran.
 */

/** `null` tant que le serveur n'a pas répondu OUI ou NON. */
let voixServeur: boolean | null = null;
let question: Promise<boolean> | null = null;

function demanderAuServeur(): Promise<boolean> {
  question ??= fetch('/api/voix/etat')
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<{ disponible?: unknown }>;
    })
    .then((etat) => (voixServeur = etat.disponible === true))
    /* Un échec n'est PAS une réponse : le retenir écarterait la voix du serveur
       pour toute la vie de la page — des jours, sur une tablette qu'on ne
       recharge jamais. La prochaine ouverture de l'accueil reposera la question. */
    .catch(() => {
      question = null;
      return false;
    });
  return question;
}

const urlDuMot = (mot: string) => `/api/voix/mot?mot=${encodeURIComponent(mot)}`;

/** `null` sans stockage (contexte non sécurisé, navigation privée) : tout vient alors du réseau. */
const ouvrirLeCache = (): Promise<Cache | null> =>
  typeof caches === 'undefined' ? Promise.resolve(null) : caches.open(CACHE_VOIX).catch(() => null);

const estUnSon = (r: Response) => r.ok && !!r.headers.get('content-type')?.startsWith('audio/');

/* Les sons qui sont SUR L'APPAREIL, par adresse COMPLÈTE — celle que le cache
   rend, où le navigateur a réécrit l'apostrophe en `%27` — et le fait que le
   cache a été lu : c'est ce que consulte l'accueil pour ouvrir ou fermer la
   dictée d'une liste. */
const surAppareil = new Set<string>();
let inventaireFait = false;
let version = 0;
const abonnes = new Set<() => void>();
const prevenir = () => {
  version++;
  for (const f of abonnes) f();
};
const sAbonner = (f: () => void) => {
  abonnes.add(f);
  return () => void abonnes.delete(f);
};

const adresseComplete = (adresse: string) => new URL(adresse, location.href).href;
const estGarde = (mot: string) => surAppareil.has(adresseComplete(urlDuMot(mot)));

let inventaire: Promise<Cache | null> | null = null;

/**
 * Ouvre le cache et lit, UNE fois, ce qu'il contient déjà. L'inventaire ne
 * dépend d'aucun téléchargement : hors ligne, une liste entièrement gardée
 * s'ouvre tout de suite, sans attendre que le réseau ait fini d'échouer.
 */
function inventorier(): Promise<Cache | null> {
  inventaire ??= ouvrirLeCache().then(async (cache) => {
    const gardes = (await cache?.keys().catch(() => [])) ?? [];
    for (const requete of gardes) surAppareil.add(requete.url);
    inventaireFait = true;
    prevenir();
    return cache;
  });
  return inventaire;
}

async function garder(cache: Cache, adresse: string, son: Response): Promise<void> {
  await cache.put(adresse, son);
  surAppareil.add(adresseComplete(adresse));
  prevenir();
}

/**
 * Pause entre deux téléchargements. `/api/voix` accepte 120 requêtes par
 * minute et PAR COMPTE : à une par seconde, deux appareils de la maison qui se
 * remplissent en même temps restent dessous, avec de quoi servir le mot que la
 * dictée demande pendant ce temps. Un refus (429) rendrait ce mot muet.
 */
const PAUSE_MS = 1000;

/** Les mots dont le son reste à faire venir, dans l'ordre où ils viendront. */
let file: string[] = [];
let enCours = false;

/**
 * Fait venir sur l'appareil les sons de ces mots, UN PAR UN, en arrière-plan.
 * Un mot déjà gardé ne coûte aucune requête. `dabord` : ces mots passent
 * devant les autres — ceux de la dictée qui s'ouvre, avant le reste de la
 * bibliothèque.
 */
function garderLesSons(mots: string[], dabord = false): void {
  const neufs = [...new Set(mots)];
  file = dabord
    ? [...neufs, ...file.filter((mot) => !neufs.includes(mot))]
    : [...file, ...neufs.filter((mot) => !file.includes(mot))];
  if (enCours) return;
  enCours = true;
  void telechargerLaFile();
}

/**
 * Dès que le réseau ou le serveur fait défaut, on cesse de demander : la
 * prochaine ouverture de l'accueil reprendra où on s'est arrêté.
 */
async function telechargerLaFile(): Promise<void> {
  try {
    const cache = await inventorier();
    if (!cache) return;
    for (let mot = file.shift(); mot !== undefined; mot = file.shift()) {
      if (estGarde(mot)) continue;
      const adresse = urlDuMot(mot);
      /* La dictée demande déjà ce son (`direMot`) : on l'attend, elle le garde. */
      if (sons.has(adresse)) {
        await sons.get(adresse);
        if (estGarde(mot)) continue;
      }
      const r = await fetch(adresse);
      if (estUnSon(r)) {
        await garder(cache, adresse, r);
        await new Promise((ok) => setTimeout(ok, PAUSE_MS));
      } else if (r.status !== 404) {
        return; // 503 sans Piper, 429 au-delà du débit : inutile d'insister
      }
    }
  } catch {
    /* réseau coupé, ou écriture refusée (quota plein) */
  } finally {
    file = [];
    enCours = false;
  }
}

/**
 * La dictée de CETTE liste peut-elle parler ? Oui si le serveur a sa voix (un
 * son absent se télécharge au moment de le dire) ou si tous ses sons sont déjà
 * sur l'appareil ; `null` tant qu'on ne sait pas — conclure « non » trop tôt
 * fermerait la dictée à tort. Monter ce hook lance le téléchargement.
 */
export function useVoixDictee(listes: Liste[]): (liste: Liste) => boolean | null {
  const [serveur, setServeur] = useState(voixServeur);
  useSyncExternalStore(sAbonner, () => version);
  useEffect(() => {
    let vivant = true;
    void demanderAuServeur().then((d) => vivant && setServeur(d));
    return () => {
      vivant = false;
    };
  }, []);
  const mots = listes.flatMap((l) => l.mots);
  const cle = mots.join('\n');
  useEffect(() => {
    if (mots.length > 0) garderLesSons(mots);
    // `cle` résume `mots` : un tableau neuf à chaque rendu relancerait l'effet
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle]);
  return (liste) => {
    if (serveur || liste.mots.every(estGarde)) return true;
    return serveur === null || !inventaireFait ? null : false;
  };
}

/* UN seul lecteur, réutilisé : iPad et Android ne laissent jouer un son qu'après
   un geste, et c'est l'ÉLÉMENT qui est déverrouillé, pas la page. */
const lecteur = typeof Audio === 'undefined' ? null : new Audio();

/** Un dixième de seconde de VRAI silence : de quoi déverrouiller le lecteur. */
const SILENCE =
  'data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';

/** Au-delà, l'enfant n'attend plus le serveur : le navigateur dit la consigne. */
const PATIENCE_MS = 3000;

/** Débit du nom de lettre dit par le NAVIGATEUR (celui de Piper vient du serveur). */
const DEBIT_LETTRE = 0.85;

const sonsLettres: Record<string, string> = catalogue;
const urlDeLaConsigne = (t: string) => `/api/voix/consigne?t=${encodeURIComponent(t)}`;

/**
 * Les sons déjà reçus, par URL. Le son est TÉLÉCHARGÉ puis joué depuis la
 * mémoire, plutôt que donné en URL au lecteur : Safari réclame des réponses
 * partielles (`Range`) que la route ne sert pas, et une URL réécrite par le
 * navigateur (`'` → `%27`) ne se compare plus à celle qu'on a demandée.
 */
const sons = new Map<string, Promise<string | null>>();

function sonDe(adresse: string, garde = false): Promise<string | null> {
  let son = sons.get(adresse);
  if (!son) {
    son = telecharger(adresse, garde)
      .then((b) => (b ? URL.createObjectURL(b) : null))
      .catch(() => null);
    sons.set(adresse, son);
    // un échec ne se retient pas : le son sera redemandé la prochaine fois
    void son.then((url) => url ?? sons.delete(adresse));
  }
  return son;
}

/** `garde` : le son d'un MOT, lu sur l'appareil s'il y est, et gardé sinon. */
async function telecharger(adresse: string, garde: boolean): Promise<Blob | null> {
  const cache = garde ? await inventorier() : null;
  const deja = await cache?.match(adresse).catch(() => undefined);
  if (deja) return deja.blob();
  const r = await fetch(adresse);
  if (!estUnSon(r)) return null;
  // l'écriture qui rate (quota plein) ne doit pas coûter le son qu'on tient
  if (cache) await garder(cache, adresse, r.clone()).catch(() => {});
  return r.blob();
}

/**
 * À appeler DANS le clic qui lance une leçon : la voix parle ensuite hors de
 * tout geste — le premier mot d'une dictée à l'ouverture, une lettre au
 * barreau 3. Les deux voix sont amorcées : on ne sait pas laquelle parlera.
 */
export function amorcerLaVoix(): void {
  dire('');
  if (!lecteur) return;
  lecteur.src = SILENCE;
  void lecteur.play().catch(() => {});
}

/** Rang de la dernière demande : un son redemandé fait taire le précédent. */
let demande = 0;

/** Fait taire ce qui parle et rend le rang de la nouvelle demande. */
function prendreLaParole(): number {
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
  lecteur?.pause();
  return ++demande;
}

/** Joue un son reçu. `false` si le lecteur l'a refusé — pas s'il a été remplacé. */
function jouer(url: string, texte: string): Promise<boolean> {
  if (!lecteur) return Promise.resolve(false);
  lecteur.src = url;
  lecteur.dataset.dit = texte;
  /* `AbortError` : un autre son a pris la place — ce n'est pas une panne, et
     un repli ferait parler deux voix à la fois. */
  return lecteur.play().then(
    () => true,
    (e: unknown) => (e as { name?: string })?.name === 'AbortError',
  );
}

/**
 * Joue le son du serveur ; à défaut, fait dire `texte` par le navigateur.
 * `voixFrancaiseExigee` : un nom de lettre se tait plutôt que d'être dit par
 * une voix étrangère (voir `dire`).
 */
function parler(adresse: string, texte: string, debit: number, voixFrancaiseExigee = false, statique = false): void {
  const navigateur = () => dire(texte, debit, voixFrancaiseExigee);
  if ((!statique && !voixServeur) || !lecteur) return navigateur();
  const moi = prendreLaParole();
  const repli = () => moi === demande && navigateur();
  const patience = new Promise<null>((ok) => setTimeout(ok, PATIENCE_MS, null));
  void Promise.race([sonDe(adresse), patience]).then(async (url) => {
    if (moi !== demande) return;
    if (!url || !(await jouer(url, texte))) repli();
  });
}

/**
 * Dit un mot de dictée, avec la voix de Piper et AUCUNE autre. Pas de délai de
 * patience non plus : il n'y a plus de seconde voix à qui passer la parole. Un
 * son introuvable (hors ligne, mot jamais téléchargé) laisse un silence, que
 * le haut-parleur de la leçon permet de redemander.
 */
export function direMot(mot: string): void {
  const moi = prendreLaParole();
  void sonDe(urlDuMot(mot), true).then((url) => {
    if (url && moi === demande) void jouer(url, mot);
  });
}

/**
 * Dit le NOM d'un caractère (« point », « a accent grave »), pas le caractère :
 * une synthèse reste muette sur « . ». Sans nom connu, le navigateur fait ce
 * qu'il peut du caractère brut — le serveur, lui, ne le dirait pas.
 */
export function direLettre(caractere: string): void {
  const nom = nomDeLettre(caractere);
  if (nom === null) return dire(caractere, DEBIT_LETTRE, true);
  const adresse = sonsLettres[nom];
  if (!adresse) return dire(nom, DEBIT_LETTRE, true);
  parler(adresse, nom, DEBIT_LETTRE, true, true);
}

/**
 * Lit une consigne. Seules celles de `core/consignes.ts` existent côté serveur ;
 * toute autre phrase est dite par le navigateur, sans aller-retour inutile.
 */
export function direConsigne(texte: string): void {
  if (!estUneConsigne(texte)) return dire(texte);
  parler(urlDeLaConsigne(texte), texte, 0.9);
}

/**
 * Pose la question de la voix du serveur DÈS le démarrage de l'app : les
 * consignes du choix du clavier et du guide des doigts se lisent avant même
 * que l'accueil — qui la posait seul — ait été monté une fois.
 */
export function sonderLaVoixDuServeur(): void {
  void demanderAuServeur();
}

/**
 * Fait venir les sons de la liste AVANT que l'enfant n'en ait besoin : le
 * deuxième mot ne doit pas attendre que le serveur le synthétise. Ils passent
 * par la MÊME file que ceux de l'accueil, en tête : demandés tous d'un coup,
 * par-dessus le téléchargement de la bibliothèque, ils dépasseraient le débit
 * de la route, et un mot refusé est un mot muet. Sans stockage, il n'y a pas
 * de file : ils sont gardés en mémoire, comme avant.
 */
export function prechargerLesMots(mots: string[]): void {
  void inventorier().then((cache) => {
    if (cache) garderLesSons(mots, true);
    else for (const mot of mots) void sonDe(urlDuMot(mot), true);
  });
}

/** La lettre sur laquelle l'enfant bute : son nom sera là s'il faut le dire. */
export function prechargerLaLettre(caractere: string): void {
  const nom = nomDeLettre(caractere);
  if (nom && sonsLettres[nom]) void sonDe(sonsLettres[nom]);
}
