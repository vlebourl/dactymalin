import { createContext } from 'react';

/* La clé Anthropic détermine la disponibilité de l’exercice sur les temps.
   L’espace parent relit cet état après avoir posé ou retiré la clé. */
export const ContexteMode = createContext<{
  changerDeMode: (() => void) | null;
  rafraichirGrammaire: () => Promise<void>;
}>({
  changerDeMode: null,
  rafraichirGrammaire: async () => {},
});
