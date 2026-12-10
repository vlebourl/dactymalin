import { expect, test } from 'vitest';
import {
  CASES_PAR_PLATEAU, casse, LETTRES_DU_PLATEAU, nouveauPlateau, PLATEAUX_PAR_SERIE, resteATrouver,
  tirerCibles, tirerPlateau, toucher,
  type SortePlateau,
} from './grammaire-plateau';
import { MOTS_COMMUNS, MOTS_PROPRES } from './grammaire-noms';

/* Aléa reproductible : les tirages du test ne dépendent pas de la chance. */
function aleaFixe(graine: number) {
  let etat = graine;
  return () => {
    etat = (etat * 1664525 + 1013904223) % 4294967296;
    return etat / 4294967296;
  };
}
const tirages = (sorte: SortePlateau) =>
  Array.from({ length: 300 }, (_, graine) => tirerPlateau(sorte, aleaFixe(graine + 1)));

for (const sorte of ['lettres', 'noms'] as const) {
  test(`${sorte} : douze cases, jamais deux fois la même dans la même casse`, () => {
    for (const cases of tirages(sorte)) {
      expect(cases).toHaveLength(CASES_PAR_PLATEAU);
      expect(new Set(cases).size, cases.join(' ')).toBe(CASES_PAR_PLATEAU);
    }
  });

  test(`${sorte} : au moins un couple dans les deux casses, et quatre cases de chaque casse`, () => {
    for (const cases of tirages(sorte)) {
      const minuscules = cases.map((c) => c.toLowerCase());
      expect(new Set(minuscules).size, cases.join(' ')).toBeLessThan(CASES_PAR_PLATEAU);
      const hautes = cases.filter((c) => casse(c) === 'majuscule').length;
      expect(hautes, cases.join(' ')).toBeGreaterThanOrEqual(4);
      expect(CASES_PAR_PLATEAU - hautes, cases.join(' ')).toBeGreaterThanOrEqual(4);
    }
  });
}

test('lettres : une seule lettre par case, parmi celles dont les deux casses se distinguent', () => {
  for (const cases of tirages('lettres')) {
    for (const c of cases) expect(LETTRES_DU_PLATEAU, c).toContain(c.toLowerCase());
  }
  for (const ambigue of 'cikloopsuvwxz') expect(LETTRES_DU_PLATEAU).not.toContain(ambigue);
});

test('noms : un nom propre de la banque ne sert jamais de nom commun, et inversement', () => {
  const communs = new Set(MOTS_COMMUNS);
  for (const propre of MOTS_PROPRES) expect(communs.has(propre.toLowerCase()), propre).toBe(false);
  for (const commun of MOTS_COMMUNS) expect(casse(commun), commun).toBe('minuscule');
});

test('chaque case est jugée une seule fois, et le plateau s’arrête quand tout est trouvé', () => {
  let plateau = nouveauPlateau('lettres', 'majuscule', aleaFixe(7));
  const cibles = plateau.cases.flatMap((c, i) => (casse(c) === 'majuscule' ? [i] : []));
  const piege = plateau.cases.findIndex((c) => casse(c) === 'minuscule');
  expect(resteATrouver(plateau)).toBe(cibles.length);

  plateau = toucher(toucher(plateau, piege), piege);
  expect(plateau.ratees).toEqual([piege]);
  plateau = toucher(toucher(plateau, cibles[0]), cibles[0]);
  expect(resteATrouver(plateau)).toBe(cibles.length - 1);

  for (const i of cibles) plateau = toucher(plateau, i);
  expect(resteATrouver(plateau)).toBe(0);
  const autrePiege = plateau.cases.findIndex((c, i) => casse(c) === 'minuscule' && i !== piege);
  expect(toucher(plateau, autrePiege)).toBe(plateau);
});

test('la sorte cherchée peut être la minuscule', () => {
  const plateau = nouveauPlateau('noms', 'minuscule', aleaFixe(3));
  const commun = plateau.cases.findIndex((c) => casse(c) === 'minuscule');
  expect(toucher(plateau, commun).trouvees).toEqual([commun]);
});

test('une série : dix plateaux, cinq pour chaque casse, dans un ordre qui change', () => {
  const ordres = new Set<string>();
  for (let graine = 1; graine <= 50; graine++) {
    const cibles = tirerCibles(aleaFixe(graine));
    expect(cibles).toHaveLength(PLATEAUX_PAR_SERIE);
    expect(cibles.filter((c) => c === 'majuscule')).toHaveLength(5);
    ordres.add(cibles.join(' '));
  }
  expect(ordres.size).toBeGreaterThan(10);
});
