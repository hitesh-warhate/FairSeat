/**
 * Shared Vite settings for every FairSeat React app.
 * Workspace packages are consumed straight from their TypeScript source (instant HMR, no build step),
 * and React is de-duplicated so the UI kit and the app share one instance.
 */
import { fileURLToPath } from 'node:url';

const pkg = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));

export const fairseatAliases = {
  '@fairseat/ui': pkg('ui/src/index.ts'),
  '@fairseat/pricing': pkg('pricing/src/index.ts'),
  '@fairseat/ticket-token': pkg('ticket-token/src/index.ts'),
  '@fairseat/contracts': pkg('contracts/src/index.ts'),
};

export const fairseatDedupe = ['react', 'react-dom', 'react-router-dom', '@tanstack/react-query'];

/** Tailwind must scan the UI kit's source for class names. */
export const uiSourceGlob = pkg('ui/src');
