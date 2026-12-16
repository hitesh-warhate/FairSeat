import type { z, ZodTypeAny } from 'zod';
import { DomainError } from './errors';

/** Validate a request body against a schema from @fairseat/contracts. */
export function validate<S extends ZodTypeAny>(schema: S, body: unknown): z.output<S> {
  const r = schema.safeParse(body ?? {});
  if (!r.success) {
    const issue = r.error.issues[0];
    throw new DomainError('VALIDATION', issue ? `${issue.path.join('.') || 'body'}: ${issue.message}` : 'Invalid request', 400);
  }
  return r.data;
}
