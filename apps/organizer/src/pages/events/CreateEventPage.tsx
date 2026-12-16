/**
 * Create event
 * Self-serve event builder — no sales call needed.
 */
import type { CreateEvent } from '@fairseat/contracts';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Button, Card, errorMessage, Field, Input, PageHeader, Select, Textarea, useAuth } from '@fairseat/ui';
import { api } from '../../lib/api';

export function CreateEventPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState<CreateEvent>({ organizerId: user?.organizers[0]?.id ?? '', title: '', category: 'CONCERT', description: '', language: '', durationMin: 120 });
  const set = <K extends keyof CreateEvent>(k: K, v: CreateEvent[K]) => setF({ ...f, [k]: v });
  const m = useMutation({
    mutationFn: () => api.post<{ id: string }>('/organizer/events', { ...f, language: f.language || undefined }),
    onSuccess: (r) => navigate(`/events/${r.id}/shows/new`),
  });

  return (
    <>
      <PageHeader title="Create an event" subtitle="Step 1 of 2. Describe the event; next you’ll add shows, seat maps and price tiers." />
      <Card className="max-w-2xl space-y-5 p-6">
        <Field label="Organizer" htmlFor="org">
          <Select id="org" value={f.organizerId} onChange={(e) => set('organizerId', e.target.value)}>
            {user?.organizers.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </Select>
        </Field>
        <Field label="Event title" htmlFor="title"><Input id="title" value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Monsoon Jazz Nights" /></Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Category" htmlFor="cat">
            <Select id="cat" value={f.category} onChange={(e) => set('category', e.target.value as CreateEvent['category'])}>
              {['CONCERT', 'COMEDY', 'THEATRE', 'SPORTS', 'MOVIE', 'WORKSHOP', 'OTHER'].map((c) => <option key={c} value={c}>{c[0] + c.slice(1).toLowerCase()}</option>)}
            </Select>
          </Field>
          <Field label="Language" htmlFor="lang"><Input id="lang" value={f.language ?? ''} onChange={(e) => set('language', e.target.value)} placeholder="Hindi" /></Field>
          <Field label="Duration (min)" htmlFor="dur"><Input id="dur" type="number" min={10} value={f.durationMin ?? ''} onChange={(e) => set('durationMin', Number(e.target.value) || undefined)} /></Field>
        </div>
        <Field label="Description" htmlFor="desc" hint="What fans should know. Shown on the event page."><Textarea id="desc" rows={4} className="font-sans" value={f.description} onChange={(e) => set('description', e.target.value)} /></Field>
        {m.error && <Alert tone="danger">{errorMessage(m.error)}</Alert>}
        <div className="flex justify-end">
          <Button size="lg" loading={m.isPending} disabled={f.title.length < 3 || f.description.length < 10} onClick={() => m.mutate()}>Continue to shows →</Button>
        </div>
      </Card>
    </>
  );
}
