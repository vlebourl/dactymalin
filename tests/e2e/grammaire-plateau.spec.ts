import { expect, test, type Page } from '@playwright/test';
import { ouvrir } from './helpers/app';

async function versExercice(page: Page, exercice: RegExp) {
  await ouvrir(page);
  await page.getByRole('button', { name: 'Changer de mode' }).click();
  await page.getByRole('button', { name: 'Grammaire' }).click();
  await page.getByRole('button', { name: 'Les noms', exact: true }).click();
  await page.getByRole('button', { name: exercice }).click();
  await expect(page.getByRole('heading', { name: 'Que cherche-t-on ?' })).toBeVisible();
}
const cases = (page: Page, casse: 'majuscule' | 'minuscule') =>
  page.getByRole('group', { name: 'Plateau' }).locator(`[data-casse="${casse}"]`);

test('lettres : chaque case est jugée à l’appui, et le plateau dit combien il en reste', async ({ page }) => {
  await versExercice(page, /Trouve les lettres/);
  await page.getByRole('button', { name: 'Commencer' }).click();
  await expect(page.getByRole('heading', { name: 'Trouve toutes les majuscules.' })).toBeVisible();
  await expect(page.getByText('Plateau 1 sur 5')).toBeVisible();

  const plateau = page.getByRole('group', { name: 'Plateau' });
  await expect(plateau.getByRole('button')).toHaveCount(12);
  // Une seule lettre par case, jamais deux fois la même dans la même casse.
  const textes = await plateau.getByRole('button').allTextContents();
  expect(textes.every((t) => t.length === 1)).toBe(true);
  expect(new Set(textes).size).toBe(12);

  const majuscules = cases(page, 'majuscule');
  const nombre = await majuscules.count();
  await expect(page.getByText(`Encore ${nombre} à trouver`)).toBeVisible();

  // Une minuscule : rouge, avec le pourquoi ; le compte ne bouge pas.
  const piege = cases(page, 'minuscule').first();
  const lettre = await piege.textContent();
  await piege.click();
  await expect(piege).toHaveCSS('background-color', 'rgb(245, 204, 204)');
  await expect(page.getByRole('status')).toHaveText(`« ${lettre} » est une minuscule.`);
  await expect(page.getByText(`Encore ${nombre} à trouver`)).toBeVisible();

  // Une majuscule : verte tout de suite, et le compte descend.
  await majuscules.first().click();
  await expect(majuscules.first()).toHaveCSS('background-color', 'rgb(207, 232, 200)');
  await expect(page.getByText(`Encore ${nombre - 1} à trouver`)).toBeVisible();
  // Rejouer une case déjà jugée ne compte pas (`force` : Playwright n'appuie
  // pas de lui-même sur un bouton `aria-disabled`).
  await majuscules.first().click({ force: true });
  await expect(page.getByText(`Encore ${nombre - 1} à trouver`)).toBeVisible();

  for (let i = 1; i < nombre; i++) await majuscules.nth(i).click();
  await expect(page.getByText('Tout est trouvé', { exact: true })).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('Tout est trouvé, avec 1 erreur.');
  await expect(page.getByRole('button', { name: 'Suivant' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Plateau 2 sur 5')).toBeVisible();
});

test('noms : le parent choisit les noms communs ; cinq plateaux sans erreur font 5 / 5', async ({ page }) => {
  await versExercice(page, /Trouve les noms/);
  await page.getByRole('radio', { name: /Les noms communs/ }).check();
  await page.getByRole('button', { name: 'Commencer' }).click();
  for (let n = 1; n <= 5; n++) {
    await expect(page.getByText(`Plateau ${n} sur 5`)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Trouve tous les noms communs.' })).toBeVisible();
    const communs = cases(page, 'minuscule');
    const nombre = await communs.count();
    for (let i = 0; i < nombre; i++) await communs.nth(i).click();
    await expect(page.getByRole('status')).toHaveText('Bravo ! Tout est trouvé, sans erreur.');
    await page.getByRole('button', { name: 'Suivant' }).click();
  }
  await expect(page.getByText('5 / 5')).toBeVisible();
  await expect(page.getByText('plateaux sans erreur')).toBeVisible();
  await page.getByRole('button', { name: 'Encore' }).click();
  await expect(page.getByText('Plateau 1 sur 5')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Trouve tous les noms communs.' })).toBeVisible();
});
