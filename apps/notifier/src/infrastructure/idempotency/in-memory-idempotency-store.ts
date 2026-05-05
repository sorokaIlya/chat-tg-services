import { Injectable } from '@nestjs/common';
import { IdempotencyStore } from '../../application/ports/idempotency-store.port';

const DEFAULT_TTL_MS = 60 * 60 * 1000;

@Injectable()
export class InMemoryIdempotencyStore implements IdempotencyStore {
  private readonly seen = new Map<string, number>();

  async markIfNew(key: string, ttlMs: number = DEFAULT_TTL_MS): Promise<boolean> {
    this.evictExpired();
    if (this.seen.has(key)) return false;
    this.seen.set(key, Date.now() + ttlMs);
    return true;
  }

  private evictExpired(): void {
    const now = Date.now();
    for (const [key, exp] of this.seen) {
      if (exp < now) this.seen.delete(key);
    }
  }
}
