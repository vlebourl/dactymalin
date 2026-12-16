import { expect, test } from 'vitest';
import {
  casseDe, LETTRES_DE_LA_PAIRE, PAIRES_PAR_SERIE, tirerSerie, toucherPaire, trouveeDuPremierCoup,
} from './grammaire-paire';

/* Aléa reproductible : les tirages du test ne dépendent pas de la chance. */
function aleaFixe(graine: number) {
  let etat = graine;
  return () => {
    etat = (etat * 1664525 + 1013904223) % 4294967296;
    return etat / 4294967296;
  };
}
const series = Array.from({ length: 200 }, (_, graine) => tirerSerie(aleaFixe(graine + 1)));

test('les 26 lettres servent', () => {
  expect(LETTRES_DE_LA_PAIRE).toHaveLength(26);
  const vues = new Set(series.flat().map((p) => p.cases[0].toLowerCase()));
  expect(vues.size).toBe(26);
});

test('chaque paire : une lettre dans ses deux casses ; dix lettres différentes par série', () => {
  for (const serie of series) {
    expect(serie).toHaveLength(PAIRES_PAR_SERIE);
    for (const { cases } of serie) {
      expect(cases[0].toLowerCase()).toBe(cases[1].toLowerCase());
      expect(new Set(cases.map(casseDe))).toEqual(new Set(['majuscule', 'minuscule']));
    }
    expect(new Set(serie.map((p) => p.cases[0].toLowerCase())).size).toBe(PAIRES_PAR_SERIE);
  }
});

test('cinq fois chaque casse à toucher, cinq fois la majuscule à gauche', () => {
  const ordres = new Set<string>();
  for (const serie of series) {
    expect(serie.filter((p) => p.cible === 'majuscule')).toHaveLength(5);
    expect(serie.filter((p) => casseDe(p.cases[0]) === 'majuscule')).toHaveLength(5);
    ordres.add(serie.map((p) => `${p.cible}:${casseDe(p.cases[0])}`).join(' '));
  }
  // La place de la bonne case ne suit pas la consigne : les combinaisons varient.
  expect(ordres.size).toBeGreaterThan(50);
});

test('il faut toucher la bonne case ; une erreur reste comptée', () => {
  const paire = { cases: ['b', 'B'] as const, cible: 'majuscule' as const, ratees: [], trouvee: null };
  const ratee = toucherPaire(paire, 0);
  expect(ratee.ratees).toEqual([0]);
  expect(ratee.trouvee).toBeNull();
  expect(toucherPaire(ratee, 0)).toBe(ratee);

  const trouvee = toucherPaire(ratee, 1);
  expect(trouvee.trouvee).toBe(1);
  expect(trouveeDuPremierCoup(trouvee)).toBe(false);
  expect(toucherPaire(trouvee, 0)).toBe(trouvee);

  expect(trouveeDuPremierCoup(toucherPaire(paire, 1))).toBe(true);
  expect(toucherPaire({ ...paire, cible: 'minuscule' }, 0).trouvee).toBe(0);
});
