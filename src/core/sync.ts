import { listesValides, type Liste } from './listes';
import { CLE, charger, estIntact, sauver, type Sauvegarde } from './storage';
import { cleDe, oublierProfils, remplacerIndex } from './profils';
import { oublierLesSons } from './sonsGardes';
import { fusionner } from './fusion';
import { memeContenu } from './egalite';

/**
 * Synchronisation LOCAL D'ABORD.
 *
 * Règle non négociable : aucun appel réseau ne bloque jamais une leçon. Tout
 * part en arrière-plan, tout échec est silencieux côté enfant, et la file
 * d'attente survit à un rechargement.
 *
 * Depuis que la connexion est obligatoire, « sans compte connecté » n'est plus
 * un état de l'application : il n'y a qu'un seul compte, celui du portail.
 *
 * Depuis #4, les profils sont ceux du COMPTE : leur identifiant serveur est le
 * seul identifiant, le stockage local n'en est que le cache. Il n'y a donc
 * plus de table de liens, plus d'appariement par prénom, et plus d'horodatage
 * local pris à l'instant de la comparaison — c'est celui de la dernière
 * écriture réelle qui décide.
 */

export type ProfilDistant = {
  id: string;
  prenom: string;
  etat: Sauvegarde | null;
  majLe: string | null;
};

export type Compte = { id: string; email: string; name: string };

/** File des envois en attente, gardée entre deux sessions. */
export const CLE_FILE = 'tapeavecmoi.file';
/** Date de la dernière écriture LOCALE, par profil : l'arbitre de la fusion. */
export const CLE_MAJ = 'tapeavecmoi.maj';
/** Le compte de la dernière session CONNUE : ce qui permet de démarrer hors ligne. */
export const CLE_COMPTE = 'tapeavecmoi.compte';
/** La bibliothèque telle que le serveur l'a dite, pour la jouer sans réseau. */
export const CLE_LISTES = 'tapeavecmoi.listes';

type EnAttente = { profilDistant: string; etat: Sauvegarde; majLe: string };

/**
 * File de repli EN MÉMOIRE, pour la session en cours (#55).
 *
 * Quand le stockage refuse d'écrire — quota saturé, navigation privée —, la
 * file relue depuis `CLE_FILE` est vide : l'envoi n'était pas différé, il
 * n'existait plus, et `enAttente()` annonçait zéro au parent. Ce qui n'a pas pu
 * être persisté reste donc ici, envoyable et COMPTÉ, jusqu'au rechargement.
 */
let fileMemoire: EnAttente[] | null = null;
/** Dernière fusion acceptée : protège aussi une vue React encore en mémoire. */
const fusionsAcceptees = new Map<string, { etat: Sauvegarde; majLe: string }>();
const auditeursFusion = new Map<string, Set<(avant: Sauvegarde, apres: Sauvegarde) => void>>();

export function ecouterFusion(id: string, fn: (avant: Sauvegarde, apres: Sauvegarde) => void): () => void {
  const ensemble = auditeursFusion.get(id) ?? new Set();
  ensemble.add(fn);
  auditeursFusion.set(id, ensemble);
  return () => {
    ensemble.delete(fn);
    if (ensemble.size === 0) auditeursFusion.delete(id);
  };
}

/** La file : celle de la mémoire tant que le stockage n'en a pas voulu. */
const lireFile = (): EnAttente[] => fileMemoire ?? lire<EnAttente[]>(CLE_FILE, []);

/**
 * Repart d'une session vierge. La file de repli n'appartient qu'à la session
 * en cours : la déconnexion la jette, et un test qui change de stockage aussi.
 */
export const oublierFileMemoire = (): void => {
  fileMemoire = null;
  fusionsAcceptees.clear();
};

/** Écrit la file, et la garde en mémoire si le stockage l'a refusée. */
function ecrireFile(file: EnAttente[]): void {
  fileMemoire = ecrire(CLE_FILE, file) ? null : file;
}

function lire<T>(cle: string, defaut: T): T {
  try {
    const brut = localStorage.getItem(cle);
    return brut ? (JSON.parse(brut) as T) : defaut;
  } catch {
    return defaut;
  }
}

/** `true` si l'écriture a bien eu lieu. Le retour COMPTE : un stockage plein
    avalait l'erreur, et l'appelant croyait avoir persisté (#55). */
function ecrire(cle: string, valeur: unknown): boolean {
  try {
    localStorage.setItem(cle, JSON.stringify(valeur));
    return true;
  } catch (erreur) {
    /* Aucune trace, nulle part : c'était le premier problème. Le parent ne lit
       pas la console, mais celui qui cherche la panne, si. */
    console.warn(`[tapeavecmoi] écriture refusée sur ${cle}`, erreur);
    return false;
  }
}

function effacer(cle: string): void {
  try {
    localStorage.removeItem(cle);
  } catch {
    /* rien à effacer */
  }
}

/**
 * `true` si ce profil a une progression LISIBLE en cache sur cet appareil.
 *
 * « La clé existe » ne suffit pas (#54) : une écriture interrompue laisse une
 * clé tronquée, sans backup — `sauver` n'en écrit un que si le précédent était
 * intact. `charger` retombe alors sur les DÉFAUTS, et le garde-fou d'en
 * dessous, qui existe exactement pour ce cas, était contourné : les défauts
 * partaient au serveur comme un choix du parent et écrasaient sa disposition
 * sur tous ses appareils.
 */
function copieLocale(cle: string): boolean {
  return estIntact(lire<unknown>(cle, null)) || estIntact(lire<unknown>(`${cle}.backup`, null));
}

/**
 * Oublie l'horodatage local d'un profil. `CLE_MAJ` est une clé SÉPARÉE : elle
 * survit à la sauvegarde qu'elle datait, et la laisser ferait passer pour
 * « récent » ce qui n'est plus qu'un repli sur les valeurs par défaut.
 */
function oublierMaj(id: string): void {
  const tout = lire<Record<string, string>>(CLE_MAJ, {});
  if (!(id in tout)) return;
  delete tout[id];
  ecrire(CLE_MAJ, tout);
}

/** Horodatage de la dernière écriture locale d'un profil, ou `null`. */
function majLocale(id: string): number | null {
  const iso = lire<Record<string, string>>(CLE_MAJ, {})[id];
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(t) ? t : null;
}

/**
 * Le serveur n'a pas répondu du tout — par opposition à « il a répondu, et sa
 * réponse est une erreur ». Sans `statut`, personne n'a parlé : c'est la
 * définition de « hors ligne » dans ce module, et la seule situation où l'on
 * se rabat sur ce qui est gardé ici.
 */
const estHorsLigne = (erreur: unknown): boolean =>
  (erreur as { statut?: number } | null)?.statut === undefined;

async function json<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(8_000),
    ...init,
  });
  if (!r.ok) {
    /* Le serveur dit PRÉCISÉMENT ce qui ne va pas (`code`) : le jeter obligeait
       l'écran à inventer une explication, et il en inventait une fausse. */
    const corps = (await r.json().catch(() => null)) as { code?: string } | null;
    throw Object.assign(new Error(`${init?.method ?? 'GET'} ${url} → ${r.status}`), {
      statut: r.status,
      code: corps?.code,
    });
  }
  return (await r.json()) as T;
}

/* ------------------------------------------------------------------ compte */

/**
 * Ce que le serveur sait faire. Le portail le demande AVANT de dessiner :
 * proposer « Continuer avec Google » là où le fournisseur n'est pas configuré
 * mènerait à une erreur, et l'enfant n'a personne pour la lui expliquer.
 *
 * En cas de silence du serveur, on répond « non » : mieux vaut un chemin de
 * moins qu'un bouton mort.
 */
export const googleDisponible = (): Promise<boolean> =>
  json<{ google: boolean }>('/api/config')
    .then((c) => c.google)
    .catch(() => false);

/**
 * Ce qui tourne, en une ligne, pour l'adulte qui a l'appareil sous les yeux
 * (#105). Le numéro du paquet ne suffit pas : c'est l'heure de démarrage qui
 * change d'un déploiement à l'autre, et le commit qui dit lequel.
 *
 * Serveur muet — hors ligne, ou client servi sans API — : chaîne vide, et le
 * pied de page disparaît. Une version inventée serait pire que pas de version.
 */
export const versionServeur = (): Promise<string> =>
  json<{ version: string; commit: string | null; demarre: string }>('/api/health')
    .then(({ version, commit, demarre }) => {
      const heure = new Date(demarre);
      const quand = Number.isNaN(heure.getTime())
        ? null
        : heure.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
      return ['version ' + version, commit, quand && 'en ligne depuis le ' + quand]
        .filter(Boolean)
        .join(' · ');
    })
    .catch(() => '');

/**
 * Part vers Google. Ce n'est PAS une simple adresse à mettre dans un lien : il
 * n'existe pas de `GET /sign-in/google`. Better Auth attend un POST sur
 * `/sign-in/social`, avec le fournisseur en corps, et répond l'adresse chez
 * Google vers laquelle envoyer le navigateur — c'est elle qui porte l'état
 * anti-rejeu de la requête.
 *
 * Vérifié dans les types du paquet, pas dans une documentation : les chemins
 * réellement montés y sont `/sign-in/email`, `/sign-in/social`, et rien qui
 * porte le nom d'un fournisseur.
 */
export const CHEMIN_GOOGLE = '/api/auth/sign-in/social';

/**
 * Ce qui, dans l'adresse, dit qu'on revient d'un rattachement. Google nous
 * ramène à la racine ; sans ce marqueur, l'application n'aurait aucun moyen de
 * savoir qu'il faut rouvrir l'espace parent et dire ce qui s'est passé.
 */
export const MARQUEUR_RATTACHEMENT = 'rattachement';

/**
 * Les méthodes par lesquelles ce compte peut s'ouvrir. Better Auth appelle
 * « compte » ce que nous appelons une MÉTHODE : une ligne par fournisseur, plus
 * `credential` pour le mot de passe.
 */
export const methodesDeConnexion = (): Promise<string[]> =>
  json<{ providerId: string }[]>('/api/auth/list-accounts').then((m) =>
    m.map((c) => c.providerId),
  );

/**
 * Rattache Google au compte DÉJÀ OUVERT (#32). C'est le « déjà ouvert » qui
 * fait toute la sûreté : il faut être dans le compte pour y ajouter une
 * méthode, donc personne ne rattache ce à quoi il n'a pas accès.
 *
 * La session est exigée par le serveur (`requireHeaders`), et l'adresse du
 * compte Google devra correspondre à celle du compte ouvert.
 */
export const rattacherGoogle = async (): Promise<void> => {
  const { url } = await json<{ url: string }>('/api/auth/link-social', {
    method: 'POST',
    body: JSON.stringify({
      provider: 'google',
      callbackURL: `/?${MARQUEUR_RATTACHEMENT}=fait`,
      /* SANS ce `errorCallbackURL`, un refus — une adresse Google qui n'est
         pas la sienne, par exemple — emmenait le parent sur la page d'erreur
         de Better Auth, HORS de l'application. Il n'avait plus qu'un bouton
         « retour » pour comprendre. Il revient maintenant ici, avec le motif
         en paramètre. */
      errorCallbackURL: `/?${MARQUEUR_RATTACHEMENT}=echec`,
    }),
  });
  location.href = url;
};

export const partirVersGoogle = async (): Promise<void> => {
  const { url } = await json<{ url: string }>(CHEMIN_GOOGLE, {
    method: 'POST',
    /* On revient à la racine : c'est le portail qui décidera, session en main,
       s'il faut montrer « Qui joue ? » ou l'accueil. */
    body: JSON.stringify({ provider: 'google', callbackURL: '/', errorCallbackURL: '/' }),
  });
  location.href = url;
};

/** Le compte de la dernière session connue sur cet appareil, ou `null`. */
export const compteEnCache = (): Compte | null => lire<Compte | null>(CLE_COMPTE, null);

/**
 * La session n'a plus cours : on oublie le compte ET sa bibliothèque. Un autre
 * parent peut se connecter sur cet appareil, et il n'a rien à savoir des mots
 * que la famille d'avant avait préparés.
 *
 * Les PROGRESSIONS et la file, elles, restent : elles peuvent contenir du
 * travail que le serveur n'a pas encore reçu, et une session expirée n'est pas
 * une raison de le détruire. Une liste, au contraire, ne se perd jamais — le
 * serveur en a la seule copie qui compte.
 */
function oublierLeCompte(): void {
  effacer(CLE_COMPTE);
  effacer(CLE_LISTES);
  // les sons des dictées portent les mots de la bibliothèque : ils la suivent
  oublierLesSons();
}

/**
 * Qui est connecté ? Le serveur fait foi DÈS QU'IL RÉPOND — c'est lui qui sait
 * si la session a expiré, et sa réponse efface alors le souvenir.
 *
 * Mais « le serveur n'a pas répondu » et « il n'y a pas de session » sont deux
 * faits différents, et les confondre renvoyait au formulaire de connexion un
 * parent parfaitement connecté dès que le train entrait dans un tunnel (#3).
 * Sans réseau, on repart donc du dernier compte CONNU. Un appareil qui n'en a
 * jamais vu n'en invente pas : le portail reprend la main et dit qu'il ne
 * joint pas le serveur.
 */
export async function compteCourant(): Promise<Compte | null> {
  try {
    const s = await json<{ user?: Compte } | null>('/api/auth/get-session');
    const brut = s?.user ?? null;
    if (!brut) {
      oublierLeCompte();
      return null;
    }
    /* On garde les TROIS champs dont l'écran a besoin, choisis un par un. Le
       serveur en renvoie davantage (adresse vérifiée, image, dates) : les
       recopier tels quels laisserait au repos, sur la machine familiale, tout
       ce que Better Auth décidera d'ajouter un jour. */
    const compte: Compte = { id: brut.id, email: brut.email, name: brut.name };
    ecrire(CLE_COMPTE, compte);
    return compte;
  } catch (erreur) {
    /* Une réponse d'ERREUR du serveur est une réponse : lui aussi sait. Seule
       l'absence de réponse (pas de `statut`) vaut « hors ligne ». */
    if (!estHorsLigne(erreur)) {
      oublierLeCompte();
      return null;
    }
    return compteEnCache();
  }
}

/* Une session qui vient d'être ouverte est CONNUE : on la retient tout de
   suite, pour que le prochain démarrage sans réseau la retrouve. */
const retenir = async (p: Promise<{ user: Compte }>) => {
  const r = await p;
  ecrire(CLE_COMPTE, r.user);
  return r;
};

export const creerCompte = (email: string, motDePasse: string, nom: string) =>
  retenir(
    json<{ user: Compte }>('/api/auth/sign-up/email', {
      method: 'POST',
      body: JSON.stringify({ email, password: motDePasse, name: nom }),
    }),
  );

export const connecter = (email: string, motDePasse: string) =>
  retenir(
    json<{ user: Compte }>('/api/auth/sign-in/email', {
      method: 'POST',
      body: JSON.stringify({ email, password: motDePasse }),
    }),
  );

/**
 * Tout ce que cet appareil savait du compte qui part : le compte lui-même, sa
 * bibliothèque, les profils, leurs progressions, et ce qui restait à envoyer.
 *
 * UNE seule définition, partagée par la déconnexion et par la suppression du
 * compte. Deux copies d'une séquence de destruction finiraient par diverger, et
 * celle qu'on oublierait de mettre à jour laisserait derrière elle exactement
 * ce qu'elle promet d'effacer.
 */
function oublierTout(): void {
  oublierLeCompte();
  /* La file de repli part avec le reste : la donner à la session suivante,
     c'est donner le travail d'un enfant au compte d'une autre famille. */
  oublierFileMemoire();
  effacer(CLE_FILE);
  effacer(CLE_MAJ);
  oublierProfils();
}

/**
 * Déconnexion. Le cache appartient au compte qui part : profils ET
 * progressions s'en vont avec lui, ainsi que ce qui restait à envoyer — le
 * pousser sous la prochaine session le donnerait au mauvais compte.
 */
export const deconnecter = async () => {
  await json('/api/auth/sign-out', { method: 'POST', body: '{}' });
  oublierTout();
};

/* ----------------------------------------------------------------- profils */

export const profilsDistants = () =>
  json<{ profils: ProfilDistant[] }>('/api/profils').then((r) => r.profils);

export const creerProfilDistant = (prenom: string) =>
  json<{ id: string; prenom: string }>('/api/profils', {
    method: 'POST',
    body: JSON.stringify({ prenom }),
  });

export const renommerProfilDistant = (id: string, prenom: string) =>
  json<{ id: string; prenom: string }>(`/api/profils/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ prenom }),
  });

export const supprimerProfilDistant = (id: string) =>
  json(`/api/profils/${id}`, { method: 'DELETE' });

/**
 * Supprime le compte et tout ce qu'il contient (#6). Le stockage local part
 * ensuite, en entier : garder la progression d'enfants qui n'existent plus
 * ferait revenir leurs prénoms sur l'écran du prochain compte ouvert ici.
 *
 * La route ne prend pas d'identifiant — elle supprime celui de la session.
 */
export const supprimerLeCompte = async () => {
  await json('/api/compte', { method: 'DELETE' });
  oublierTout();
};

/* ------------------------------------------------------- clé Anthropic */

/** Ce que le serveur dit de la clé du compte : jamais la clé, au plus sa fin. */
export type EtatCle = { enregistree: false } | { enregistree: true; fin: string };

export const cleAnthropicDistante = () => json<EtatCle>('/api/compte/cle-anthropic');

/* Le serveur VÉRIFIE la clé auprès d'Anthropic avant de répondre : plus long
   que les 8 s d'un appel ordinaire. */
export const enregistrerCleAnthropic = (cle: string) =>
  json<EtatCle>('/api/compte/cle-anthropic', {
    method: 'PUT',
    body: JSON.stringify({ cle }),
    signal: AbortSignal.timeout(20_000),
  });

export const retirerCleAnthropic = () =>
  json<EtatCle>('/api/compte/cle-anthropic', { method: 'DELETE' });

/* ------------------------------------------------------------- bibliothèque */

/**
 * Les listes du COMPTE, avec un cache en LECTURE SEULE (#11).
 *
 * Le serveur fait foi dès qu'il répond : sa réponse remplace le cache, donc une
 * liste supprimée sur la tablette disparaît aussi d'ici. Quand il ne répond
 * pas, on rend la dernière bibliothèque connue — l'enfant retrouve ses cartes
 * dans le train.
 *
 * Le cache ne se remplit QUE de ce que le serveur a dit. Aucune intention
 * locale n'y entre, et aucune modification n'est mise en file : ce serait la
 * porte ouverte aux conflits d'édition (deux appareils qui renomment la même
 * liste) pour un cas qui n'arrivera pas — préparer une liste est un geste
 * posé, à la maison.
 */
export async function listesDistantes(): Promise<Liste[]> {
  try {
    const { listes } = await json<{ listes: unknown }>('/api/listes');
    /* On garde ce qu'on a VÉRIFIÉ, jamais le corps brut : une réponse tronquée
       écrirait « undefined » et détruirait en silence la bibliothèque gardée. */
    const saines = listesValides(listes);
    ecrire(CLE_LISTES, saines);
    return saines;
  } catch (erreur) {
    /* Une réponse d'ERREUR est une réponse, et on la laisse remonter à
       l'écran : servir le cache sur un 500 ferait passer une panne pour un
       fonctionnement normal. Seule l'absence de réponse vaut « hors ligne ». */
    if (!estHorsLigne(erreur)) throw erreur;
    return listesEnCache();
  }
}

/** La dernière bibliothèque connue de cet appareil, relue avec méfiance. */
const listesEnCache = (): Liste[] => listesValides(lire<unknown>(CLE_LISTES, []));

export const creerListeDistante = (nom: string, mots: string[]) =>
  json<Liste>('/api/listes', { method: 'POST', body: JSON.stringify({ nom, mots }) });

export const modifierListeDistante = (id: string, nom: string, mots: string[]) =>
  json<Liste>(`/api/listes/${id}`, { method: 'PUT', body: JSON.stringify({ nom, mots }) });

export const supprimerListeDistante = (id: string) =>
  json(`/api/listes/${id}`, { method: 'DELETE' });

/* ------------------------------------------------------------------- envoi */

const memeEntree = (a: EnAttente, b: EnAttente): boolean =>
  a.profilDistant === b.profilDistant && a.majLe === b.majLe && memeContenu(a.etat, b.etat);

/** La fusion doit être durable AVANT le PUT : son accusé peut se perdre. */
function preparerFusion(avant: EnAttente, fusion: EnAttente): void {
  const file = lireFile();
  const nouveau = file.find((e) => e.profilDistant === avant.profilDistant && !memeEntree(e, avant));
  const aGarder = nouveau ? {
    ...nouveau,
    etat: fusionner(
      { etat: fusion.etat, majLe: Date.parse(fusion.majLe) },
      { etat: nouveau.etat, majLe: Math.max(Date.parse(nouveau.majLe), Date.parse(fusion.majLe) + 1) },
    ),
  } : fusion;
  ecrireFile(file.map((e) => memeEntree(e, avant) || e === nouveau ? aGarder : e));
  sauver(aGarder.etat, cleDe(avant.profilDistant));
  for (const fn of auditeursFusion.get(avant.profilDistant) ?? []) {
    try { fn(avant.etat, aGarder.etat); }
    catch (erreur) { console.warn('[tapeavecmoi] notification de fusion impossible', erreur); }
  }
}

async function envoyer(e: EnAttente): Promise<{ accepte: { etat: Sauvegarde; majLe: string } | null; transmis: EnAttente }> {
  try {
    await json(`/api/profils/${e.profilDistant}/progression`, {
      method: 'PUT',
      body: JSON.stringify({ etat: e.etat, majLe: e.majLe }),
    });
    return { accepte: null, transmis: e };
  } catch (erreur) {
    /* 409 : le serveur a plus récent. On refait la fusion et on rejoue UNE
       fois — jamais de boucle, l'enfant est en train de taper. */
    if ((erreur as { statut?: number }).statut !== 409) throw erreur;
    const distant = (await profilsDistants()).find((p) => p.id === e.profilDistant);
    if (!distant?.etat || !distant.majLe) throw erreur;
    const fusionne = fusionner(
      { etat: e.etat, majLe: Date.parse(e.majLe) },
      { etat: distant.etat, majLe: Date.parse(distant.majLe) },
    );
    /* STRICTEMENT plus récent que ce qu'on vient de fusionner : daté à
       `Date.now()`, le rejeu se faisait refuser à son tour dès que l'horloge
       du serveur avançait sur celle de l'appareil — la fusion était faite,
       puis jetée. */
    const majLe = new Date(Math.max(Date.now(), Date.parse(distant.majLe) + 1)).toISOString();
    const transmis = { ...e, etat: fusionne, majLe };
    preparerFusion(e, transmis);
    let accuse: { majLe: string };
    try {
      accuse = await json<{ majLe: string }>(`/api/profils/${e.profilDistant}/progression`, {
        method: 'PUT',
        body: JSON.stringify({ etat: fusionne, majLe }),
      });
    } catch (echec) {
      /* Le second PUT peut aussi être définitivement refusé. La vidange doit
         alors retirer la version fusionnée, pas l'ancienne entrée remplacée. */
      throw Object.assign(echec as Error, { transmis });
    }
    return { accepte: { etat: fusionne, majLe: accuse.majLe }, transmis };
  }
}

/* Une seule vidange à la fois : deux appels concurrents envoyaient deux fois
   le même état, et la lecture qui suivait pouvait tomber entre les deux. */
let enCours: Promise<void> = Promise.resolve();

/** Vide la file. Silencieux : ce qui ne part pas reste en attente. */
export function viderLaFile(): Promise<void> {
  enCours = enCours.then(vidange, vidange);
  return enCours;
}

async function vidange(): Promise<void> {
  while (lireFile().length > 0) {
    const premier = lireFile()[0];
    let resultat: Awaited<ReturnType<typeof envoyer>> | null = null;
    let refuse: EnAttente | null = null;
    try {
      resultat = await envoyer(premier);
    } catch (erreur) {
      const statut = (erreur as { statut?: number }).statut;
      /* 400 et 404 : le serveur n'en voudra JAMAIS (profil supprimé sur un
         autre appareil, état illisible). Le garder en tête de file bloquerait
         toutes les progressions suivantes, pour toujours — un seul envoi
         mort-né condamnait la synchronisation de la famille entière. */
      if (statut !== 400 && statut !== 404) return; // hors ligne : on réessaiera
      refuse = (erreur as { transmis?: EnAttente }).transmis ?? premier;
    }
    /* Relire APRÈS l'attente réseau : pousser a pu remplacer cette entrée.
       Une réponse à l'ancien état n'acquitte jamais la nouvelle intention. */
    const courant = lireFile();
    let suite = courant.filter((e) => !memeEntree(e, resultat?.transmis ?? refuse ?? premier));
    const accepte = resultat?.accepte;
    if (accepte) {
      fusionsAcceptees.set(premier.profilDistant, accepte);
      const nouveau = suite.find((e) => e.profilDistant === premier.profilDistant);
      let etatLocal = accepte.etat;
      if (nouveau) {
        const fusionne = fusionner(
          { etat: accepte.etat, majLe: Date.parse(accepte.majLe) },
          { etat: nouveau.etat, majLe: Math.max(Date.parse(nouveau.majLe), Date.parse(accepte.majLe) + 1) },
        );
        suite = suite.map((e) => e === nouveau ? { ...e, etat: fusionne } : e);
        sauver(fusionne, cleDe(premier.profilDistant));
        etatLocal = fusionne;
      } else {
        sauver(accepte.etat, cleDe(premier.profilDistant));
      }
      for (const fn of auditeursFusion.get(premier.profilDistant) ?? []) {
        try { fn(premier.etat, etatLocal); }
        catch (erreur) { console.warn('[tapeavecmoi] notification de fusion impossible', erreur); }
      }
    }
    ecrireFile(suite);
  }
}

/**
 * Met une progression en file et tente de l'envoyer. Ne lève JAMAIS : appelée
 * depuis la boucle de jeu, elle doit être invisible quand le réseau manque.
 *
 * `idProfil` est l'identifiant SERVEUR du profil : c'est le seul qu'il y ait.
 */
export function pousser(idProfil: string, etat: Sauvegarde): Promise<void> {
  if (!estIntact(etat)) return Promise.resolve();
  const precedente = fusionsAcceptees.get(idProfil);
  const horodatage = Math.max(Date.now(), precedente ? Date.parse(precedente.majLe) + 1 : 0);
  const majLe = new Date(horodatage).toISOString();
  if (precedente) {
    etat = fusionner(
      { etat: precedente.etat, majLe: Date.parse(precedente.majLe) },
      { etat, majLe: horodatage },
    );
    sauver(etat, cleDe(idProfil));
  }
  /* L'écriture locale est datée ICI, à l'instant où elle a lieu. La fusion la
     comparera à celle du serveur — et non plus à `Date.now()`, qui faisait
     gagner cet appareil à tous les coups, y compris sur des préférences
     changées ailleurs il y a une minute. */
  ecrire(CLE_MAJ, { ...lire<Record<string, string>>(CLE_MAJ, {}), [idProfil]: majLe });
  /* Une seule entrée par profil : la plus récente remplace la précédente,
     inutile de rejouer dix états intermédiaires. */
  const file = lireFile().filter((e) => e.profilDistant !== idProfil);
  file.push({ profilDistant: idProfil, etat, majLe });
  ecrireFile(file);
  return viderLaFile();
}

/** Nombre d'envois encore en attente : affiché au parent, jamais à l'enfant. */
export const enAttente = (): number => lireFile().length;

/**
 * REPRISE, une seule fois, de la progression d'AVANT les identifiants serveur.
 *
 * Un appareil qui a joué avant que la connexion ne devienne obligatoire garde
 * sa progression sous la clé historique `tapeavecmoi.v1`, et personne ne l'a
 * jamais envoyée au compte : sans reprise, l'enfant recommencerait à zéro et
 * la déconnexion finirait par effacer son travail.
 *
 * Elle rejoint le PREMIER enfant créé après la mise à jour, puis la clé
 * historique disparaît — une fois, sans appariement par prénom et sans table
 * de liens. Un appareil qui avait PLUSIEURS enfants locaux ne peut pas être
 * démêlé sans réinventer cet appariement : seul le premier est repris.
 */
export function adopterProgressionHistorique(idProfil: string): Promise<void> {
  /* On juge la valeur BRUTE, pas ce que `charger` en fait : celui-ci rend les
     défauts quand la clé est illisible, et adopter des défauts effacerait la
     clé historique en faisant croire à une reprise. */
  const brut = lire<unknown>(CLE, null) ?? lire<unknown>(`${CLE}.backup`, null);
  if (!estIntact(brut)) return Promise.resolve();
  const historique = charger(CLE);
  sauver(historique, cleDe(idProfil));
  effacer(CLE);
  effacer(`${CLE}.backup`);
  return pousser(idProfil, historique);
}

/**
 * Au démarrage : on prend la liste des profils DU COMPTE, on l'écrit dans le
 * cache, et on réconcilie chaque progression — « le plus avancé gagne » pour
 * les acquis, « le plus récent gagne » pour les préférences.
 *
 * C'est le seul moment où l'app écrit dans le stockage d'un autre profil que
 * celui en cours de jeu ; il n'y a alors aucune leçon en train de tourner.
 *
 * UNE SEULE exécution à la fois, et les appels concurrents rejoignent celle
 * qui court : le montage double de `StrictMode` en lançait deux en parallèle.
 */
let synchro: Promise<void> | null = null;

export function synchroniserProfils(): Promise<void> {
  if (!synchro) {
    synchro = reconcilier().finally(() => {
      synchro = null;
    });
  }
  return synchro;
}

/**
 * Empreinte stable d'un état : deux objets aux mêmes champs se comparent
 * égaux quel que soit l'ordre dans lequel ils ont été construits (`fusionner`
 * et `valider` ne les écrivent pas dans le même ordre).
 */
function empreinte(v: unknown): string {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return JSON.stringify(v) ?? 'null';
  const o = v as Record<string, unknown>;
  return `{${Object.keys(o)
    .sort()
    .map((c) => `${JSON.stringify(c)}:${empreinte(o[c])}`)
    .join(',')}}`;
}

async function reconcilier(): Promise<void> {
  const distants = await profilsDistants();
  remplacerIndex(distants.map((d) => ({ id: d.id, nom: d.prenom })));

  for (const d of distants) {
    try {
      await reconcilierUn(d);
    } catch (erreur) {
      /* Un profil en difficulté ne coûte RIEN aux suivants (#53). L'exception
         — `empreinte` qui déborde la pile sur une entrée pathologique, par
         exemple — arrêtait la boucle : le premier enfant en travers privait
         toute la fratrie de synchronisation, sans un message. */
      console.warn(`[tapeavecmoi] profil ${d.id} non réconcilié`, erreur);
    }
  }
}

async function reconcilierUn(d: ProfilDistant): Promise<void> {
  const cle = cleDe(d.id);
  const majIci = majLocale(d.id);

  /* Aucune copie LISIBLE ici : le serveur fait foi, sans fusion — fusionner
     avec des valeurs par défaut effacerait ses préférences. */
  if (!copieLocale(cle)) {
    if (d.etat) sauver(d.etat, cle);
    oublierMaj(d.id);
    return;
  }

  const ici = charger(cle);
  if (!d.etat || !d.majLe) {
    await pousser(d.id, ici);
    return;
  }

  /* Une copie locale SANS horodatage (clé perdue, stockage plein au mauvais
     moment) est datée « très vieille » plutôt qu'écrasée : ses acquis sont
     gardés, et ce sont les préférences du serveur qui gagnent. */
  const fusionne = fusionner(
    { etat: ici, majLe: majIci ?? 0 },
    { etat: d.etat, majLe: Date.parse(d.majLe) },
  );
  sauver(fusionne, cle);
  /* On ne renvoie que ce que le serveur ne sait pas déjà : au démarrage,
     trois appareils identiques n'ont rien à se dire. */
  if (empreinte(fusionne) !== empreinte(d.etat)) await pousser(d.id, fusionne);
}
