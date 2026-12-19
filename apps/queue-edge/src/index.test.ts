import { describe, expect, it } from 'vitest';
import worker from './index';

describe('queue-edge worker', () => {
  it('returns health status with configured admission rate', async () => {
    const res = await worker.fetch(new Request('https://queue.fairseat.test/health'), {
      QUEUE_ADMIT_PER_SECOND: '750',
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, service: 'queue-edge', admitPerSecond: 750 });
  });

  it('validates inputs and supports joining and polling the queue through admission', async () => {
    const bad = await worker.fetch(new Request('https://queue.fairseat.test/status'));
    expect(bad.status).toBe(400);

    const joinRes = await worker.fetch(
      new Request('https://queue.fairseat.test/queue/join', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ showId: 's1', userId: 'u1', total: 500 }),
      }),
    );
    expect(joinRes.status).toBe(201);
    const joined = (await joinRes.json()) as { joined: boolean; position: number };
    expect(joined.joined).toBe(true);
    expect(joined.position).toBeGreaterThanOrEqual(1);

    const futureSale = Date.now() + 60_000;
    const waitRes = await worker.fetch(
      new Request(`https://queue.fairseat.test/status?showId=s1&userId=u1&onSaleMs=${futureSale}&total=500`),
    );
    const waiting = (await waitRes.json()) as { state: string; admissionToken: string | null };
    expect(waiting.state).toBe('WAITING_FOR_START');
    expect(waiting.admissionToken).toBeNull();

    const pastSale = Date.now() - 60_000;
    const admitRes = await worker.fetch(
      new Request(`https://queue.fairseat.test/status?showId=s1&userId=u1&onSaleMs=${pastSale}&total=500`),
      { QUEUE_TOKEN_SECRET: 'edge-secret', QUEUE_ADMIT_PER_SECOND: '500' },
    );
    const admitted = (await admitRes.json()) as { state: string; admissionToken: string | null };
    expect(admitted.state).toBe('ADMITTED');
    expect(admitted.admissionToken).toContain('.');
  });
});
