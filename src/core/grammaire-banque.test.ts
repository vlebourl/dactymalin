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
