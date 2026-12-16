import { config } from 'dotenv';
import { resolve } from 'node:path';
import { Queue, Worker } from 'bullmq';
import { JOBS } from './jobs';

config({ path: resolve(__dirname, '../../../.env') });

const API_URL = process.env.API_INTERNAL_URL ?? 'http://localhost:4000/v1';
const SECRET = process.env.INTERNAL_JOB_SECRET ?? process.env.QUEUE_TOKEN_SECRET ?? '';
const redisUrl = new URL(process.env.REDIS_URL ?? 'redis://localhost:6380');
const connection = { host: redisUrl.hostname, port: Number(redisUrl.port || 6379), password: redisUrl.password || undefined };

const QUEUE = 'fairseat-scheduled';

async function runJob(name: string) {
  const res = await fetch(`${API_URL}/internal/jobs/${name}`, { method: 'POST', headers: { 'x-internal-secret': SECRET } });
  if (!res.ok) throw new Error(`${name} failed: HTTP ${res.status}`);
  return res.json();
}

async function main() {
  const queue = new Queue(QUEUE, { connection });

  // Register each job as a repeatable (idempotent — re-registering replaces the schedule).
  for (const job of JOBS) {
    await queue.upsertJobScheduler(job.name, { every: job.everySeconds * 1000 }, { name: job.name, opts: { attempts: 3, backoff: { type: 'exponential', delay: 2000 }, removeOnComplete: 100, removeOnFail: 500 } });
    if (job.runOnStart) await queue.add(job.name, {}, { attempts: 3, backoff: { type: 'exponential', delay: 5000 }, removeOnComplete: 100 });
    console.log(`[worker] scheduled ${job.name} every ${job.everySeconds}s (${job.priority})`);
  }

  const worker = new Worker(
    QUEUE,
    async (job) => {
      const result = await runJob(job.name);
      const changed = Object.values(result as Record<string, number>).some((v) => typeof v === 'number' && v > 0);
      if (changed) console.log(`[worker] ${job.name}`, result);
      return result;
    },
    { connection, concurrency: 3 },
  );
  worker.on('failed', (job, err) => console.warn(`[worker] ${job?.name} failed: ${err.message}`));

  const shutdown = async () => {
    await worker.close();
    await queue.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  console.log('[worker] running');
}

void main();
