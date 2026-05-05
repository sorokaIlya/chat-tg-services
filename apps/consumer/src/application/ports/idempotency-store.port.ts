export const IDEMPOTENCY_STORE = Symbol('IDEMPOTENCY_STORE');

/**
 * Tiny port describing the contract a deduplication store must implement.
 * Implementations may use Redis, Postgres unique constraints, etc.
 *
 * `markIfNew` returns true if the key was just stored (i.e. first time we see
 * it), false if it was already present (i.e. duplicate, ignore the message).
 */
export interface IdempotencyStore {
  markIfNew(key: string, ttlMs?: number): Promise<boolean>;
}
