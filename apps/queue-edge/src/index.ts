/**
 * Waiting-room Worker (P0).
 *  - Before on-sale: everyone who arrives gets a deterministic RANDOM position (refreshing buys nothing).
 *  - Polling endpoint returns real position + estimated wait.
 *  - When admitted: returns a signed admission token for the API booking path.
 */
import { admittedCountAt, signAdmissionToken } from './admission';
import { estimateWaitSeconds, preSaleRankScore } from './position';

export interface QueueEnv {
  QUEUE_TOKEN_SECRET?: string;
  QUEUE_ADMIT_PER_SECOND?: string;
  ASSETS?: { fetch: (req: Request) => Promise<Response> };
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

export default {
  async fetch(request: Request, env: QueueEnv = {}): Promise<Response> {
    const url = new URL(request.url);
    const admitPerSecond = Number(env.QUEUE_ADMIT_PER_SECOND || 500);
    const secret = env.QUEUE_TOKEN_SECRET || 'dev-queue-secret';

    if (url.pathname === '/health') {
      return json({ ok: true, service: 'queue-edge', admitPerSecond });
    }

    if (request.method === 'POST' && url.pathname === '/queue/join') {
      const body = (await request.json().catch(() => null)) as {
        showId?: string;
        userId?: string;
        onSaleMs?: number;
        total?: number;
      } | null;
      if (!body?.showId || !body?.userId) return json({ error: 'showId and userId are required' }, 400);
      const total = Math.max(1, Number(body.total ?? 1000));
      const rawScore = await preSaleRankScore(body.userId, body.showId, `${body.showId}:presale`);
      const position = (rawScore % total) + 1;
      return json({ joined: true, showId: body.showId, position }, 201);
    }

    if (url.pathname === '/status' || url.pathname === '/queue/status') {
      const showId = url.searchParams.get('showId');
      const userId = url.searchParams.get('userId');
      const onSaleMs = Number(url.searchParams.get('onSaleMs') ?? Date.now());
      const total = Math.max(1, Number(url.searchParams.get('total') ?? 1000));
      if (!showId || !userId) return json({ error: 'showId and userId are required' }, 400);

      const nowMs = Date.now();
      const rawScore = await preSaleRankScore(userId, showId, `${showId}:presale`);
      const position = (rawScore % total) + 1;
      const admitted = admittedCountAt(onSaleMs, nowMs, admitPerSecond);

      if (nowMs < onSaleMs) {
        return json({
          state: 'WAITING_FOR_START',
          position,
          aheadOfYou: position - 1,
          estimatedWaitSeconds: estimateWaitSeconds(position - 1, admitPerSecond) + Math.ceil((onSaleMs - nowMs) / 1000),
          admissionToken: null,
        });
      }

      if (position <= admitted) {
        const admissionToken = await signAdmissionToken(userId, showId, secret, 15, nowMs);
        return json({
          state: 'ADMITTED',
          position,
          aheadOfYou: 0,
          estimatedWaitSeconds: 0,
          admissionToken,
        });
      }

      const aheadOfYou = position - admitted;
      return json({
        state: 'IN_QUEUE',
        position,
        aheadOfYou,
        estimatedWaitSeconds: estimateWaitSeconds(aheadOfYou, admitPerSecond),
        admissionToken: null,
      });
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return json({ error: 'Not found' }, 404);
  },
};
