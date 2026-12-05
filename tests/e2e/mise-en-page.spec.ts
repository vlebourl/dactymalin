import { expect, test, type Locator, type Page } from '@playwright/test';
import { creeListe, ouvrir } from './helpers/app';

/**
 * Mise en page des écrans repris par la passe de design : ce qui sortait de
 * l'écran ou de son panneau, et qu'aucun test ne voyait — `debordement.spec`
 * ne mesure que l'horizontale de la page entière.
 */

/** L'élément tient-il, en largeur, dans son conteneur ? */
async function tientDans(element: Locator, conteneur: Locator): Promise<void> {
  const [e, c] = [await element.boundingBox(), await conteneur.boundingBox()];
  expect(e && c, 'élément ou conteneur introuvable').toBeTruthy();
  expect(e!.x, 'dépasse à gauche').toBeGreaterThanOrEqual(c!.x - 0.5);
  expect(e!.x + e!.width, 'dépasse à droite').toBeLessThanOrEqual(c!.x + c!.width + 0.5);
}

const ecran = (page: Page) => page.locator('body');

test('à 390 px, la question réservée aux parents tient dans l’écran', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await ouvrir(page, 'fr-FR', 1);
  await page.evaluate(() => {
    (globalThis as { __porteAdulteOuverte?: boolean }).__porteAdulteOuverte = false;
  });
  await page.getByLabel('Réglages').click();
  await page.getByRole('button', { name: 'Ouvrir' }).click();
  const porte = page.getByRole('group', { name: 'Question réservée aux parents' });
  await tientDans(porte, ecran(page));
  await tientDans(page.getByRole('textbox', { name: /Combien font/ }), porte);
  await tientDans(page.getByRole('button', { name: 'Laisser tomber' }), porte);
});

for (const largeur of [390, 1024, 1280]) {
  test(`à ${largeur} px, modifier une liste ne sort pas du panneau du compte`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 844 });
    await ouvrir(page, 'fr-FR', 1);
    await creeListe(page, 'Les animaux de la ferme', ['vache', 'poule']);
    await page.getByLabel('Réglages').click();
    await page.getByRole('button', { name: 'Ouvrir' }).click();
    await page.getByRole('button', { name: 'Modifier Les animaux de la ferme' }).click();
    const panneau = page.locator('div:has(> h2)').filter({ hasText: 'Nos listes' }).first();
    await tientDans(page.getByLabel('Les mots de Les animaux de la ferme'), panneau);
    await tientDans(page.getByRole('button', { name: 'Enregistrer' }), panneau);
    // le prénom d'exemple n'est plus coupé : le champ prend la place de sa ligne
    const prenom = page.getByLabel('Prénom du nouvel enfant');
    expect(await prenom.evaluate((c: HTMLInputElement) => c.scrollWidth <= c.clientWidth)).toBe(true);
  });
}

/* Des portables larges et bas : 1366 × 768 d'écran laissent 650 px à la page. */
for (const [largeur, hauteur] of [
  [1366, 650],
  [1280, 720],
  [1280, 800],
  [1440, 800],
]) {
  test(`à ${largeur} × ${hauteur}, l’accueil sans liste tient en hauteur`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: hauteur });
    await ouvrir(page, 'fr-FR', 3);
    await page.evaluate(() => document.fonts.ready);
    const entete = await page.locator('header').boundingBox();
    const logo = await page.getByRole('img', { name: 'DactyMalin' }).boundingBox();
    const dernier = await page.getByRole('button', { name: 'Revoir : où mettre mes doigts' }).boundingBox();
    expect(logo!.y, 'le logo passe sous l’en-tête').toBeGreaterThanOrEqual(entete!.y + entete!.height - 0.5);
    expect(dernier!.y + dernier!.height, 'le dernier lien sort par le bas').toBeLessThanOrEqual(hauteur + 0.5);
  });
}
