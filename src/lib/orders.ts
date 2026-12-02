import { getDb } from "./db";
import { generateBallotCode, generateOrderCode } from "./codes";
import { getEventById, getProduct, queryOne } from "./queries";
import type { Order } from "./types";

export const MAX_BALLOTS_PER_ORDER = 200;

export class DomainError extends Error {}

export interface CreateOrderInput {
  productId: number;
  quantity: number;
  buyerName: string;
  buyerEmail: string;
}

/** Membuat pesanan berstatus `pending`. Ballot BELUM dibuat sampai pesanan dibayar. */
export async function createOrder(input: CreateOrderInput): Promise<Order> {
  const product = await getProduct(input.productId);
  if (!product || !product.active) throw new DomainError("Produk tidak tersedia.");

  const event = await getEventById(product.event_id);
  if (!event || event.status !== "open") {
    throw new DomainError("Voting untuk event ini sedang tidak dibuka.");
  }

  if (product.ballots_per_unit * input.quantity > MAX_BALLOTS_PER_ORDER) {
    throw new DomainError(
      `Maksimal ${MAX_BALLOTS_PER_ORDER} ballot per pesanan. Kurangi jumlah pembelian.`,
    );
  }

  const db = await getDb();
  const total = product.price * input.quantity;

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateOrderCode();
    try {
      await db.execute({
        sql: `INSERT INTO orders (code, event_id, product_id, quantity, buyer_name, buyer_email, total)
              VALUES (?, ?, ?, ?, ?, ?, ?)`,
        args: [code, event.id, product.id, input.quantity, input.buyerName, input.buyerEmail, total],
      });
      const order = await queryOne<Order>({ sql: "SELECT * FROM orders WHERE code = ?", args: [code] });
      if (order) return order;
    } catch (err) {
      if (!isUniqueViolation(err)) throw err;
    }
  }
  throw new Error("Gagal membuat kode pesanan. Coba lagi.");
}

/**
 * Menandai pesanan lunas dan meng-generate ballot dalam SATU transaksi.
 * Aman dipanggil berulang (mis. webhook payment gateway yang dikirim 2x):
 * hanya pesanan `pending` yang diproses.
 *
 * @returns jumlah ballot yang dibuat (0 bila pesanan sudah lunas sebelumnya)
 */
export async function markOrderPaid(orderCode: string): Promise<number> {
  const db = await getDb();

  for (let attempt = 0; attempt < 3; attempt++) {
    const tx = await db.transaction("write");
    try {
      const found = await tx.execute({
        sql: `SELECT o.id, o.event_id, o.quantity, p.ballots_per_unit
              FROM orders o JOIN products p ON p.id = o.product_id
              WHERE o.code = ?`,
        args: [orderCode],
      });
      const row = found.rows[0];
      if (!row) throw new DomainError("Pesanan tidak ditemukan.");

      const orderId = Number(row.id);
      const eventId = Number(row.event_id);
      const count = Number(row.quantity) * Number(row.ballots_per_unit);

      const updated = await tx.execute({
        sql: `UPDATE orders SET status = 'paid', paid_at = datetime('now')
              WHERE id = ? AND status = 'pending'`,
        args: [orderId],
      });
      if (updated.rowsAffected === 0) {
        await tx.rollback();
        return 0;
      }

      const codes = new Set<string>();
      while (codes.size < count) codes.add(generateBallotCode());
      await tx.batch(
        [...codes].map((code) => ({
          sql: "INSERT INTO ballots (code, order_id, event_id) VALUES (?, ?, ?)",
          args: [code, orderId, eventId],
        })),
      );

      await tx.commit();
      return count;
    } catch (err) {
      await tx.rollback().catch(() => undefined);
      // Bentrok kode ballot (sangat jarang): ulangi dengan kode baru.
      if (isUniqueViolation(err) && attempt < 2) continue;
      throw err;
    } finally {
      tx.close();
    }
  }
  throw new Error("Gagal membuat ballot. Coba lagi.");
}

function isUniqueViolation(err: unknown): boolean {
  return err instanceof Error && /UNIQUE constraint failed/i.test(err.message);
}
