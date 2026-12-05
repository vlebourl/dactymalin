import { expect, test, type Page } from '@playwright/test';
import { creeListe, curseur, jouerItem, motCourant, ouvrir } from './helpers/app';
import { frapper, frapperFausse } from './helpers/keyboard';
import { espionnerLaVoix, voixDuServeur } from './helpers/voix';

/**
 * #118 — la dictée : une liste de la maison jouée À L'OREILLE. Le mot est dit,
 * ses lettres restent cachées, et chacune n'apparaît que sous la bonne touche.
 *
 * Le mot est dit par la voix du SERVEUR (Piper), et par elle seule : celle du
 * navigateur disait mal certains mots. Aucune voix n'est réellement jouée : le
 * harnais joue les routes de Piper, remplace la lecture audio et la synthèse du
 * navigateur, et note ce que l'app leur a demandé.
 */
type Dit = { texte: string; debit: number };

/** Ce que l'app a fait dire — sans l'amorce muette du premier geste. */
const dits = (page: Page) =>
  page.evaluate(() => (window as unknown as { __dits: Dit[] }).__dits.filter((d) => d.texte !== ''));

/** Ce que la voix du serveur a dit : mots de dictée et noms de lettre. */
const joues = (page: Page) =>
  page.evaluate(() => (window as unknown as { __joues: string[] }).__joues);

/** Les sons gardés sur l'appareil, par la fin de leur adresse. */
const sonsGardes = (page: Page) =>
  page.evaluate(async () =>
    (await (await caches.open('tapeavecmoi-voix-v1')).keys()).map((r) => new URL(r.url).search),
  );

const allumees = (page: Page) => page.locator('[data-etat="cible"]');

async function ouvrirAvecListe(page: Page, sons: boolean, piper = true, mots = ['chat']): Promise<void> {
  if (piper) await voixDuServeur(page);
  await ouvrir(page, 'fr-FR', 3, sons, 'Joueur 1', 'decouverte', 2, 600_000);
  await creeListe(page, 'Semaine 12', mots);
  await page.reload();
  await page.waitForSelector('body[data-vue="V1"]');
}

async function lancerLaDictee(page: Page, sons = true): Promise<void> {
  await ouvrirAvecListe(page, sons);
  await page.getByRole('button', { name: 'En dictée' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-vue', 'V4');
}

test('le mot est dit par Piper, caché, et se dévoile lettre par lettre', async ({ page }) => {
  await espionnerLaVoix(page, 'presente');
  await lancerLaDictee(page);

  await expect.poll(() => joues(page)).toEqual(['chat']);
  expect(await dits(page), 'la voix du navigateur ne dit jamais un mot de dictée').toHaveLength(0);

  // ni à l'œil, ni pour un lecteur d'écran : le mot n'est écrit nulle part
  await expect(page.locator('[data-mot]')).toHaveText('____');
  await expect(page.locator('body')).not.toContainText('chat');
  // rien ne désigne la touche : ni le clavier, ni le doigt des mains dessinées
  await expect(allumees(page)).toHaveCount(0);
  await expect(page.locator('[data-doigt]')).toHaveAttribute('data-doigt', 'aucun');

  await frapper(page, 'fr-FR', 'c');
  await expect(page.locator('[data-mot]')).toHaveText('c___');
  await frapper(page, 'fr-FR', 'h');
  await expect(page.locator('[data-mot]')).toHaveText('ch__');
});

/* Revue #118 : une liste ouvre sur le clavier les lettres de SES mots. En
   dictée, c'était l'anagramme du mot, affichée sous les tirets. */
test('le clavier ne trahit pas les lettres du mot', async ({ page }) => {
  await espionnerLaVoix(page, 'presente');
  await lancerLaDictee(page);
  const etat = (code: string) => page.locator(`[data-code="${code}"]`).getAttribute('data-etat');
  // « h » est dans « chat » mais pas encore enseignée à l'étape 3 ; « k » n'est nulle part
  expect(await etat('KeyH')).toBe(await etat('KeyK'));
});

test("l'hésitation n'allume aucune touche", async ({ page }) => {
  await espionnerLaVoix(page, 'presente');
  await lancerLaDictee(page);
  // Absence d’indice après le délai d’inactivité (3 s), même après 5,2 s de réflexion.
  await page.waitForTimeout(5200);
  await expect(allumees(page)).toHaveCount(0);
});

test('la première faute redit le mot, la troisième donne la lettre', async ({ page }) => {
  await espionnerLaVoix(page, 'presente');
  await lancerLaDictee(page);
  await expect.poll(() => joues(page)).toEqual(['chat']);

  await frapperFausse(page, 'fr-FR', 'x');
  await expect.poll(() => joues(page)).toEqual(['chat', 'chat']);
  expect(await curseur(page)).toBe(0);
  await expect(page.locator('[data-mot]')).toHaveText('____');

  // la deuxième ne redit rien et ne montre toujours rien
  await frapperFausse(page, 'fr-FR', 'x');
  await expect(allumees(page)).toHaveCount(0);
  expect(await joues(page)).toEqual(['chat', 'chat']);

  // la troisième : la touche s'allume — jamais d'échec, l'enfant finit le mot
  await frapperFausse(page, 'fr-FR', 'x');
  await expect(allumees(page)).toHaveCount(1);
  await frapper(page, 'fr-FR', 'c');
  await expect(page.locator('[data-mot]')).toHaveText('c___');
  await expect(allumees(page)).toHaveCount(0);
});

test('le bouton haut-parleur redit le mot, et rend le clavier à la leçon', async ({ page }) => {
  await espionnerLaVoix(page, 'presente');
  await lancerLaDictee(page);
  await expect.poll(() => joues(page)).toEqual(['chat']);

  await page.getByRole('button', { name: 'Réécouter le mot' }).click();
  await expect.poll(() => joues(page)).toEqual(['chat', 'chat']);

  await frapper(page, 'fr-FR', 'c');
  await expect(page.locator('[data-mot]')).toHaveText('c___');
});

test('sons coupés : la voix de la dictée parle quand même, lettre donnée comprise', async ({ page }) => {
  await espionnerLaVoix(page, 'presente');
  await lancerLaDictee(page, false);
  await expect.poll(() => joues(page)).toEqual(['chat']);
  for (let k = 0; k < 3; k++) {
    await frapperFausse(page, 'fr-FR', 'x');
  }
  // le mot, redit à la première faute, puis le nom de la lettre : tout par Piper
  await expect.poll(() => joues(page)).toEqual(['chat', 'chat', 'c']);
  expect(await dits(page)).toHaveLength(0);
});

test('la copie reste la copie : mot écrit, touche allumée, aucune voix', async ({ page }) => {
  await espionnerLaVoix(page, 'presente');
  await ouvrirAvecListe(page, true);
  await page.getByRole('button', { name: /Semaine 12/ }).click();
  await expect(page.locator('body')).toHaveAttribute('data-vue', 'V4');

  await expect(page.locator('[data-mot]')).toHaveText('chat');
  await expect(allumees(page)).toHaveCount(1);
  // Fenêtre d’observation : aucune voix différée ne doit apparaître.
  await page.waitForTimeout(300);
  expect(await dits(page)).toHaveLength(0);
  expect(await joues(page)).toHaveLength(0);
});

/* Régression : trois mots d'affilée où la lettre a dû être donnée renvoyaient
   l'enfant au choix du clavier (« Tes touches ne sont pas là où je croyais »).
   En dictée, c'est de l'orthographe, pas un mauvais clavier. */
test('trois mots difficiles ne renvoient pas au choix du clavier', async ({ page }) => {
  await espionnerLaVoix(page, 'presente');
  await voixDuServeur(page);
  await ouvrir(page, 'fr-FR', 3, false, 'Joueur 1', 'decouverte', 2, 600_000);
  await creeListe(page, 'Semaine 13', ['chat', 'lune', 'midi', 'porte']);
  await page.reload();
  await page.waitForSelector('body[data-vue="V1"]');
  await page.getByRole('button', { name: 'En dictée' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-vue', 'V4');

  for (let k = 0; k < 3; k++) {
    const mot = (await motCourant(page))!;
    const fausse = mot.startsWith('x') ? 'w' : 'x';
    for (let f = 0; f < 3; f++) {
      await frapperFausse(page, 'fr-FR', fausse);
    }
    await expect(allumees(page)).toHaveCount(1);
    await jouerItem(page, 'fr-FR');
  }
  // Fenêtre d’observation : aucun renvoi différé au choix du clavier ne doit apparaître.
  await page.waitForTimeout(300);
  await expect(page.locator('body')).toHaveAttribute('data-vue', 'V4');
});

/* Le serveur de test n'a pas Piper : c'est le régime d'un appareil qui n'a
   jamais pu télécharger les sons. La voix du navigateur, même française, ne
   rouvre pas la dictée. */
test('sans les sons de Piper, la dictée est fermée, avec un mot pour le parent', async ({ page }) => {
  await espionnerLaVoix(page, 'presente');
  await ouvrirAvecListe(page, true, false);

  await expect(page.getByText('La voix de la dictée n’est pas encore sur cet appareil')).toBeVisible();
  await expect(page.getByRole('button', { name: 'En dictée' })).toBeDisabled();
  // la copie, elle, reste ouverte
  await expect(page.getByRole('button', { name: /Semaine 12/ })).toBeEnabled();
});

/* Les sons se téléchargent dès l'accueil et restent sur l'appareil : la dictée
   se joue ensuite sans que le serveur réponde. */
test("les sons gardés sur l'appareil font parler la dictée sans le serveur", async ({ page }) => {
  await espionnerLaVoix(page, 'absente');
  /* « l'eau » : le mot que le navigateur disait mal, et une apostrophe que le
     cache réécrit en `%27` — le son gardé doit se retrouver malgré elle. */
  await ouvrirAvecListe(page, true, true, ["l'eau"]);
  await expect.poll(() => sonsGardes(page)).toEqual(['?mot=l%27eau']);

  // le serveur ne répond plus : ni son état, ni aucun mot
  await page.unroute('**/api/voix/etat');
  await page.unroute('**/api/voix/mot*');
  const demandes: string[] = [];
  await page.route('**/api/voix/**', (r) => {
    demandes.push(r.request().url());
    return r.abort();
  });
  await page.reload();
  await page.waitForSelector('body[data-vue="V1"]');

  await page.getByRole('button', { name: 'En dictée' }).click();
  await expect.poll(() => joues(page)).toEqual(["l'eau"]);
  await expect(page.getByText('La voix de la dictée n’est pas encore')).toHaveCount(0);
  expect(demandes.filter((u) => u.includes('/mot'))).toEqual([]);
});

/* Le serveur ne synthétise qu'un son à la fois et refuse quand sa file déborde.
   Demander d'un coup tous les sons de la dictée qui s'ouvre, par-dessus le
   téléchargement de la bibliothèque, ne ferait qu'attendre — et un mot refusé
   est un mot muet. */
test("ouvrir une dictée ne demande pas tous ses sons d'un coup", async ({ page }) => {
  await espionnerLaVoix(page, 'presente');
  await page.route('**/api/voix/etat', (r) => r.fulfill({ json: { disponible: true } }));
  let enVol = 0;
  let plusHaut = 0;
  await page.route('**/api/voix/mot*', async (r) => {
    plusHaut = Math.max(plusHaut, ++enVol);
    await new Promise((ok) => setTimeout(ok, 150));
    enVol--;
    await r.fulfill({ status: 200, contentType: 'audio/wav', body: Buffer.from('RIFF') });
  });
  await ouvrir(page, 'fr-FR', 3, true, 'Joueur 1', 'decouverte', 2, 600_000);
  await creeListe(page, 'Semaine 12', ['chat', 'lune', 'midi', 'porte']);
  await page.reload();
  await page.waitForSelector('body[data-vue="V1"]');
  await page.getByRole('button', { name: 'En dictée' }).click();

  await expect.poll(async () => (await sonsGardes(page)).length, { timeout: 15_000 }).toBe(4);
  // au plus le mot que la dictée dit et celui que la file fait venir
  expect(plusHaut).toBeLessThanOrEqual(2);
});

/* L'adresse d'un son porte le MOT qu'il dit : les sons sont une copie de la
   bibliothèque du compte, et le compte suivant sur cet appareil n'a rien à
   savoir des mots de la famille d'avant. */
test('les sons gardés partent avec le compte', async ({ page }) => {
  await espionnerLaVoix(page, 'presente');
  await ouvrirAvecListe(page, true);
  await expect.poll(() => sonsGardes(page)).toEqual(['?mot=chat']);

  // la session n'a plus cours : le portail reprend la main
  await page.context().clearCookies();
  await page.reload();
  await expect.poll(() => page.evaluate(() => caches.has('tapeavecmoi-voix-v1'))).toBe(false);
});
