import { createClient, type Client } from "@libsql/client";

/**
 * Koneksi database (libSQL).
 * - Lokal      : DATABASE_URL=file:local.db
 * - Produksi   : DATABASE_URL=libsql://<db>.turso.io + DATABASE_AUTH_TOKEN
 */

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS events (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    slug        TEXT NOT NULL UNIQUE,
    title       TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status      TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('draft','open','closed')),
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS candidates (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id    INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    number      INTEGER NOT NULL,
    name        TEXT NOT NULL,
    origin      TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    UNIQUE (event_id, number)
  )`,
  // Satu tabel produk untuk semua jenis: ballot murni, tiket, merchandise, dst.
  // ballots_per_unit = jumlah ballot yang di-generate untuk setiap 1 unit pembelian.
  `CREATE TABLE IF NOT EXISTS products (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id         INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    name             TEXT NOT NULL,
    description      TEXT NOT NULL DEFAULT '',
    kind             TEXT NOT NULL DEFAULT 'ballot' CHECK (kind IN ('ballot','product')),
    price            INTEGER NOT NULL CHECK (price >= 0),
    ballots_per_unit INTEGER NOT NULL CHECK (ballots_per_unit >= 1),
    active           INTEGER NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS orders (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    code        TEXT NOT NULL UNIQUE,
    event_id    INTEGER NOT NULL REFERENCES events(id),
    product_id  INTEGER NOT NULL REFERENCES products(id),
    quantity    INTEGER NOT NULL CHECK (quantity >= 1),
    buyer_name  TEXT NOT NULL,
    buyer_email TEXT NOT NULL,
    total       INTEGER NOT NULL,
    status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','cancelled')),
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    paid_at     TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS ballots (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    code         TEXT NOT NULL UNIQUE,
    order_id     INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    event_id     INTEGER NOT NULL REFERENCES events(id),
    candidate_id INTEGER REFERENCES candidates(id),
    used_at      TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_ballots_order ON ballots(order_id)`,
  `CREATE INDEX IF NOT EXISTS idx_ballots_candidate ON ballots(candidate_id)`,
  `CREATE INDEX IF NOT EXISTS idx_candidates_event ON candidates(event_id)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_event ON orders(event_id)`,
];

const globalForDb = globalThis as unknown as {
  __db?: Client;
  __dbReady?: Promise<void>;
};

function createDb(): Client {
  return createClient({
    url: process.env.DATABASE_URL ?? "file:local.db",
    authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
  });
}

/** Mengembalikan client yang skemanya sudah pasti ada (idempotent). */
export async function getDb(): Promise<Client> {
  const db = (globalForDb.__db ??= createDb());
  globalForDb.__dbReady ??= db
    .batch(SCHEMA.map((sql) => ({ sql, args: [] })), "write")
    .then(() => undefined)
    .catch((err) => {
      globalForDb.__dbReady = undefined;
      throw err;
    });
  await globalForDb.__dbReady;
  return db;
}
