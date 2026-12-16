import { expect, test, type Page } from '@playwright/test';
import { ouvrir } from './helpers/app';

async function versExercice(page: Page) {
  await ouvrir(page);
  await page.getByRole('button', { name: 'Changer de mode' }).click();
  await page.getByRole('button', { name: 'Grammaire' }).click();
  await page.getByRole('button', { name: 'Pour commencer', exact: true }).click();
  await page.getByRole('button', { name: /La majuscule ou la minuscule/ }).click();
  await expect(page.getByText('Lettre 1 sur 10')).toBeVisible();
}
type Casse = 'majuscule' | 'minuscule';
const paire = (page: Page) => page.getByRole('group', { name: 'Les deux lettres' });
async function casseDemandee(page: Page): Promise<Casse> {
  const c = await page.getByRole('heading', { level: 1 }).locator('mark').textContent();
  if (c !== 'majuscule' && c !== 'minuscule') throw new Error(`consigne inattendue : ${c}`);
  return c;
}

test('une erreur dit pourquoi ; la bonne case fait passer seule à la lettre suivante', async ({ page }) => {
  await versExercice(page);
  const cible = await casseDemandee(page);
  const autre: Casse = cible === 'majuscule' ? 'minuscule' : 'majuscule';
  await expect(page.getByRole('heading', { name: `Touche la ${cible}.` })).toBeVisible();

  // Deux cases : la même lettre, dans ses deux casses.
  const textes = await paire(page).getByRole('button').allTextContents();
  expect(textes).toHaveLength(2);
  expect(textes[0].toLowerCase()).toBe(textes[1].toLowerCase());
  expect(textes[0]).not.toBe(textes[1]);

  const piege = paire(page).locator(`[data-casse="${autre}"]`);
  const lettre = await piege.textContent();
  await piege.click();
  await expect(piege).toHaveCSS('background-color', 'rgb(245, 204, 204)');
  await expect(page.getByRole('status')).toHaveText(`Non, « ${lettre} » est la ${autre}. Touche la ${cible}.`);
  await expect(page.getByText('Lettre 1 sur 10')).toBeVisible();

  const bonne = paire(page).locator(`[data-casse="${cible}"]`);
  await bonne.click();
  await expect(bonne).toHaveCSS('background-color', 'rgb(207, 232, 200)');
  await expect(page.getByRole('status')).toContainText('Bravo !');
  // Pas de « Suivant » : la lettre suivante arrive d'elle-même.
  await expect(page.getByRole('button', { name: 'Suivant' })).toHaveCount(0);
  await expect(page.getByText('Lettre 2 sur 10')).toBeVisible();
});

test('dix lettres, cinq majuscules et cinq minuscules à toucher, la majuscule pas toujours à gauche', async ({ page }) => {
  await versExercice(page);
  const demandees: Casse[] = [];
  const aGauche: Casse[] = [];
  for (let n = 1; n <= 10; n++) {
    await expect(page.getByText(`Lettre ${n} sur 10`)).toBeVisible();
    const cible = await casseDemandee(page);
    demandees.push(cible);
    aGauche.push((await paire(page).getByRole('button').first().getAttribute('data-casse')) as Casse);
    await paire(page).locator(`[data-casse="${cible}"]`).click();
  }
  expect(demandees.filter((c) => c === 'majuscule')).toHaveLength(5);
  expect(aGauche.filter((c) => c === 'majuscule')).toHaveLength(5);
  await expect(page.getByText('10 / 10')).toBeVisible();
  await expect(page.getByText('lettres trouvées du premier coup')).toBeVisible();
});
