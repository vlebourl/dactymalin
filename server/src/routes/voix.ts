import { eq } from 'drizzle-orm';
import { Hono, type Context } from 'hono';
import type { Auth } from '../auth';
import type { Base } from '../db/client';
import { liste } from '../db/schema';
import { exigeSession, type AvecCompte } from '../lib/session';
import { limiterDebit } from '../lib/debit';
import { LENTEUR_CONSIGNE, type Synthese } from '../lib/voix';
import { estUneConsigne } from '../../../src/core/consignes';

/** Un son, ou 503 : sans Piper ou synthèse en échec. Le mot d'une dictée reste alors muet. */
function rendreLeSon(c: Context, son: Buffer | null) {
  if (!son) return c.json({ erreur: 'voix indisponible', code: 'VOIX_INDISPONIBLE' }, 503);
  return c.body(new Uint8Array(son), 200, {
    'Content-Type': 'audio/wav',
    /* `private` : la réponse vit derrière une session. Un mois : un son ne
       change que si la voix change, et un déploiement n'arrive pas à chaque
       dictée. */
    'Cache-Control': 'private, max-age=2592000',
  });
}

/**
 * La voix de la dictée (#124). Sans Piper, `synthese` est `null` : `/etat` le
 * dit, `/mot` répond 503, et le client n'ouvre la dictée que s'il a déjà les sons.
 */
export function routesVoix(base: Base, auth: Auth, synthese: Synthese | null) {
  const app = new Hono<AvecCompte>();

  app.use('*', exigeSession(auth));
  /* Large : une tablette neuve fait venir toute la bibliothèque d'un coup, un
     son après l'autre. Ce qui protège le CPU, c'est la synthèse — une à la
     fois, file bornée, mots du compte seulement (`lib/voix.ts`) ; ce plafond
     n'arrête qu'une boucle folle. */
  app.use('*', limiterDebit(1200, 60_000));

  app.get('/etat', (c) => c.json({ disponible: synthese !== null }));

  /**
   * Le son d'UN mot — et seulement d'un mot d'une liste de CE compte. Une
   * synthèse ouverte à n'importe quel texte serait un service vocal gratuit
   * pour qui possède un compte, payé par le CPU de la maison.
   */
  app.get('/mot', async (c) => {
    const mot = c.req.query('mot') ?? '';
    const lignes = await base
      .select({ mots: liste.mots })
      .from(liste)
      .where(eq(liste.userId, c.get('userId')));
    if (!mot || !lignes.some((l) => l.mots.includes(mot))) {
      return c.json({ erreur: 'mot inconnu', code: 'MOT_INCONNU' }, 404);
    }
    return rendreLeSon(c, synthese ? await synthese(mot) : null);
  });

  /** Une consigne lue à voix haute — et seulement une consigne de l'app (#126). */
  app.get('/consigne', async (c) => {
    const texte = c.req.query('t') ?? '';
    if (!estUneConsigne(texte)) {
      return c.json({ erreur: 'consigne inconnue', code: 'CONSIGNE_INCONNUE' }, 404);
    }
    return rendreLeSon(c, synthese ? await synthese(texte, LENTEUR_CONSIGNE) : null);
  });

  return app;
}
