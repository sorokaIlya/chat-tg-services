import { Injectable } from '@nestjs/common';
import { IdempotencyStore } from '../../application/ports/idempotency-store.port';

const DEFAULT_TTL_MS = 60 * 60 * 1000; // 1h

/**
 * Trivial in-memory dedup. Fine for a demo / single-replica setup.
 * Swap for Redis (`SET key value NX EX 3600`) or a Postgres unique constraint
 * the moment you horizontally scale the consumer.
 */
@Injectable()
export class InMemoryIdempotencyStore implements IdempotencyStore {
  private readonly seen = new Map<string, number>();

  async markIfNew(key: string, ttlMs: number = DEFAULT_TTL_MS): Promise<boolean> {
    this.evictExpired();
    if (this.seen.has(key)) {
      return false;
    }
    this.seen.set(key, Date.now() + ttlMs);
    return true;
  }

  private evictExpired(): void {
    const now = Date.now();
    for (const [key, expiresAt] of this.seen) {
      if (expiresAt < now) this.seen.delete(key);
    }
  }
}
