import { describe, expect, it } from 'vitest';
import {
  EXERCICES_GRAMMAIRE,
  phraseSuivante,
  repondre,
  serieFinie,
  type Serie,
} from './grammaire';

const courante = { phrase: 'Demain, Maël viendra.', categorie: 'futur' as const };
const debut: Serie = { faites: 0, justes: 0, courante, reponse: null };

describe('repondre', () => {
  it('une bonne réponse incrémente justes et faites', () => {
    const s = repondre(debut, 'futur');
    expect(s).toMatchObject({ faites: 1, justes: 1, reponse: 'futur' });
  });
  it('une mauvaise réponse incrémente seulement faites', () => {
    expect(repondre(debut, 'passe')).toMatchObject({ faites: 1, justes: 0, reponse: 'passe' });
  });
  it('une deuxième réponse sur la même phrase ne change rien (double-clic)', () => {
    const une = repondre(debut, 'futur');
    expect(repondre(une, 'passe')).toBe(une);
  });
});

describe('serieFinie', () => {
  it('vraie à 10 réponses seulement', () => {
    expect(serieFinie({ ...debut, faites: 9 })).toBe(false);
    expect(serieFinie({ ...debut, faites: 10 })).toBe(true);
  });
});

describe('phraseSuivante', () => {
  /* Une suite d'aléas rejouée en boucle : le tirage devient prévisible. */
  const suite = (...valeurs: number[]) => {
    let i = 0;
    return () => valeurs[i++ % valeurs.length]!;
  };

  it('retire une phrase déjà vue, et mémorise celle qu’elle retient', () => {
    const premiere = phraseSuivante(new Set(), ['imparfait'], () => 0);
    const vues = new Set([premiere.phrase]);
    /* Six aléas à 0 redonnent la même phrase ; les suivants en donnent une autre. */
    const p = phraseSuivante(vues, ['imparfait'], suite(0, 0, 0, 0, 0, 0, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9));
    expect(p.phrase).not.toBe(premiere.phrase);
    expect(vues.has(p.phrase)).toBe(true);
  });
  it('garde le doublon plutôt que de tourner sans fin', () => {
    const premiere = phraseSuivante(new Set(), ['imparfait'], () => 0);
    expect(phraseSuivante(new Set([premiere.phrase]), ['imparfait'], () => 0)).toEqual(premiere);
  });
});

describe('EXERCICES_GRAMMAIRE', () => {
  it("répertorie les onze exercices jouables", () => {
    expect(EXERCICES_GRAMMAIRE.map((e) => [e.id, e.titre])).toEqual([
      ['temps', 'Passé, présent ou futur ?'],
      ['forme', 'Affirmative ou négative ?'],
      ['negation', 'Mets la phrase à la forme négative'],
      ['grand_petit', 'Le grand ou le petit ?'],
      ['avant_apres', 'Avant ou après ?'],
      ['majuscule_minuscule', 'La majuscule ou la minuscule ?'],
      ['trouve_lettres', 'Trouve les lettres'],
      ['trouve_noms', 'Trouve les noms'],
      ['propre_commun', 'Nom propre ou nom commun ?'],
      ['nombre', 'Singulier ou pluriel ?'],
      ['changement', 'Change le nombre'],
    ]);
  });
});
