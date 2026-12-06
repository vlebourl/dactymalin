import { expect, test, type Page } from '@playwright/test';
import { ouvrir } from './helpers/app';

/* Les phrases viennent de la banque de l'app. Un aléa figé à 0 donne toujours
   la même : niveau « marqueurs », passé, « Hier » en tête, « je », premier
   verbe, premier complément. */
const PHRASE = 'Hier, j’ai chanté une chanson.';
const LIBELLE = { passe: 'Passé', present: 'Présent', futur: 'Futur' };

async function versMenu(page: Page) {
  await ouvrir(page);
  await page.getByRole('button', { name: 'Changer de mode' }).click();
  await page.getByRole('button', { name: 'Grammaire' }).click();
  await page.waitForSelector('body[data-vue="MENU_GRAMMAIRE"]');
}
/* Puis jusqu'à l'exercice « temps », niveaux par défaut (tous cochés). */
async function versNiveaux(page: Page) {
  await versMenu(page);
  await page.evaluate(() => { Math.random = () => 0; });
  await page.getByRole('button', { name: 'Passé, présent ou futur ?' }).click();
  await page.waitForSelector('body[data-vue="GRAMMAIRE"]');
  await expect(page.getByRole('heading', { name: 'Quels niveaux ?' })).toBeVisible();
}
async function versGrammaire(page: Page) {
  await versNiveaux(page);
  await page.getByRole('button', { name: 'Commencer' }).click();
  await expect(page.getByText(PHRASE)).toBeVisible();
}
const finDeSerie = async (page: Page) => {
  for (let i = 0; i < 10; i++) {
    await expect(page.getByText(`Question ${i + 1} sur 10`)).toBeVisible();
    await bouton(page, 'passe').click();
    // juste ou faux, c'est l'enfant qui passe à la suite
    await page.getByRole('button', { name: 'Suivant' }).click();
  }
};
const bouton = (page: Page, c: keyof typeof LIBELLE) =>
  page.getByRole('button', { name: LIBELLE[c], exact: false });

test('bonne réponse : retour positif en vert, « Suivant » passe à la suite', async ({ page }) => {
  await versGrammaire(page);
  await page.waitForSelector('body[data-vue="GRAMMAIRE"]');
  for (const c of ['passe', 'present', 'futur'] as const) await expect(bouton(page, c)).toBeVisible();
  await bouton(page, 'passe').click();
  // Mode grammaire : « Bravo ! » seul, sans phrase d'encouragement du clavier.
  await expect(page.getByRole('status')).toHaveText('Bravo !');
  await expect(page.locator('mark')).toHaveText(['Hier', 'ai chanté']);
  // juste : les indices et la réponse sont en vert pâle
  await expect(page.locator('mark').first()).toHaveCSS('background-color', 'rgb(207, 232, 200)');
  await expect(page.locator('[data-juste="oui"]')).toHaveCSS('background-color', 'rgb(207, 232, 200)');
  /* La phrase ne part plus toute seule : l'enfant relit les indices, puis
     appuie sur « Suivant », qui a déjà le focus. */
  await expect(page.getByRole('button', { name: 'Suivant' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Question 2 sur 10')).toBeVisible();
});

test('mauvaise réponse : la bonne est marquée, « Suivant » passe à la suite', async ({ page }) => {
  await versGrammaire(page);
  await bouton(page, 'present').click(); // la phrase est au passé
  await expect(page.getByRole('status')).toHaveText("C'était : Passé");
  const indices = page.locator('[data-enonce] mark');
  await expect(indices).toHaveText(['Hier', 'ai chanté']);
  await expect(indices.first()).toHaveCSS('background-color', 'rgb(245, 204, 204)');
  await expect(page.locator('[data-juste="oui"]')).toHaveText(/Passé/);
  /* Le retour se VOIT sur les boutons : la bonne réponse en vert, l'erreur en
     rouge. Ces deux fonds étaient écrasés par celui du bouton ordinaire, et
     les trois réponses restaient crème. */
  await expect(page.locator('[data-juste="oui"]')).toHaveCSS('background-color', 'rgb(207, 232, 200)');
  await expect(bouton(page, 'present')).toHaveCSS('background-color', 'rgb(245, 204, 204)');
  await expect(bouton(page, 'futur')).toHaveCSS('opacity', '0.5');
  // au clavier, Entrée suffit pour continuer : « Suivant » prend le focus
  await expect(page.getByRole('button', { name: 'Suivant' })).toBeFocused();
  await page.getByRole('button', { name: 'Suivant' }).click();
  await expect(page.getByText('Question 2 sur 10')).toBeVisible();
});

test('en cours de série, « Autre exercice » ramène au menu', async ({ page }) => {
  await versGrammaire(page);
  await page.getByRole('button', { name: 'Autre exercice' }).click();
  await page.waitForSelector('body[data-vue="MENU_GRAMMAIRE"]');
});

test('série de 10 : score x / 10, puis Encore relance une série', async ({ page }) => {
  await versGrammaire(page);
  await finDeSerie(page);
  await expect(page.getByText('10 / 10')).toBeVisible();
  await page.getByRole('button', { name: 'Encore' }).click();
  await expect(page.getByText('Question 1 sur 10')).toBeVisible();
  await expect(page.getByText(PHRASE)).toBeVisible();
});

test('fin de série : Autre exercice ramène au menu', async ({ page }) => {
  await versGrammaire(page);
  await finDeSerie(page);
  await page.getByRole('button', { name: 'Autre exercice' }).click();
  await page.waitForSelector('body[data-vue="MENU_GRAMMAIRE"]');
});

test('fin de série : Changer de mode', async ({ page }) => {
  await versGrammaire(page);
  await finDeSerie(page);
  await page.getByRole('button', { name: 'Changer de mode' }).click();
  await page.waitForSelector('body[data-vue="MODE"]');
});

test('double-clic rapide : une seule réponse comptée', async ({ page }) => {
  await versGrammaire(page);
  await bouton(page, 'passe').dblclick();
  await page.getByRole('button', { name: 'Suivant' }).click();
  await expect(page.getByText('Question 2 sur 10')).toBeVisible();
  await expect(page.getByText('Question 1 sur 10')).toHaveCount(0);
  await expect(page.getByText('Question 2 sur 10')).toBeVisible();
});

test('après Grammaire : le menu propose l’exercice et Changer de mode', async ({ page }) => {
  await versMenu(page);
  await expect(page.getByRole('heading', { name: 'Quel thème ?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Passé, présent ou futur ?' })).toBeVisible();
  await page.getByRole('button', { name: 'Changer de mode' }).click();
  await page.waitForSelector('body[data-vue="MODE"]');
});

test('niveaux : tous cochés au départ, au moins un exigé, la phrase suit le niveau', async ({ page }) => {
  await versNiveaux(page);
  const cases = ['Marqueurs de temps', 'Imparfait', 'Passé composé'].map((n) =>
    page.getByRole('checkbox', { name: new RegExp(n) }),
  );
  for (const c of cases) await expect(c).toBeChecked();
  for (const c of cases) await c.uncheck();
  await expect(page.getByRole('button', { name: 'Commencer' })).toBeDisabled();
  // un bouton éteint se voit éteint
  await expect(page.getByRole('button', { name: 'Commencer' })).toHaveCSS('opacity', '0.5');
  await cases[1]!.check();
  await page.getByRole('button', { name: 'Commencer' }).click();
  // imparfait seul : ni marqueur, ni passé composé
  await expect(page.locator('[data-enonce]')).toHaveText('Je chantais une chanson.');
  await bouton(page, 'passe').click();
  await expect(page.locator('[data-enonce] mark')).toHaveText(['chantais']);
});

test('l’exercice sur les temps ne demande rien au serveur', async ({ page }) => {
  const appels: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/api/grammaire')) appels.push(r.url());
  });
  await versGrammaire(page);
  await finDeSerie(page);
  await expect(page.getByText('10 / 10')).toBeVisible();
  expect(appels).toEqual([]);
});
