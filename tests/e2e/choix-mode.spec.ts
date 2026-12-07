import { expect, test, type Page } from '@playwright/test';
import { avecChoixDuMode, ouvrir } from './helpers/app';

test('le choix du mode ouvre l’app, et l’orthographe permet d’y revenir', async ({ page }) => {
  /* `ouvrir` entre droit dans l'orthographe ; on rend à l'app son entrée
     réelle, puis on la relance. */
  await ouvrir(page);
  await avecChoixDuMode(page);
  await page.reload();
  await page.waitForSelector('body[data-vue="MODE"]');
  await page.getByRole('button', { name: 'Orthographe' }).click();
  await page.waitForSelector('body[data-vue="V1"]');
  await page.getByRole('button', { name: 'Changer de mode' }).click();
  await page.waitForSelector('body[data-vue="MODE"]');
});

async function ouvrirMenu(page: Page) {
  await ouvrir(page);
  await page.getByRole('button', { name: 'Changer de mode' }).click();
  await page.getByRole('button', { name: 'Grammaire' }).click();
}

test('le menu propose les trois thèmes', async ({ page }) => {
  await ouvrirMenu(page);
  for (const theme of ['Passé, présent ou futur ?', 'Affirmatif ou négatif ?', 'Les noms']) {
    await expect(page.getByRole('button', { name: theme, exact: true })).toBeVisible();
  }
});

test('une phrase peut être classée et corrigée', async ({ page }) => {
  await ouvrirMenu(page);
  await page.evaluate(() => { Math.random = () => 0.999; });
  await page.getByRole('button', { name: 'Affirmatif ou négatif ?', exact: true }).click();
  await page.getByRole('button', { name: /Affirmative ou négative/ }).click();
  await expect(page.getByText('Question 1 sur 10')).toBeVisible();
  await page.getByRole('button', { name: 'Négative', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Affirmative');
  // même retour que l'exercice sur les temps : la bonne réponse et l'erreur sont marquées
  await expect(page.locator('[data-juste="oui"]')).toHaveText(/Affirmative/);
  await expect(page.locator('[data-juste="oui"]')).toHaveCSS('background-color', 'rgb(207, 232, 200)');
  await expect(page.getByRole('button', { name: /Négative/ })).toHaveCSS('background-color', 'rgb(245, 204, 204)');
  await page.getByRole('button', { name: 'Suivant' }).click();
  await expect(page.getByText('Question 2 sur 10')).toBeVisible();
  await page.getByRole('button', { name: 'Affirmative', exact: true }).click();
  await expect(page.locator('[data-enonce] mark')).toHaveText(['n’', 'pas']);
  await expect(page.getByRole('status')).toHaveText('Négative. « n’ » et « pas » entourent le verbe.');
});

test('les tuiles groupées composent la réponse au fil des clics', async ({ page }) => {
  await ouvrirMenu(page);
  await page.evaluate(() => { Math.random = () => 0.999; });
  await page.getByRole('button', { name: 'Affirmatif ou négatif ?', exact: true }).click();
  await page.getByRole('button', { name: /Mets la phrase à la forme négative/ }).click();
  const choix = page.getByRole('group', { name: 'Tuiles disponibles' });
  const valider = page.getByRole('button', { name: 'Valider' });
  await expect(valider).toBeDisabled();
  await expect(choix.getByRole('button', { name: 'ne', exact: true })).toBeVisible();
  await expect(choix.getByRole('button', { name: 'n’', exact: true })).toBeVisible();
  /* Une tuile posée par erreur se reprend : « Effacer » retire la dernière et
     la rend aux tuiles disponibles. */
  const effacer = page.getByRole('button', { name: 'Effacer' });
  await expect(effacer).toBeDisabled();
  await choix.getByRole('button', { name: 'Lina', exact: true }).click();
  await choix.getByRole('button', { name: 'pas.', exact: true }).click();
  await expect(page.getByRole('group', { name: 'Ta réponse' })).toHaveText('Lina pas.');
  await effacer.click();
  await expect(page.getByRole('group', { name: 'Ta réponse' })).toHaveText('Lina');
  await expect(choix.getByRole('button', { name: 'pas.', exact: true })).toBeEnabled();
  for (const mot of ['joue', 'pas.']) {
    await choix.getByRole('button', { name: mot, exact: true }).click();
  }
  await expect(page.getByRole('group', { name: 'Ta réponse' })).toHaveText('Lina joue pas.');
  await expect(valider).toBeEnabled();
  await valider.click();
  await expect(page.getByRole('status')).toContainText(/entourent le verbe/);
  await expect(page.locator('[data-enonce] mark')).toHaveText('joue');
  await expect(page.getByRole('group', { name: 'Ta réponse' })).toHaveText('Correction · Lina ne joue pas.');
  await page.getByRole('button', { name: 'Suivant' }).click();
  await expect(page.getByText('Question 2 sur 10')).toBeVisible();
  for (const mot of ['Tom', 'n’', 'écoute', 'pas', 'la radio.']) {
    await choix.getByRole('button', { name: mot, exact: true }).click();
  }
  await expect(page.getByRole('group', { name: 'Ta réponse' }))
    .toContainText('Tom n’écoute pas la radio.');
  await valider.click();
  await expect(page.getByRole('status')).toHaveText('Bravo !');
  await expect(page.getByRole('group', { name: 'Ta réponse' }).locator('mark')).toHaveText(['n’', 'pas']);
});

test('le nombre se reconnaît puis se transforme avec les deux formes en tuiles', async ({ page }) => {
  await ouvrirMenu(page);
  // Cette valeur conserve l’ordre de la banque et rend le premier exemple reproductible.
  await page.evaluate(() => { Math.random = () => 0.999; });
  await page.getByRole('button', { name: 'Les noms', exact: true }).click();
  await page.getByRole('button', { name: /Trouve le nombre du groupe/ }).click();
  await expect(page.getByText('le petit chat', { exact: true })).toBeVisible();
  await expect(page.locator('mark')).toHaveCount(0);
  await page.getByRole('button', { name: 'Pluriel', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('« le » indique le singulier');
  await expect(page.locator('[data-enonce] mark')).toHaveText('le');
  await expect(page.getByRole('status')).toHaveText('Singulier. « le » indique le singulier.');
  await page.getByRole('button', { name: 'Suivant' }).click();
  await expect(page.getByText('Question 2 sur 10')).toBeVisible();
  await page.getByRole('button', { name: 'Pluriel', exact: true }).click();
  await expect(page.locator('[data-enonce] mark')).toHaveText(['les', 's', 's']);
  await page.getByRole('button', { name: 'Suivant' }).click();
  await expect(page.getByText('Question 3 sur 10')).toBeVisible();

  // « Autre exercice » rouvre la liste du thème quitté, pas celle des thèmes.
  await page.getByRole('button', { name: 'Autre exercice' }).click();
  await expect(page.getByRole('heading', { name: 'Quel exercice ?' })).toBeVisible();
  await page.getByRole('button', { name: /Change le nombre/ }).click();
  await expect(page.getByText('Mets le groupe au pluriel.')).toBeVisible();
  const choix = page.getByRole('group', { name: 'Tuiles disponibles' });
  // Tuiles rangées : chaque mot du groupe, au singulier puis au pluriel.
  await expect(choix.getByRole('button')).toHaveText(['le', 'les', 'petit', 'petits', 'chat', 'chats']);
  for (const mot of ['les', 'petits', 'chats']) {
    await choix.getByRole('button', { name: mot, exact: true }).click();
  }
  await page.getByRole('button', { name: 'Valider' }).click();
  await expect(page.getByRole('status')).toHaveText('Bravo !');
  await expect(page.locator('[data-enonce] mark')).toHaveText('le');
  await expect(page.getByRole('group', { name: 'Ta réponse' }).locator('mark')).toHaveText(['les', 's', 's']);
  await page.getByRole('button', { name: 'Suivant' }).click();
  await expect(page.getByText('Mets le groupe au singulier.')).toBeVisible();
});

test('nom propre ou nom commun : le mot cité se classe, même en début de phrase', async ({ page }) => {
  await ouvrirMenu(page);
  // Cette valeur conserve l’ordre de la banque : la Loire, puis Lundi.
  await page.evaluate(() => { Math.random = () => 0.999; });
  await page.getByRole('button', { name: 'Les noms', exact: true }).click();
  await expect(page.getByRole('button', { name: /Singulier ou pluriel/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Change le nombre/ })).toBeVisible();
  await page.getByRole('button', { name: /Nom propre ou nom commun/ }).click();
  await expect(page.getByRole('heading', { name: 'Le mot « Loire » est-il un nom propre ou un nom commun ?' }))
    .toBeVisible();
  await expect(page.locator('[data-enonce]')).toHaveText('Le bateau descend la Loire.');
  // Avant la réponse, le mot à classer est désigné, sans couleur de verdict.
  const cible = page.locator('[data-enonce] mark');
  await expect(cible).toHaveText('Loire');
  await expect(cible).not.toHaveCSS('background-color', 'rgb(245, 204, 204)');
  await expect(cible).not.toHaveCSS('background-color', 'rgb(207, 232, 200)');
  await page.getByRole('button', { name: 'Nom commun', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText(
    'Nom propre. « Loire » est le nom d’un fleuve précis : il garde sa majuscule, même après « la ».',
  );
  const indice = page.locator('[data-enonce] mark');
  await expect(indice).toHaveText('Loire');
  await expect(indice).toHaveCSS('background-color', 'rgb(245, 204, 204)');
  await page.getByRole('button', { name: 'Suivant' }).click();
  await expect(page.getByText('Question 2 sur 10')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Le mot « Lundi » est-il un nom propre ou un nom commun ?' }))
    .toBeVisible();
  await page.getByRole('button', { name: 'Nom commun', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Bravo !');
  await expect(page.locator('[data-enonce] mark')).toHaveText('Lundi');
  await page.getByRole('button', { name: 'Suivant' }).click();
  await expect(page.getByText('Question 3 sur 10')).toBeVisible();
});
