import { InMemoryIdempotencyStore } from './in-memory-idempotency-store';

describe('InMemoryIdempotencyStore', () => {
  it('returns true the first time and false on duplicates', async () => {
    const store = new InMemoryIdempotencyStore();
    expect(await store.markIfNew('e-1')).toBe(true);
    expect(await store.markIfNew('e-1')).toBe(false);
    expect(await store.markIfNew('e-2')).toBe(true);
  });

  it('expires entries after the TTL', async () => {
    const store = new InMemoryIdempotencyStore();
    expect(await store.markIfNew('e-1', 1)).toBe(true);
    await new Promise((r) => setTimeout(r, 5));
    expect(await store.markIfNew('e-1', 1)).toBe(true);
  });
});
