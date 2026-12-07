import { expect, test } from 'vitest';
import { assemblerTuiles, BANQUES, tirerSerie } from './grammaire-banque';

test('la négation élidée s’affiche avec son apostrophe et sans espace', () => {
  expect(assemblerTuiles(['Tom', 'n’', 'écoute', 'pas', 'la radio.']))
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
      const restantes = [...question.tuiles];
      let solution = question.solution;
      for (let i = 0; i < question.longueur; i++) {
        const index = restantes.findIndex((tuile) =>
          solution === tuile || solution.startsWith(tuile + ' ') ||
          (tuile === 'n’' && solution.startsWith(tuile)),
        );
        expect(index, question.solution).toBeGreaterThanOrEqual(0);
        solution = solution.slice(restantes[index].length).trimStart();
        restantes.splice(index, 1);
      }
      expect(solution).toBe('');
    }
  }
});

test('les tuiles de négation gardent ensemble le sujet et le complément', () => {
  const question = BANQUES.negation.find(({ enonce }) => enonce === 'La grenouille attrape la mouche.');
  expect(question).toMatchObject({
    tuiles: ['La grenouille', 'attrape', 'la mouche.', 'ne', 'n’', 'pas'],
    longueur: 5,
  });
  const sansComplement = BANQUES.negation.find(({ solution }) => solution.endsWith(' pas.'));
  expect(sansComplement).toMatchObject({
    tuiles: expect.arrayContaining(['pas.']),
    longueur: 4,
  });
});

test('les marques du pluriel distinguent les terminaisons ajoutées des lettres déjà présentes', () => {
  expect(BANQUES.nombre.find(({ enonce }) => enonce === 'les petits chats'))
    .toMatchObject({ marques: ['les', 's', 's'] });
  expect(BANQUES.nombre.find(({ enonce }) => enonce === 'les petites souris'))
    .toMatchObject({ marques: ['les', 's', ''] });
});

test('« Change le nombre » range ses tuiles mot après mot, singulier puis pluriel', () => {
  const tuilesDe = (enonce: string) => {
    const question = BANQUES.changement.find((q) => q.enonce === enonce)!;
    if (!('tuiles' in question)) throw new Error(enonce);
    expect(question.ordonnees).toBe(true);
    return question.tuiles;
  };
  const attendues = ['la', 'les', 'clé', 'clés', 'dorée', 'dorées'];
  expect(tuilesDe('la clé dorée')).toEqual(attendues);
  expect(tuilesDe('les clés dorées')).toEqual(attendues);
  // Adjectif avant le nom : l'ordre du groupe ; un mot invariable n'a qu'une tuile.
  expect(tuilesDe('le gros sac')).toEqual(['le', 'les', 'gros', 'sac', 'sacs']);
});
