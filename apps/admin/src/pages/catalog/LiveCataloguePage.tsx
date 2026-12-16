/**
 * Live catalogue
 * Movies now playing in India, synced from TMDB every 6 hours, with showtimes scheduled
 * automatically across every cinema screen. Admins can run the sync on demand.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Badge, Button, Card, errorMessage, formatDateTime, Loading, PageHeader, Poster, Rating, Table, Td } from '@fairseat/ui';
import { api } from '../../lib/api';

interface CatalogOverview {
  status: {
    configured: boolean;
    running: boolean;
    lastRun: null | { at: string; ok: boolean; imported: number; unlisted: number; showsCreated: number; error?: string; durationMs: number };
  };
  movies: Array<{ id: string; title: string; slug: string; source: string; listed: boolean; rating: number | null; language: string | null; certificate: string | null; posterUrl: string | null; upcomingShows: number; syncedAt: string | null }>;
}

export function LiveCataloguePage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['catalog'], queryFn: () => api.get<CatalogOverview>('/admin/catalog') });
  const sync = useMutation({ mutationFn: () => api.post('/admin/catalog/sync'), onSuccess: () => qc.invalidateQueries({ queryKey: ['catalog'] }) });
  if (isLoading || !data) return <Loading />;
  const { status, movies } = data;
  const last = status.lastRun;

  return (
    <>
      <PageHeader
        title="Live catalogue"
        subtitle="Movies now playing in India, pulled from TMDB every 6 hours. Showtimes are scheduled on every cinema screen and priced from the cinema’s published rate card."
        actions={<Button onClick={() => sync.mutate()} loading={sync.isPending || status.running} disabled={!status.configured}>Sync now</Button>}
      />

      {!status.configured ? (
        <Alert tone="warning" className="mb-6" title="TMDB is not connected">
          Add your free TMDB key to <code className="font-mono">.env</code> as <code className="font-mono">TMDB_READ_TOKEN</code> (or <code className="font-mono">TMDB_API_KEY</code>) and restart the API. Until then the site shows the demo movies.
        </Alert>
      ) : last ? (
        <Alert tone={last.ok ? 'success' : 'danger'} className="mb-6" title={last.ok ? `Last sync ${formatDateTime(last.at)}` : `Last sync failed ${formatDateTime(last.at)}`}>
          {last.ok ? `${last.imported} movies now playing · ${last.showsCreated} new showtimes · ${last.unlisted} removed from listings · ${(last.durationMs / 1000).toFixed(1)} s` : last.error}
        </Alert>
      ) : (
        <Alert tone="info" className="mb-6">Connected. The first sync runs when the worker starts — or press “Sync now”.</Alert>
      )}
      {sync.error && <Alert tone="danger" className="mb-6">{errorMessage(sync.error)}</Alert>}

      <Card>
        <Table head={['Movie', 'Source', 'Rating', 'Upcoming shows', 'Listed', 'Synced']}>
          {movies.map((m) => (
            <tr key={m.id} className={m.listed ? '' : 'opacity-50'}>
              <Td>
                <div className="flex items-center gap-3">
                  <Poster title={m.title} hue={200} src={m.posterUrl} size="sm" className="h-14 w-10 shrink-0" />
                  <div>
                    <div className="font-semibold">{m.title}</div>
                    <div className="text-xs text-slate-500">{[m.language, m.certificate].filter(Boolean).join(' · ')}</div>
                  </div>
                </div>
              </Td>
              <Td><Badge tone={m.source === 'TMDB' ? 'info' : 'neutral'}>{m.source === 'TMDB' ? 'TMDB live' : 'Demo'}</Badge></Td>
              <Td><Rating value={m.rating} /></Td>
              <Td className="tabular-nums">{m.upcomingShows}</Td>
              <Td>{m.listed ? <Badge tone="success">Listed</Badge> : <Badge>Hidden</Badge>}</Td>
              <Td className="whitespace-nowrap text-slate-500">{m.syncedAt ? formatDateTime(m.syncedAt) : '—'}</Td>
            </tr>
          ))}
        </Table>
      </Card>
      <p className="mt-4 text-xs text-slate-500">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
    </>
  );
}
