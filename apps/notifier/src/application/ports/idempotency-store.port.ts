export const IDEMPOTENCY_STORE = Symbol('IDEMPOTENCY_STORE');

export interface IdempotencyStore {
  markIfNew(key: string, ttlMs?: number): Promise<boolean>;
}
