import type { InStatement, ResultSet } from "@libsql/client";
import { getDb } from "./db";
import type {
  Ballot,
  Candidate,
  CandidateResult,
  EventRow,
  Order,
  Product,
} from "./types";

/** Ubah ResultSet libSQL menjadi array objek biasa. */
export function toRows<T>(rs: ResultSet): T[] {
  return rs.rows.map((row) => {
    const obj: Record<string, unknown> = {};
    rs.columns.forEach((col, i) => {
      obj[col] = row[i];
    });
    return obj as T;
  });
}

export async function query<T>(stmt: InStatement): Promise<T[]> {
  const db = await getDb();
  return toRows<T>(await db.execute(stmt));
}

export async function queryOne<T>(stmt: InStatement): Promise<T | null> {
  return (await query<T>(stmt))[0] ?? null;
}

/* ---------- Event ---------- */

export interface EventSummary extends EventRow {
  candidate_count: number;
  ballots_sold: number;
  votes_cast: number;
}

export function listEvents(opts: { publicOnly?: boolean } = {}) {
  return query<EventSummary>(`
    SELECT e.*,
      (SELECT COUNT(*) FROM candidates c WHERE c.event_id = e.id) AS candidate_count,
      (SELECT COUNT(*) FROM ballots b WHERE b.event_id = e.id) AS ballots_sold,
      (SELECT COUNT(*) FROM ballots b WHERE b.event_id = e.id AND b.used_at IS NOT NULL) AS votes_cast
    FROM events e
    ${opts.publicOnly ? "WHERE e.status <> 'draft'" : ""}
    ORDER BY CASE e.status WHEN 'open' THEN 0 WHEN 'draft' THEN 1 ELSE 2 END, e.id DESC`);
}

export const getEventBySlug = (slug: string) =>
  queryOne<EventRow>({ sql: "SELECT * FROM events WHERE slug = ?", args: [slug] });

export const getEventById = (id: number) =>
  queryOne<EventRow>({ sql: "SELECT * FROM events WHERE id = ?", args: [id] });

/* ---------- Kandidat & hasil ---------- */

export const getCandidates = (eventId: number) =>
  query<Candidate>({
    sql: "SELECT * FROM candidates WHERE event_id = ? ORDER BY number",
    args: [eventId],
  });

export const getResults = (eventId: number) =>
  query<CandidateResult>({
    sql: `SELECT c.*, COUNT(b.id) AS votes
          FROM candidates c
          LEFT JOIN ballots b ON b.candidate_id = c.id AND b.used_at IS NOT NULL
          WHERE c.event_id = ?
          GROUP BY c.id
          ORDER BY c.number`,
    args: [eventId],
  });

/* ---------- Produk ---------- */

export const getProducts = (eventId: number, opts: { activeOnly?: boolean } = {}) =>
  query<Product>({
    sql: `SELECT * FROM products WHERE event_id = ? ${opts.activeOnly ? "AND active = 1" : ""}
          ORDER BY kind, price`,
    args: [eventId],
  });

export const getProduct = (id: number) =>
  queryOne<Product>({ sql: "SELECT * FROM products WHERE id = ?", args: [id] });

/* ---------- Pesanan & ballot ---------- */

export interface OrderDetail extends Order {
  product_name: string;
  ballots_per_unit: number;
  event_slug: string;
  event_title: string;
}

export const getOrderByCode = (code: string) =>
  queryOne<OrderDetail>({
    sql: `SELECT o.*, p.name AS product_name, p.ballots_per_unit,
                 e.slug AS event_slug, e.title AS event_title
          FROM orders o
          JOIN products p ON p.id = o.product_id
          JOIN events e ON e.id = o.event_id
          WHERE o.code = ?`,
    args: [code],
  });

export const getBallotsByOrder = (orderId: number) =>
  query<Ballot>({
    sql: "SELECT * FROM ballots WHERE order_id = ? ORDER BY id",
    args: [orderId],
  });

export interface BallotLookup extends Ballot {
  event_slug: string;
  event_title: string;
  event_status: EventRow["status"];
}

export const getBallotByCode = (code: string) =>
  queryOne<BallotLookup>({
    sql: `SELECT b.*, e.slug AS event_slug, e.title AS event_title, e.status AS event_status
          FROM ballots b JOIN events e ON e.id = b.event_id
          WHERE b.code = ?`,
    args: [code],
  });

/* ---------- Admin ---------- */

export interface AdminOrder extends Order {
  product_name: string;
  event_title: string;
}

export const listOrders = (limit = 100) =>
  query<AdminOrder>({
    sql: `SELECT o.*, p.name AS product_name, e.title AS event_title
          FROM orders o
          JOIN products p ON p.id = o.product_id
          JOIN events e ON e.id = o.event_id
          ORDER BY o.id DESC LIMIT ?`,
    args: [limit],
  });

export async function getTotals() {
  const row = await queryOne<{
    revenue: number;
    paid_orders: number;
    ballots: number;
    votes: number;
  }>(`SELECT
        COALESCE((SELECT SUM(total) FROM orders WHERE status = 'paid'), 0) AS revenue,
        (SELECT COUNT(*) FROM orders WHERE status = 'paid') AS paid_orders,
        (SELECT COUNT(*) FROM ballots) AS ballots,
        (SELECT COUNT(*) FROM ballots WHERE used_at IS NOT NULL) AS votes`);
  return row ?? { revenue: 0, paid_orders: 0, ballots: 0, votes: 0 };
}
