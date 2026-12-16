/**
 * The fan's chosen city (like BookMyShow's city picker). Remembered on this device.
 * Listings, movie showtimes and event pages are filtered to it.
 */
import { createContext, type ReactNode, useContext, useState } from 'react';

const KEY = 'fs.city';
const DEFAULT_CITY = 'Mumbai';

const Ctx = createContext<{ city: string; setCity: (c: string) => void }>({ city: DEFAULT_CITY, setCity: () => undefined });

export function CityProvider({ children }: { children: ReactNode }) {
  const [city, set] = useState(() => localStorage.getItem(KEY) ?? DEFAULT_CITY);
  const setCity = (c: string) => {
    localStorage.setItem(KEY, c);
    set(c);
  };
  return <Ctx.Provider value={{ city, setCity }}>{children}</Ctx.Provider>;
}

export const useCity = () => useContext(Ctx);
