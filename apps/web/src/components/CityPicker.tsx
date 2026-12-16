import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useCity } from '../lib/city';

/** Header dropdown listing every city with shows on sale. */
export function CityPicker() {
  const { city, setCity } = useCity();
  const { data } = useQuery({ queryKey: ['cities'], queryFn: () => api.get<Array<{ name: string; shows: number }>>('/cities'), staleTime: 60_000 });
  const cities = data?.length ? data : [{ name: city, shows: 0 }];
  return (
    <label className="relative flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-semibold text-slate-700 ring-1 ring-inset ring-slate-200 hover:bg-slate-50">
      <span aria-hidden>📍</span>
      <span className="sr-only">Your city</span>
      <select value={city} onChange={(e) => setCity(e.target.value)} className="cursor-pointer appearance-none bg-transparent pr-4 focus:outline-none">
        {cities.map((c) => (
          <option key={c.name} value={c.name}>{c.name}</option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-2 text-[10px] text-slate-400" aria-hidden>▼</span>
    </label>
  );
}
