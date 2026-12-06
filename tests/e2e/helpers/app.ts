import { expect, type Page } from '@playwright/test';
import { courrielUnique } from '../../helpers/courriel';
import type { IdDisposition } from '../../../src/core/layouts';

export { courrielUnique } from '../../helpers/courriel';

export const MDP_TEST = 'motdepasse-solide';

/**
 * Inscrit un compte parent par l'API et pose le cookie de session dans le
 * contexte. La connexion est OBLIGATOIRE : sans cet appel, tout parcours
 * s'arrête sur le portail. `page.request` partage le pot à cookies du
 * contexte, donc la page suivante est déjà connectée.
 */
export async function inscrit(page: Page, email = courrielUnique()): Promise<string> {
  const r = await page.request.post('/api/auth/sign-up/email', {
    data: { email, password: MDP_TEST, name: 'Parent' },
  });
  if (!r.ok()) throw new Error(`inscription impossible (${r.status()}) — API ou base absente ?`);
  return email;
}

/** Rejoint un compte DÉJÀ créé — le second appareil d'une même famille. */
export async function connecte(page: Page, email: string): Promise<void> {
  const r = await page.request.post('/api/auth/sign-in/email', {
    data: { email, password: MDP_TEST },
  });
  if (!r.ok()) throw new Error(`connexion impossible (${r.status()}) pour ${email}`);
}

/**
 * Garantit une session, sans en imposer une : un test qui s'est déjà connecté
 * à un compte précis garde le sien. C'est ce que `ouvrir` appelle, pour que
 * tout parcours franchisse le portail sans avoir à y penser.
 */
export async function assureConnexion(page: Page): Promise<void> {
  const r = await page.request.get('/api/auth/get-session');
  const session = r.ok() ? ((await r.json().catch(() => null)) as { user?: unknown } | null) : null;
  if (!session?.user) await inscrit(page);
}

/** Identifiant SERVEUR du profil que ce test joue. */
const profilDe = new WeakMap<Page, string>();

/**
 * Le profil enfant du parcours. Depuis #4, il appartient au COMPTE : c'est le
 * serveur qui lui donne son identifiant, et la progression locale n'est plus
 * qu'un cache indexé par cet identifiant. Un compte qui en a déjà un le garde
 * — c'est ce qui fait du second navigateur le second APPAREIL d'une famille,
 * et non une seconde famille.
 */
export async function assureProfil(page: Page, prenom = 'Joueur 1'): Promise<string> {
  const liste = await page.request.get('/api/profils');
  if (liste.ok()) {
    const { profils } = (await liste.json()) as { profils: { id: string }[] };
    if (profils.length > 0) {
      profilDe.set(page, profils[0].id);
      return profils[0].id;
    }
  }
  const r = await page.request.post('/api/profils', { data: { prenom } });
  if (!r.ok()) throw new Error(`création du profil impossible (${r.status()}) — API absente ?`);
  const { id } = (await r.json()) as { id: string };
  profilDe.set(page, id);
  return id;
}

/**
 * Une liste de la bibliothèque du foyer, posée par l'API. Le parcours de
 * création par l'écran est couvert par `bibliotheque.spec.ts` ; les tests qui
 * veulent seulement JOUER une liste n'ont pas à le rejouer.
 */
export async function creeListe(page: Page, nom: string, mots: string[]): Promise<string> {
  const r = await page.request.post('/api/listes', { data: { nom, mots } });
  if (!r.ok()) throw new Error(`création de liste impossible (${r.status()})`);
  return ((await r.json()) as { id: string }).id;
}

/** Rend à l'app son entrée réelle : le choix du mode, dès le prochain chargement. */
export const avecChoixDuMode = (page: Page) =>
  page.addInitScript(() => {
    (globalThis as { __entreeDirecte?: boolean }).__entreeDirecte = false;
  });

/** Clé de progression du profil joué par ce test. */
export function cleProfil(page: Page): string {
  const id = profilDe.get(page);
  if (!id) throw new Error('aucun profil : passer par ouvrir() ou assureProfil()');
  return `tapeavecmoi.v1.${id}`;
}

/** Le cache local d'un appareil qui connaît déjà ce profil du compte. */
function graineProfil(page: Page, id: string, nom: string) {
  return page.addInitScript(
    ([idProfil, prenom]) => {
      localStorage.setItem(
        'tapeavecmoi.profils',
        JSON.stringify({ version: 2, actif: idProfil, liste: [{ id: idProfil, nom: prenom }] }),
      );
      /* Presque tous les parcours visent l'orthographe : ils y entrent sans
         passer par le choix du mode. Ceux qui visent ce choix appellent
         `avecChoixDuMode` avant de recharger. */
      (globalThis as { __entreeDirecte?: boolean }).__entreeDirecte = true;
    },
    [id, nom] as [string, string],
  );
}

/** Progression déjà en place : on démarre sur V1, pas sur l'onboarding. */
/**
 * Place l'enfant à une étape donnée, dans un parcours donné.
 *
 * Écrit le format v2 : la progression y est indexée par couple
 * parcours × disposition et va jusqu'à la dixième étape. Le champ `palier`
 * n'est plus qu'un MIROIR pour les clients d'avant, borné au septième — s'en
 * servir pour placer l'enfant le ramenait silencieusement à l'étape 7, et
 * aucun test ne pouvait atteindre les chiffres ni la ponctuation.
 */
export async function ouvrir(
  page: Page,
  id: IdDisposition = 'fr-FR',
  etape = 1,
  sons = false,
  prenom = 'Joueur 1',
  parcours: 'decouverte' | 'dactylo' = 'decouverte',
  lecons = 0,
  /* Durée de la leçon, en millisecondes. Quatre secondes suffisent pour qu'une
     leçon se termine en quelques exercices ; un test qui déroule une séquence
     précise — le piège de la Majuscule, par exemple — en demande davantage. */
  dureeLeconMs = 4_000,
): Promise<void> {
  await assureConnexion(page);
  const idProfil = await assureProfil(page, prenom);
  await graineProfil(page, idProfil, prenom);
  /* Une leçon dure douze minutes en vrai. Le harnais la raccourcit — sans quoi
     chaque test attendrait douze minutes pour voir l'écran de fin. */
  await page.addInitScript((ms) => {
    (globalThis as { __dureeLeconMs?: number }).__dureeLeconMs = ms as number;
    /* L'espace parent est gardé par une question réservée aux adultes. Les
       parcours qui VISENT cet espace n'ont pas à refaire une multiplication à
       chaque ouverture ; la porte elle-même est exercée par sa propre spec,
       qui n'appelle pas ce harnais. */
    (globalThis as { __porteAdulteOuverte?: boolean }).__porteAdulteOuverte = true;
  }, dureeLeconMs);
  await page.addInitScript(
    ([cle, disposition, niveau, avecSons, quelParcours, dejaFaites]) => {
      const cleProgression = `${quelParcours}:${disposition}`;
      localStorage.setItem(
        cle as string,
        JSON.stringify({
          version: 1,
          modele: 2,
          parcours: quelParcours,
          disposition,
          dispositionChoisieALaMain: true,
          progressions: {
            [cleProgression]: { etape: niveau, leconsSurEtape: dejaFaites },
          },
          // miroir pour un client resté sur l'ancien bundle
          palier: Math.min(niveau as number, 7),
          blocsSurPalier: dejaFaites,
          bloc: 1,
          maitrise: {},
          guideDoigtVu: true,
          reglages: { sons: avecSons, texteEspace: false, animationsDouces: false },
        }),
      );
      /* Cet appareil a VRAIMENT écrit cette progression, à l'instant : c'est
         cette date que la réconciliation compare à celle du serveur. Sans
         elle, le serveur ferait foi sans fusion. */
      localStorage.setItem(
        'tapeavecmoi.maj',
        JSON.stringify({ [String(cle).replace('tapeavecmoi.v1.', '')]: new Date().toISOString() }),
      );
    },
    [cleProfil(page), id, etape, sons, parcours, lecons] as [
      string,
      IdDisposition,
      number,
      boolean,
      string,
      number,
    ],
  );
  await page.goto('/');
  await page.waitForSelector('body[data-vue="V1"]');
}

/** Onboarding complet : aucune progression, l'app ouvre sur V2. */
export async function ouvrirNeuf(page: Page): Promise<void> {
  await assureConnexion(page);
  const idProfil = await assureProfil(page);
  await graineProfil(page, idProfil, 'Joueur 1');
  await page.goto('/');
  await page.waitForSelector('body[data-vue="V2"]');
}

/** Tape l'item courant et attend l'item suivant (ou la fin de bloc). */
export async function jouerItem(page: Page, id: IdDisposition): Promise<string | null> {
  const mot = await motCourant(page);
  if (!mot) return null;
  const { taper } = await import('./keyboard');
  await taper(page, id, mot);
  await page.waitForFunction(
    (precedent) =>
      document.body.dataset.vue === 'V5' ||
      (document.body.dataset.vue === 'V4' &&
        document.querySelector('[data-mot]') !== null &&
        document.querySelector('[data-mot]')?.getAttribute('data-mot') !== precedent),
    mot,
    { timeout: 6000 },
  );
  return mot;
}

/** Joue un bloc entier sans une seule faute, puis enchaîne depuis V5. */
/**
 * Joue une leçon entière, sans une erreur, jusqu'à l'écran de fin.
 *
 * « Un bloc » n'existe plus : la leçon dure un TEMPS, et son nombre d'exercices
 * dépend de la vitesse de l'enfant. Le harnais raccourcit ce temps (voir
 * `ouvrir`), et cette boucle tape jusqu'à ce que l'écran de fin arrive — elle
 * ne compte plus les items, ce qui n'aurait aucun sens.
 */
export async function jouerBlocParfait(page: Page, id: IdDisposition): Promise<void> {
  for (let i = 0; i < 60; i++) {
    if ((await page.locator('body').getAttribute('data-vue')) !== 'V4') break;
    if (!(await jouerItem(page, id))) break;
  }
  await page.waitForSelector('body[data-vue="V5"]', { timeout: 10000 });
}

/** Sauvegarde telle qu'elle est réellement persistée, pour le profil joué. */
export const sauvegarde = (page: Page) =>
  page.evaluate((cle) => JSON.parse(localStorage.getItem(cle) ?? '{}'), cleProfil(page));

export const motCourant = (page: Page) =>
  page.locator('[data-mot]').first().getAttribute('data-mot');

export const curseur = async (page: Page) =>
  Number(await page.locator('[data-mot]').first().getAttribute('data-curseur'));

/**
 * Attend que le service worker soit aux commandes ET que la coquille soit
 * entièrement gardée — le préalable de tout test « sans réseau ».
 *
 * La coquille n'est gardée qu'une fois le service worker AUX COMMANDES : les
 * requêtes de la toute première visite lui échappent encore. Une seconde
 * visite en ligne suffit — ce que fait n'importe quelle famille avant de
 * partir, et ce que la spec assume (« l'app ne démarre plus jamais sans un
 * premier passage en ligne »).
 */
export async function coquilleGardee(page: Page): Promise<void> {
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  await page.waitForSelector('body[data-vue="V1"]');
  // Chaque ressource de la coquille chargée doit être présente, pas seulement
  // un nombre d'entrées stable entre deux sondages. L'API n'est jamais cachée.
  await expect.poll(() => page.evaluate(async () => {
    const urls = [
      location.href,
      ...performance.getEntriesByType('resource').map((r) => r.name),
      document.querySelector<HTMLLinkElement>('link[rel="manifest"]')?.href,
    ].filter((url): url is string => {
      if (!url) return false;
      const u = new URL(url);
      return u.origin === location.origin && !u.pathname.startsWith('/api/');
    });
    const ouverts = await Promise.all((await caches.keys()).map((nom) => caches.open(nom)));
    return (await Promise.all(urls.map(async (url) =>
      (await Promise.all(ouverts.map((cache) => cache.match(url, { ignoreSearch: true, ignoreVary: true })))).some(Boolean),
    ))).every(Boolean);
  }), { timeout: 30_000 }).toBe(true);
}
