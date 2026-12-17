import { expect, test, type Page } from '@playwright/test';
import { ouvrir } from './helpers/app';

async function versExercice(page: Page, exercice: RegExp) {
  await ouvrir(page);
  await page.getByRole('button', { name: 'Changer de mode' }).click();
  await page.getByRole('button', { name: 'Grammaire' }).click();
  await page.getByRole('button', { name: 'Pour commencer', exact: true }).click();
  await page.getByRole('button', { name: exercice }).click();
}
const cible = async (page: Page) => page.getByRole('heading', { level: 1 }).locator('mark').textContent();

test('le thème « Pour commencer » ouvre ses trois exercices, dans l’ordre', async ({ page }) => {
  await ouvrir(page);
  await page.getByRole('button', { name: 'Changer de mode' }).click();
  await page.getByRole('button', { name: 'Grammaire' }).click();
  await page.getByRole('button', { name: 'Pour commencer', exact: true }).click();
  const titres = await page.locator('button strong').allTextContents();
  expect(titres.map((t) => t.replace(/\s+/g, ' '))).toEqual([
    'Le grand ou le petit ?', 'Avant ou après ?', 'La majuscule ou la minuscule ?',
  ]);
});

test('grand / petit : une série parfaite fait passer au niveau 2, et le niveau est retenu', async ({ page }) => {
  await versExercice(page, /Le grand ou le petit/);
  await expect(page.getByText('1 sur 10 · niveau 1 sur 6')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Réécouter la consigne' })).toBeVisible();

  // Une erreur au premier essai : le message dit pourquoi, la bonne fait passer seule.
  const c = (await cible(page)) as 'grand' | 'petit';
  const autre = c === 'grand' ? 'petit' : 'grand';
  await page.locator(`[data-taille="${autre}"]`).click();
  await expect(page.getByRole('status')).toHaveText(`Non, ça, c’est le ${autre}. Touche le ${c}.`);
  await page.locator(`[data-taille="${c}"]`).click();
  await expect(page.getByText('2 sur 10 · niveau 1 sur 6')).toBeVisible();

  for (let n = 2; n <= 10; n++) {
    await expect(page.getByText(`${n} sur 10 · niveau 1 sur 6`)).toBeVisible();
    await page.locator(`[data-taille="${await cible(page)}"]`).click();
  }
  await expect(page.getByText('9 / 10')).toBeVisible();
  await expect(page.getByText('Bravo ! Tu passes au niveau 2.')).toBeVisible();
  await page.getByRole('button', { name: 'Encore' }).click();
  await expect(page.getByText('1 sur 10 · niveau 2 sur 6')).toBeVisible();

  // Le niveau est retenu : l'exercice rouvert repart au niveau 2.
  await page.getByRole('button', { name: 'Autre exercice' }).click();
  await page.getByRole('button', { name: /Le grand ou le petit/ }).click();
  await expect(page.getByText('1 sur 10 · niveau 2 sur 6')).toBeVisible();
});

test('grand / petit : au niveau 3, trois formes, et le moyen se demande aussi', async ({ page }) => {
  await versExercice(page, /Le grand ou le petit/);
  for (const niveau of [1, 2]) {
    for (let n = 1; n <= 10; n++) {
      await expect(page.getByText(`${n} sur 10 · niveau ${niveau} sur 6`)).toBeVisible();
      await page.locator(`[data-taille="${await cible(page)}"]`).click();
    }
    await expect(page.getByText(`Bravo ! Tu passes au niveau ${niveau + 1}.`)).toBeVisible();
    await page.getByRole('button', { name: 'Encore' }).click();
  }

  const formes = page.getByRole('group', { name: 'Les trois formes' });
  const vues = new Set<string>();
  for (let n = 1; n <= 10; n++) {
    await expect(page.getByText(`${n} sur 10 · niveau 3 sur 6`)).toBeVisible();
    await expect(formes.getByRole('button')).toHaveCount(3);
    const c = (await cible(page))!;
    vues.add(c);
    if (n === 1) {
      const autre = ['petit', 'moyen', 'grand'].find((t) => t !== c)!;
      await formes.locator(`[data-taille="${autre}"]`).click();
      await expect(page.getByRole('status')).toHaveText(`Non, ça, c’est le ${autre}. Touche le ${c}.`);
    }
    await formes.locator(`[data-taille="${c}"]`).click();
  }
  expect(vues).toEqual(new Set(['petit', 'moyen', 'grand']));
});

test('avant / après : au niveau 1, « avant » seul ; toucher la forme nommée est expliqué', async ({ page }) => {
  await versExercice(page, /Avant ou après/);
  await expect(page.getByText('1 sur 10 · niveau 1 sur 4')).toBeVisible();
  expect(await cible(page)).toBe('avant');
  const rangee = page.getByRole('group', { name: 'La rangée, de gauche à droite' });
  await expect(rangee.getByRole('button')).toHaveCount(3);

  await rangee.locator('[data-repere="oui"]').click();
  await expect(page.getByRole('status')).toContainText('Touche ce qui vient juste avant.');
  await rangee.locator('[data-bonne="oui"]').click();
  await expect(page.getByRole('status')).toContainText('Bravo !');
  await expect(page.getByText('2 sur 10 · niveau 1 sur 4')).toBeVisible();
  for (let n = 2; n <= 10; n++) {
    await expect(page.getByText(`${n} sur 10 · niveau 1 sur 4`)).toBeVisible();
    expect(await cible(page)).toBe('avant');
    await rangee.locator('[data-bonne="oui"]').click();
  }
  await expect(page.getByText('Bravo ! Tu passes au niveau 2.')).toBeVisible();
});
