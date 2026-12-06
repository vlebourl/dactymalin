import { createContext } from 'react';

/* L'accueil de l'orthographe y lit comment revenir au choix du mode. */
export const ContexteMode = createContext<{ changerDeMode: (() => void) | null }>({
  changerDeMode: null,
});
