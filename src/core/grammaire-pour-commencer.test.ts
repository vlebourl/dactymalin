import { expect, test } from 'vitest';
import { estUneConsigne } from './consignes';
import { fusionner } from './fusion';
import {
  CRITERE_DE_PASSAGE, fusionnerPaliers, palierApres, palierDe, PALIER_MAX, paliersValides,
} from './grammaire-paliers';
import {
  bonneReponse, CONSIGNES_SUITE, consigneSuite, PALIERS_SUITE, tirerSerieSuite, toucherSuite,
} from './grammaire-suite';
import {
  CONSIGNE_TAILLE, echelleDe, PALIERS_TAILLE, TAILLES_PAR_NOMBRE, tirerSerieTaille, toucherTaille,
} from './grammaire-taille';
import { CONSIGNE_CASSE } from './grammaire-paire';
import { DEFAUTS, estIntact, valider } from './storage';

function aleaFixe(graine: number) {
  let etat = graine;
  return () => {
    etat = (etat * 1664525 + 1013904223) % 4294967296;
    return etat / 4294967296;
  };
}
const graines = Array.from({ length: 200 }, (_, i) => aleaFixe(i + 1));

test('grand / petit : cinq et cinq, le grand à gauche cinq fois, deux formes de suite jamais pareilles', () => {
  for (const alea of graines) {
    const serie = tirerSerieTaille(1, alea);
    expect(serie).toHaveLength(10);
    expect(serie.filter((e) => e.cible === 'grand')).toHaveLength(5);
    expect(serie.filter((e) => e.tailles[0] === 'grand')).toHaveLength(5);
    for (let i = 1; i < serie.length; i++) expect(serie[i].forme).not.toBe(serie[i - 1].forme);
  }
});

test('grand / petit : l’écart se réduit de palier en palier, et revient au plus large après une erreur', () => {
  const ecarts = [1, 2, 3, 4, 5, 6].map((p) => tirerSerieTaille(p, aleaFixe(1))[0].rapport);
  expect(ecarts).toEqual(PALIERS_TAILLE.map((p) => p.rapport));
  const essai = tirerSerieTaille(2, aleaFixe(3))[0];
  const mauvaise = essai.tailles.indexOf(essai.cible === 'grand' ? 'petit' : 'grand');
  const apres = toucherTaille(essai, mauvaise);
  expect(apres.ratees).toEqual([mauvaise]);
  expect(apres.rapport).toBe(4);
  expect(echelleDe(apres, 'grand') / echelleDe(apres, 'petit')).toBeCloseTo(4);
  expect(toucherTaille(apres, 1 - mauvaise).trouvee).toBe(1 - mauvaise);
});

test('grand / petit : deux formes aux niveaux 1-2, trois aux niveaux 3-4, quatre aux niveaux 5-6', () => {
  const nombres = [1, 2, 3, 4, 5, 6].map((p) => tirerSerieTaille(p, aleaFixe(2))[0].tailles.length);
  expect(nombres).toEqual([2, 2, 3, 3, 4, 4]);
  expect(TAILLES_PAR_NOMBRE[3]).toEqual(['petit', 'moyen', 'grand']);
  expect(TAILLES_PAR_NOMBRE[4]).toEqual(['petit', 'moyen petit', 'moyen grand', 'grand']);
});

test('grand / petit à trois et quatre formes : chaque taille demandée, places variées, tailles en ordre', () => {
  for (const palier of [3, 4, 5, 6]) {
    for (const alea of graines.slice(0, 50)) {
      const serie = tirerSerieTaille(palier, alea);
      const tailles = TAILLES_PAR_NOMBRE[serie[0].tailles.length as 3 | 4];
      expect(serie).toHaveLength(10);
      // Parts égales : 4-3-3 à trois formes, 3-3-2-2 à quatre.
      for (const t of tailles) {
        const n = serie.filter((e) => e.cible === t).length;
        expect(n).toBeGreaterThanOrEqual(Math.floor(10 / tailles.length));
        expect(n).toBeLessThanOrEqual(Math.ceil(10 / tailles.length));
      }
      for (const essai of serie) {
        expect([...essai.tailles].sort()).toEqual([...tailles].sort());
        const echelles = tailles.map((t) => echelleDe(essai, t));
        for (let i = 1; i < echelles.length; i++) expect(echelles[i] / echelles[i - 1]).toBeCloseTo(essai.rapport);
        // Même la plus petite reste visible.
        expect(echelles[0]).toBeGreaterThan(0.15);
      }
    }
  }
});

test('grand / petit à quatre formes : une erreur est nommée et ramène l’écart le plus large', () => {
  const essai = tirerSerieTaille(6, aleaFixe(4))[0];
  const mauvaise = essai.tailles.findIndex((t) => t !== essai.cible);
  const apres = toucherTaille(essai, mauvaise);
  expect(apres.ratees).toEqual([mauvaise]);
  expect(apres.rapport).toBe(1.6);
  expect(toucherTaille(apres, essai.tailles.indexOf(essai.cible)).trouvee).toBe(essai.tailles.indexOf(essai.cible));
});

test('avant / après : « avant » seul d’abord, puis « après », puis le mélange, puis des rangées plus longues', () => {
  const sensDu = (p: number) => new Set(tirerSerieSuite(p, aleaFixe(5)).map((e) => e.sens));
  expect(sensDu(1)).toEqual(new Set(['avant']));
  expect(sensDu(2)).toEqual(new Set(['apres']));
  expect(sensDu(3)).toEqual(new Set(['avant', 'apres']));
  expect(tirerSerieSuite(4, aleaFixe(5))[0].elements).toHaveLength(PALIERS_SUITE[3].longueur);
});

test('avant / après : la bonne réponse est toujours dans la rangée, et sa place varie', () => {
  for (const palier of [1, 2, 3, 4]) {
    const places = new Set<number>();
    for (const alea of graines.slice(0, 50)) {
      for (const essai of tirerSerieSuite(palier, alea)) {
        const bonne = bonneReponse(essai);
        expect(bonne).toBeGreaterThanOrEqual(0);
        expect(bonne).toBeLessThan(essai.elements.length);
        expect(new Set(essai.elements.map((e) => e.forme)).size).toBe(essai.elements.length);
        places.add(bonne);
      }
    }
    expect(places.size).toBeGreaterThan(1);
  }
});

test('avant / après : toucher la forme nommée est une erreur', () => {
  const essai = tirerSerieSuite(3, aleaFixe(9))[0];
  expect(toucherSuite(essai, essai.repere).ratees).toEqual([essai.repere]);
  expect(toucherSuite(essai, bonneReponse(essai)).trouvee).toBe(bonneReponse(essai));
});

test('toutes les consignes des exercices « Pour commencer » sont lues par le serveur', () => {
  for (const c of [...Object.values(CONSIGNE_CASSE), ...Object.values(CONSIGNE_TAILLE), ...CONSIGNES_SUITE]) {
    expect(estUneConsigne(c), c).toBe(true);
  }
  expect(consigneSuite('avant', 'etoile')).toBe('Touche ce qui vient juste avant l’étoile.');
  expect(consigneSuite('apres', 'rond')).toBe('Touche ce qui vient juste après le rond.');
});

test('paliers : 9 sur 10 fait passer, jamais au-delà du dernier, jamais en arrière', () => {
  expect(palierDe(undefined, 'grand_petit')).toBe(1);
  expect(palierApres('grand_petit', 1, CRITERE_DE_PASSAGE)).toBe(2);
  expect(palierApres('grand_petit', 1, CRITERE_DE_PASSAGE - 1)).toBe(1);
  expect(PALIER_MAX).toEqual({ grand_petit: 6, avant_apres: 4 });
  expect(palierApres('grand_petit', 4, 10)).toBe(5);
  expect(palierApres('grand_petit', 6, 10)).toBe(6);
  expect(palierApres('avant_apres', 4, 10)).toBe(4);
  expect(fusionnerPaliers({ grand_petit: 3 }, { grand_petit: 2, avant_apres: 2 })).toEqual({ grand_petit: 3, avant_apres: 2 });
});

test('paliers : sauvegardés, relus, et le plus avancé gagne entre deux appareils', () => {
  const avec = { ...DEFAUTS, paliersGrammaire: { grand_petit: 2 } };
  expect(estIntact(avec)).toBe(true);
  expect(valider(avec).paliersGrammaire).toEqual({ grand_petit: 2 });
  // Absents : la sauvegarde d'avant reste saine, et aucun champ vide n'apparaît.
  expect(estIntact(DEFAUTS)).toBe(true);
  expect(Object.keys(valider(DEFAUTS))).not.toContain('paliersGrammaire');
  // Abîmés : le backup vaut mieux ; relus quand même, ils sont oubliés.
  expect(estIntact({ ...DEFAUTS, paliersGrammaire: { grand_petit: 9 } })).toBe(false);
  expect(estIntact({ ...DEFAUTS, paliersGrammaire: { grand_petit: 6 } })).toBe(true);
  expect(estIntact({ ...DEFAUTS, paliersGrammaire: { avant_apres: 6 } })).toBe(false);
  expect(paliersValides({ grand_petit: 'x', avant_apres: 3 })).toEqual({ avant_apres: 3 });
  // Un exercice futur est toléré.
  expect(estIntact({ ...DEFAUTS, paliersGrammaire: { autre: 7 } })).toBe(true);

  const fusion = fusionner(
    { etat: valider({ ...DEFAUTS, paliersGrammaire: { grand_petit: 3 } }), majLe: 1 },
    { etat: valider({ ...DEFAUTS, paliersGrammaire: { grand_petit: 1, avant_apres: 2 } }), majLe: 2 },
  );
  expect(fusion.paliersGrammaire).toEqual({ grand_petit: 3, avant_apres: 2 });
});
