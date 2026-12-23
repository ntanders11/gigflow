import { describe, it, expect, vi } from "vitest";
import { sendMessage } from "@/lib/messages/send";
import type { ConversationRow } from "@/lib/messages/access";

vi.mock("@/lib/messages/notify", () => ({ notifyNewMessage: vi.fn() }));

type Row = Record<string, unknown>;

// A tiny in-memory stand-in for the database calls sendMessage makes.
function fakeDb(options: { failInsert?: boolean } = {}) {
  const tables: Record<string, Row[]> = {
    conversations: [{ id: "c1", intro_sent_at: null }],
    messages: [],
  };
  const db = {
    tables,
    failInsert: !!options.failInsert,
    from(table: string) {
      const filters: ((r: Row) => boolean)[] = [];
      let change: Row | null = null;
      let added: Row | null = null;
      const run = () => {
        if (added) {
          if (db.failInsert) return { data: null, error: { message: "boom" } };
          const row = { id: `m${tables[table].length + 1}`, read_at: null, ...added };
          tables[table].push(row);
          return { data: row, error: null };
        }
        const rows = tables[table].filter((r) => filters.every((f) => f(r)));
        if (change) rows.forEach((r) => Object.assign(r, change));
        return { data: rows, count: rows.length, error: null };
      };
      const query = {
        select: () => query,
        single: () => query,
        insert: (row: Row) => { added = row; return query; },
        update: (values: Row) => { change = values; return query; },
        eq: (k: string, v: unknown) => { filters.push((r) => r[k] === v); return query; },
        neq: (k: string, v: unknown) => { filters.push((r) => r[k] !== v); return query; },
        is: (k: string, v: unknown) => { filters.push((r) => (r[k] ?? null) === v); return query; },
        then: (resolve: (value: unknown) => unknown) => Promise.resolve().then(run).then(resolve),
      };
      return query;
    },
  };
  return db;
}

const conversation = { id: "c1", blocked_by: null } as ConversationRow;
const artist = { role: "artist" as const, userId: "a1" };
const venue = { role: "venue" as const, userId: "v1", venueProfileId: "vp1" };

function send(db: ReturnType<typeof fakeDb>, participant: typeof artist | typeof venue, body: string) {
  return sendMessage(db as never, { conversation, participant, body });
}

describe("artist introductions", () => {
  it("saves only one introduction when two are sent at once", async () => {
    const db = fakeDb();
    const results = await Promise.all([send(db, artist, "Hi"), send(db, artist, "Hi again")]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(db.tables.messages).toHaveLength(1);
  });
  it("does not use up the introduction on a blank message", async () => {
    const db = fakeDb();
    expect((await send(db, artist, "   ")).ok).toBe(false);
    expect((await send(db, artist, "Hi")).ok).toBe(true);
  });
  it("gives the introduction back if saving it fails", async () => {
    const db = fakeDb({ failInsert: true });
    expect((await send(db, artist, "Hi")).ok).toBe(false);
    db.failInsert = false;
    expect((await send(db, artist, "Hi")).ok).toBe(true);
  });
  it("opens both directions once the venue replies", async () => {
    const db = fakeDb();
    await send(db, artist, "Hi");
    expect((await send(db, artist, "Still there?")).ok).toBe(false);
    expect((await send(db, venue, "Yes")).ok).toBe(true);
    expect((await send(db, artist, "Great")).ok).toBe(true);
    expect((await send(db, artist, "And another")).ok).toBe(true);
  });
});
