import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { coquilleGardee, creeListe, ouvrir } from './helpers/app';
import { frapper, frapperFausse } from './helpers/keyboard';

const lettresAudio = JSON.parse(readFileSync(new URL('../../src/data/voix-lettres.json', import.meta.url), 'utf8')) as Record<string, string>;

/**
 * #124 — la dictée parle avec la voix du SERVEUR (Piper), et avec elle seule :
 * un mot n'est jamais dit par le navigateur, qui en prononçait mal certains.
 * Lettres et consignes, elles, gardent le navigateur en repli.
 *
 * Piper n'existe que dans l'image de production : ici, les deux routes
 * `/api/voix/*` sont jouées par le harnais. Aucun son n'est réellement émis —
 * la lecture audio et la synthèse du navigateur sont remplacées par des espions.
 */
type Regime = { voixNavigateur: boolean };

async function espionner(page: Page, { voixNavigateur }: Regime): Promise<void> {
  await page.addInitScript((avecVoix) => {
    const w = window as unknown as Record<string, unknown>;
    const dits: string[] = [];
    const joues: string[] = [];
    w.__dits = dits;
    w.__joues = joues;
    w.SpeechSynthesisUtterance = class {
      lang = '';
      rate = 1;
      voice: unknown = null;
      constructor(public text: string) {}
    };
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        getVoices: () => (avecVoix ? [{ lang: 'fr-FR', name: 'Voix de test' }] : []),
        speak: (p: { text: string }) => p.text && dits.push(p.text),
        cancel: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
      },
    });
    /* Le son du serveur est téléchargé puis joué depuis la mémoire (`blob:`),
       et l'élément porte le mot qu'il dit. Rien n'est réellement joué. */
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      if (this.src.startsWith('blob:')) joues.push(this.dataset.dit ?? '');
      return Promise.resolve();
    };
  }, voixNavigateur);
}

async function serveurVocal(page: Page, etatDuMot: number): Promise<void> {
  await page.route('**/api/voix/etat', (r) => r.fulfill({ json: { disponible: true } }));
  for (const route of ['**/api/voix/mot*', '**/api/voix/consigne*'])
    await page.route(route, (r) =>
      etatDuMot === 200
        ? r.fulfill({ status: 200, contentType: 'audio/wav', body: Buffer.from('RIFF') })
        : r.fulfill({ status: etatDuMot, json: { erreur: 'voix indisponible' } }),
    );
}

const lire = (page: Page, cle: '__dits' | '__joues') =>
  page.evaluate((c) => (window as unknown as Record<string, string[]>)[c], cle);

async function lancerLaDictee(page: Page, mot = 'chat'): Promise<void> {
  await ouvrir(page, 'fr-FR', 3, true, 'Joueur 1', 'decouverte', 2, 600_000);
  await creeListe(page, 'Semaine 12', [mot]);
  await page.reload();
  await page.waitForSelector('body[data-vue="V1"]');
  await page.getByRole('button', { name: 'En dictée' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-vue', 'V4');
}

test('le mot est dit par la voix du serveur, pas par celle du navigateur', async ({ page }) => {
  await espionner(page, { voixNavigateur: true });
  await serveurVocal(page, 200);
  await lancerLaDictee(page);

  await expect.poll(() => lire(page, '__joues')).toEqual(['chat']);
  // la première faute et le haut-parleur passent par la même voix
  await frapperFausse(page, 'fr-FR', 'x');
  await expect.poll(() => lire(page, '__joues')).toEqual(['chat', 'chat']);
  await page.getByRole('button', { name: 'Réécouter le mot' }).click();
  await expect.poll(() => lire(page, '__joues')).toEqual(['chat', 'chat', 'chat']);
  expect(await lire(page, '__dits')).not.toContain('chat');
});

test('son du mot en panne : le navigateur ne prend pas le relais, le haut-parleur redemande', async ({ page }) => {
  await espionner(page, { voixNavigateur: true });
  await serveurVocal(page, 503);
  await lancerLaDictee(page);

  // Fenêtre d’observation : aucune voix ne doit dire le mot à la place de Piper.
  await page.waitForTimeout(400);
  expect(await lire(page, '__dits')).toEqual([]);
  expect(await lire(page, '__joues')).toEqual([]);
  await frapper(page, 'fr-FR', 'c');
  await expect(page.locator('[data-mot]')).toHaveText('c___');

  // un échec ne se retient pas : le son revenu, le haut-parleur le fait dire
  await serveurVocal(page, 200);
  await page.getByRole('button', { name: 'Réécouter le mot' }).click();
  await expect.poll(() => lire(page, '__joues')).toEqual(['chat']);
});

test('sans voix française sur l’appareil, la voix du serveur suffit à ouvrir la dictée', async ({ page }) => {
  await espionner(page, { voixNavigateur: false });
  await serveurVocal(page, 200);
  await lancerLaDictee(page);

  await expect.poll(() => lire(page, '__joues')).toEqual(['chat']);
  await expect(page.getByText('La voix de la dictée n’est pas encore')).toHaveCount(0);
});

/* Revue #124 : le son demandé se comparait à `audio.src`, que le navigateur
   réécrit — l'apostrophe y devient `%27`. « c'est » restait MUET. Le son gardé
   sur l'appareil se retrouve par la même adresse : même piège. */
test('un mot à apostrophe est dit, et gardé sur l’appareil', async ({ page }) => {
  await espionner(page, { voixNavigateur: true });
  await serveurVocal(page, 200);
  await lancerLaDictee(page, "c'est");
  await expect.poll(() => lire(page, '__joues')).toEqual(["c'est"]);
  expect(await lire(page, '__dits')).toEqual([]);
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const cache = await caches.open('tapeavecmoi-voix-v1');
        return !!(await cache.match(`/api/voix/mot?mot=${encodeURIComponent("c'est")}`));
      }),
    )
    .toBe(true);
});

/* Le mot n'a qu'une voix : si elle tarde, on l'attend — passer la parole au
   navigateur, c'est risquer un mot mal dit. */
test('voix du serveur lente : le mot attend Piper, le navigateur se tait', async ({ page }) => {
  await espionner(page, { voixNavigateur: true });
  await page.route('**/api/voix/etat', (r) => r.fulfill({ json: { disponible: true } }));
  await page.route('**/api/voix/mot*', async (r) => {
    await new Promise((ok) => setTimeout(ok, 3500));
    await r.fulfill({ status: 200, contentType: 'audio/wav', body: Buffer.from('RIFF') });
  });
  await lancerLaDictee(page);
  await expect.poll(() => lire(page, '__joues'), { timeout: 8000 }).toEqual(['chat']);
  expect(await lire(page, '__dits')).toEqual([]);
});

/* Revue #124 : un seul échec de `/etat` (réseau qui tousse) était retenu pour
   toute la vie de la page — sur une tablette jamais rechargée, la voix du
   serveur ne revenait plus. */
test("une panne passagère du serveur ne ferme pas la dictée pour de bon", async ({ page }) => {
  await espionner(page, { voixNavigateur: true });
  /* Une PANNE, pas « la première requête » : le harnais charge la page deux
     fois avant d'arriver à l'accueil. */
  let panne = true;
  await page.route('**/api/voix/etat', (r) =>
    panne ? r.abort() : r.fulfill({ json: { disponible: true } }),
  );
  await page.route('**/api/voix/mot*', (r) =>
    panne ? r.abort() : r.fulfill({ status: 200, contentType: 'audio/wav', body: Buffer.from('RIFF') }),
  );
  await ouvrir(page, 'fr-FR', 3, true, 'Joueur 1', 'decouverte', 2, 600_000);
  await creeListe(page, 'Semaine 12', ['chat']);
  await page.reload();
  await page.waitForSelector('body[data-vue="V1"]');
  await expect(page.getByText('La voix de la dictée n’est pas encore')).toBeVisible();
  await expect(page.getByRole('button', { name: 'En dictée' })).toBeDisabled();

  // le réseau revient : rouvrir l'accueil suffit, sans recharger la page
  panne = false;
  await page.getByRole('button', { name: 'Réglages' }).click();
  await page.getByRole('button', { name: 'Revenir' }).click();
  await page.waitForSelector('body[data-vue="V1"]');
  await page.getByRole('button', { name: 'En dictée' }).click();
  await expect.poll(() => lire(page, '__joues')).toEqual(['chat']);
});

/* #126 — le nom de la lettre, au barreau 3, passe par la même voix. Ici en
   COPIE : c'est là que le barreau 3 sert tous les jours. */
async function lancerLaCopie(page: Page, mot: string, sons: boolean): Promise<void> {
  await ouvrir(page, 'fr-FR', 3, sons, 'Joueur 1', 'decouverte', 2, 600_000);
  await creeListe(page, 'Semaine 12', [mot]);
  await page.reload();
  await page.waitForSelector('body[data-vue="V1"]');
  await page.getByRole('button', { name: /Semaine 12/ }).click();
  await expect(page.locator('body')).toHaveAttribute('data-vue', 'V4');
}

async function deuxFautes(page: Page): Promise<void> {
  for (let k = 0; k < 2; k++) {
    await frapperFausse(page, 'fr-FR', 'x');
  }
}

test('au barreau 3, la lettre est dite par le fichier Piper', async ({ page }) => {
  await espionner(page, { voixNavigateur: true });
  await serveurVocal(page, 200);
  await lancerLaCopie(page, 'chat', true);
  await deuxFautes(page);
  await expect.poll(() => lire(page, '__joues')).toEqual(['c']);
  expect(await lire(page, '__dits')).toEqual([]);
});

test('fichier Piper indisponible : le navigateur dit le NOM, « à » ne sonne pas comme « a »', async ({ page, context }) => {
  await espionner(page, { voixNavigateur: true });
  await serveurVocal(page, 503);
  await lancerLaCopie(page, 'à', true);
  const adresse = lettresAudio['a accent grave'];
  await page.waitForFunction(async (url) =>
    (await Promise.all((await caches.keys()).map(async (nom) => (await caches.open(nom)).match(url)))).some(Boolean),
  adresse);
  await page.evaluate(async (url) => {
    for (const nom of await caches.keys()) await (await caches.open(nom)).delete(url);
  }, adresse);
  await context.setOffline(true);
  await deuxFautes(page);
  await expect.poll(() => lire(page, '__dits')).toEqual(['a accent grave']);
});

test('après un passage en ligne, la même voix Piper dit les lettres sans réseau ni API', async ({ page, context }) => {
  await espionner(page, { voixNavigateur: true });
  await lancerLaCopie(page, 'chat', true);
  const appelsLettre: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/api/voix/lettre')) appelsLettre.push(r.url());
  });
  await coquilleGardee(page);
  const adresses = Object.values(lettresAudio);
  await page.waitForFunction(async (urls) => {
    const cachesOuverts = await Promise.all((await caches.keys()).map((nom) => caches.open(nom)));
    return (await Promise.all(urls.map(async (url) =>
      (await Promise.all(cachesOuverts.map((cache) => cache.match(url)))).some(Boolean),
    ))).every(Boolean);
  }, adresses, { timeout: 30_000 });

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-vue', 'V1');
  await page.getByRole('button', { name: /Semaine 12/ }).click();
  await deuxFautes(page);
  await expect.poll(() => lire(page, '__joues')).toEqual(['c']);
  expect(await lire(page, '__dits')).toEqual([]);
  expect(appelsLettre).toEqual([]);
});

test('sons coupés, en copie : aucune voix, ni serveur ni navigateur', async ({ page }) => {
  await espionner(page, { voixNavigateur: true });
  await serveurVocal(page, 200);
  await lancerLaCopie(page, 'chat', false);
  await deuxFautes(page);
  // Fenêtre d’observation d’absence : aucune lecture différée après les fautes, sons coupés.
  await page.waitForTimeout(400);
  expect(await lire(page, '__joues')).toEqual([]);
  expect(await lire(page, '__dits')).toEqual([]);
});

/* #126 — les consignes lues à voix haute passent par la même voix. */
test('le guide des doigts et le choix du clavier parlent avec la voix du serveur', async ({ page }) => {
  await espionner(page, { voixNavigateur: true });
  await serveurVocal(page, 200);
  await ouvrir(page, 'fr-FR', 1, false, 'Joueur 1', 'decouverte');

  await page.getByRole('button', { name: 'Revoir : où mettre mes doigts' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-vue', 'V3');
  const guide = await page.locator('[data-consigne-guide]').innerText();
  await page.getByRole('button', { name: 'Réécouter' }).click();
  await expect.poll(() => lire(page, '__joues')).toEqual([guide]);

  await page.goto('/');
  await page.waitForSelector('body[data-vue="V1"]');
  await page.getByRole('button', { name: 'Changer', exact: true }).click();
  await expect(page.locator('body')).toHaveAttribute('data-vue', 'V2');
  await page.getByRole('button', { name: 'Écouter la consigne' }).click();
  await expect.poll(() => lire(page, '__joues')).toEqual(['Appuie sur la touche A']);
  expect(await lire(page, '__dits')).toEqual([]);
});
