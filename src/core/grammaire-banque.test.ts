import { expect, test } from 'vitest';
import { assemblerTuiles, BANQUES, tirerSerie } from './grammaire-banque';

test('la négation élidée s’affiche avec son apostrophe et sans espace', () => {
  expect(assemblerTuiles(['Tom', 'n’', 'écoute', 'pas', 'la', 'radio'], true))
    .toBe('Tom n’écoute pas la radio.');
});

test('Encore épuise les questions inédites avant de remélanger, même au milieu d’une série', () => {
  const banque = BANQUES.forme.slice(0, 23);
  const premiere = tirerSerie(banque);
  const deuxieme = tirerSerie(banque, premiere.vues);
  const troisieme = tirerSerie(banque, deuxieme.vues);
  const quatrieme = tirerSerie(banque, troisieme.vues);
  expect(troisieme.questions.slice(0, 3).every((question) => !deuxieme.vues.has(question))).toBe(true);
  expect(new Set(troisieme.questions).size).toBe(10);
  const debutCycle = troisieme.questions.slice(3);
  expect(quatrieme.questions.some((question) => debutCycle.includes(question))).toBe(false);
  expect(troisieme.questions.slice(0, 3).every((question) => !troisieme.vues.has(question))).toBe(true);
});

test.each(Object.entries(BANQUES))('%s propose 200 énoncés distincts', (_exercice, banque) => {
  expect(banque).toHaveLength(200);
  expect(new Set(banque.map(({ enonce }) => enonce)).size).toBe(200);
});

test('chaque transformation admet la réponse attendue avec les tuiles proposées', () => {
  for (const banque of [BANQUES.negation, BANQUES.changement]) {
    for (const question of banque) {
      if (!('tuiles' in question)) throw new Error(question.enonce);
      const mots = question.solution.replace(/\.$/, '').replace(/n’(?=\S)/g, 'n’ ').split(' ');
      const restantes = [...question.tuiles];
      expect(mots, question.enonce).toHaveLength(question.longueur);
      for (const mot of mots) {
        const index = restantes.indexOf(mot);
        expect(index, question.solution).toBeGreaterThanOrEqual(0);
        restantes.splice(index, 1);
      }
    }
  }
});
