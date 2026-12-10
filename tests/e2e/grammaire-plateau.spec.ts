import { expect, test, type Page } from '@playwright/test';
import { ouvrir } from './helpers/app';

async function versExercice(page: Page, exercice: RegExp) {
  await ouvrir(page);
  await page.getByRole('button', { name: 'Changer de mode' }).click();
  await page.getByRole('button', { name: 'Grammaire' }).click();
  await page.getByRole('button', { name: 'Les noms', exact: true }).click();
  await page.getByRole('button', { name: exercice }).click();
  // Aucun choix préalable : le premier plateau s'ouvre tout de suite.
  await expect(page.getByText('Plateau 1 sur 10')).toBeVisible();
}
type Casse = 'majuscule' | 'minuscule';
const cases = (page: Page, casse: Casse) =>
  page.getByRole('group', { name: 'Plateau' }).locator(`[data-casse="${casse}"]`);
/* La consigne dit quelle casse chercher : elle change d'un plateau à l'autre. */
async function casseCherchee(page: Page, sortes: Record<Casse, string>): Promise<Casse> {
  const sorte = await page.getByRole('heading', { level: 1 }).locator('mark').textContent();
  const casse = (Object.keys(sortes) as Casse[]).find((c) => sortes[c] === sorte);
  if (!casse) throw new Error(`consigne inattendue : ${sorte}`);
  return casse;
}
const LETTRES = { majuscule: 'majuscules', minuscule: 'minuscules' };
const NOMS = { majuscule: 'noms propres', minuscule: 'noms communs' };

test('lettres : chaque case est jugée à l’appui, et le plateau dit combien il en reste', async ({ page }) => {
  await versExercice(page, /Trouve les lettres/);
  const cible = await casseCherchee(page, LETTRES);
  const autre: Casse = cible === 'majuscule' ? 'minuscule' : 'majuscule';
  await expect(page.getByRole('heading', { name: `Trouve toutes les ${LETTRES[cible]}.` })).toBeVisible();

  const plateau = page.getByRole('group', { name: 'Plateau' });
  await expect(plateau.getByRole('button')).toHaveCount(12);
  // Une seule lettre par case, jamais deux fois la même dans la même casse.
  const textes = await plateau.getByRole('button').allTextContents();
  expect(textes.every((t) => t.length === 1)).toBe(true);
  expect(new Set(textes).size).toBe(12);

  const bonnes = cases(page, cible);
  const nombre = await bonnes.count();
  await expect(page.getByText(`Encore ${nombre} à trouver`)).toBeVisible();

  // Une case de l'autre casse : rouge, avec le pourquoi ; le compte ne bouge pas.
  const piege = cases(page, autre).first();
  const lettre = await piege.textContent();
  await piege.click();
  await expect(piege).toHaveCSS('background-color', 'rgb(245, 204, 204)');
  await expect(page.getByRole('status')).toHaveText(`« ${lettre} » est une ${autre}.`);
  await expect(page.getByText(`Encore ${nombre} à trouver`)).toBeVisible();

  // Une bonne case : verte tout de suite, et le compte descend.
  await bonnes.first().click();
  await expect(bonnes.first()).toHaveCSS('background-color', 'rgb(207, 232, 200)');
  await expect(page.getByText(`Encore ${nombre - 1} à trouver`)).toBeVisible();
  // Rejouer une case déjà jugée ne compte pas (`force` : Playwright n'appuie
  // pas de lui-même sur un bouton `aria-disabled`).
  await bonnes.first().click({ force: true });
  await expect(page.getByText(`Encore ${nombre - 1} à trouver`)).toBeVisible();

  for (let i = 1; i < nombre; i++) await bonnes.nth(i).click();
  await expect(page.getByText('Tout est trouvé', { exact: true })).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('Tout est trouvé, avec 1 erreur.');
  await expect(page.getByRole('button', { name: 'Suivant' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Plateau 2 sur 10')).toBeVisible();
});

test('noms : dix plateaux, cinq de noms propres et cinq de noms communs, puis 10 / 10', async ({ page }) => {
  await versExercice(page, /Trouve les noms/);
  const vues: Casse[] = [];
  for (let n = 1; n <= 10; n++) {
    await expect(page.getByText(`Plateau ${n} sur 10`)).toBeVisible();
    const cible = await casseCherchee(page, NOMS);
    vues.push(cible);
    await expect(page.getByRole('heading', { name: `Trouve tous les ${NOMS[cible]}.` })).toBeVisible();
    const bonnes = cases(page, cible);
    const nombre = await bonnes.count();
    for (let i = 0; i < nombre; i++) await bonnes.nth(i).click();
    await expect(page.getByRole('status')).toHaveText('Bravo ! Tout est trouvé, sans erreur.');
    await page.getByRole('button', { name: 'Suivant' }).click();
  }
  expect(vues.filter((c) => c === 'majuscule')).toHaveLength(5);
  await expect(page.getByText('10 / 10')).toBeVisible();
  await expect(page.getByText('plateaux sans erreur')).toBeVisible();
  await page.getByRole('button', { name: 'Encore' }).click();
  await expect(page.getByText('Plateau 1 sur 10')).toBeVisible();
});
