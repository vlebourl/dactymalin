import { expect, test } from 'vitest';
import { determinantAvant, QUESTIONS_PROPRE_COMMUN, SORTES_DE_NOM } from './grammaire-noms';

const banque = QUESTIONS_PROPRE_COMMUN.map((question) => {
  if (!('choix' in question) || !question.indices) throw new Error(question.enonce);
  return { ...question, mot: question.indices[0] };
});
const propres = banque.filter(({ solution }) => solution === 'Nom propre');
const communs = banque.filter(({ solution }) => solution === 'Nom commun');
const JOURS_ET_MOIS = /^(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)$/i;
const occurrences = (phrase: string, mot: string) =>
  phrase.match(new RegExp(`(?<![\\p{L}\\p{M}])${mot}(?![\\p{L}\\p{M}])`, 'giu'))?.length ?? 0;

test('la banque compte autant de noms propres que de noms communs, en alternance', () => {
  expect(propres).toHaveLength(100);
  expect(communs).toHaveLength(100);
  expect(banque.every(({ solution }, i) => solution === SORTES_DE_NOM[i % 2])).toBe(true);
});

test('le mot cité apparaît une seule fois dans sa phrase, tel qu’il est écrit', () => {
  for (const { enonce, mot, consigne } of banque) {
    expect(occurrences(enonce, mot), enonce).toBe(1);
    expect(enonce.includes(mot), enonce).toBe(true);
    expect(consigne).toBe(`Le mot « ${mot} » est-il un nom propre ou un nom commun ?`);
  }
});

test('un nom propre a toujours sa majuscule ; un nom commun ne l’a qu’en début de phrase', () => {
  for (const { mot } of propres) expect(mot[0], mot).toBe(mot[0].toUpperCase());
  for (const { enonce, mot } of communs) {
    const majuscule = mot[0] !== mot[0].toLowerCase();
    expect(majuscule, enonce).toBe(enonce.startsWith(mot));
    // Seuls les jours et les mois commencent une phrase sans déterminant.
    if (majuscule) expect(mot, enonce).toMatch(JOURS_ET_MOIS);
  }
});

test('jours et mois : noms communs, dont une partie en début de phrase', () => {
  const temps = communs.filter(({ mot }) => JOURS_ET_MOIS.test(mot));
  expect(temps.length).toBeGreaterThanOrEqual(12);
  expect(temps.filter(({ enonce, mot }) => enonce.startsWith(mot)).length).toBeGreaterThanOrEqual(5);
  expect(propres.some(({ mot }) => JOURS_ET_MOIS.test(mot))).toBe(false);
});

test('une vingtaine de noms propres suivent un déterminant, et l’indice le dit', () => {
  const apresDeterminant = propres.filter(({ enonce, mot }) => determinantAvant(enonce, mot));
  expect(apresDeterminant.length).toBeGreaterThanOrEqual(20);
  expect(banque.find(({ mot }) => mot === 'Loire')).toMatchObject({
    indice: '« Loire » est le nom d’un fleuve précis : il garde sa majuscule, même après « la ».',
  });
  expect(banque.find(({ mot }) => mot === 'Espagne')?.indice).toContain('même après « l’ »');
  expect(banque.find(({ mot }) => mot === 'Seine')?.indice).toContain('même après « la »');
  expect(determinantAvant('Les enfants dansent sur le pont d’Avignon.', 'Avignon')).toBeNull();
  expect(determinantAvant('Le chien de Lina s’appelle Rex.', 'Lina')).toBeNull();
});

test('les indices expliquent par le sens, sans répéter la réponse', () => {
  expect(banque.find(({ mot }) => mot === 'Paris')?.indice)
    .toBe('« Paris » est le nom d’une ville précise : il prend toujours une majuscule.');
  expect(banque.find(({ mot }) => mot === 'Lundi')?.indice)
    .toBe('« Lundi » revient chaque semaine. Sa majuscule vient du début de la phrase.');
  expect(banque.find(({ mot }) => mot === 'octobre')?.indice)
    .toBe('« octobre » revient chaque année : il s’écrit sans majuscule.');
  expect(banque.find(({ mot }) => mot === 'cheval')?.indice)
    .toBe('« cheval » sert à nommer tous les chevaux : il s’écrit sans majuscule.');
  for (const { indice } of banque) expect(indice).not.toMatch(/nom (propre|commun)/i);
});

test('les cas litigieux exclus n’apparaissent dans aucune phrase', () => {
  const exclus = /(?<![\p{L}])(maman|papa|terre|lune|soleil|français|française|anglais|européens?|parisiens?|renault|nutella|lego)(?![\p{L}])/iu;
  for (const { enonce } of banque) expect(enonce, enonce).not.toMatch(exclus);
});
