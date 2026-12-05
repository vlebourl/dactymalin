/**
 * Le cache des SONS de dictée gardés sur l'appareil (Cache Storage). La voix
 * (`src/ui/voix.ts`) le remplit ; ce fichier n'en connaît que le nom, pour que
 * la déconnexion (`sync.ts`) puisse le vider sans dépendre de l'interface.
 *
 * `public/sw.js` connaît ce nom lui aussi : son ménage des vieux caches
 * l'épargne. Le chiffre change avec la VOIX (modèle ou lenteur de
 * `server/src/lib/voix.ts`), sans quoi l'ancienne resterait servie.
 */
export const CACHE_VOIX = 'tapeavecmoi-voix-v1';

/**
 * Efface les sons gardés. L'adresse de chaque son porte le MOT qu'il dit : ce
 * cache est une copie de la bibliothèque du compte, et part avec elle.
 */
export function oublierLesSons(): void {
  if (typeof caches === 'undefined') return;
  void caches.delete(CACHE_VOIX).catch(() => {
    /* rien à effacer */
  });
}
