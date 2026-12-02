import { getDb } from "./db";
import { DomainError } from "./orders";

export interface VoteReceipt {
  candidateName: string;
  eventTitle: string;
  eventSlug: string;
}

/**
 * Menggunakan satu ballot untuk memilih satu kandidat.
 * Pengecekan + penandaan dilakukan dalam satu transaksi, dan UPDATE
 * bersyarat (`used_at IS NULL`) menjamin satu kode tidak bisa dipakai dua kali,
 * sekalipun dua permintaan datang bersamaan.
 */
export async function castVote(ballotCode: string, candidateId: number): Promise<VoteReceipt> {
  const db = await getDb();
  const tx = await db.transaction("write");

  try {
    const found = await tx.execute({
      sql: `SELECT b.id, b.event_id, b.used_at, e.status, e.title, e.slug
            FROM ballots b JOIN events e ON e.id = b.event_id
            WHERE b.code = ?`,
      args: [ballotCode],
    });
    const ballot = found.rows[0];
    if (!ballot) throw new DomainError("Kode ballot tidak ditemukan. Periksa kembali penulisannya.");
    if (ballot.used_at) throw new DomainError("Kode ballot ini sudah dipakai untuk memilih.");
    if (ballot.status !== "open") throw new DomainError("Voting untuk event ini sudah ditutup.");

    const cand = await tx.execute({
      sql: "SELECT name FROM candidates WHERE id = ? AND event_id = ?",
      args: [candidateId, Number(ballot.event_id)],
    });
    const candidate = cand.rows[0];
    if (!candidate) throw new DomainError("Kandidat tidak valid untuk event ini.");

    const marked = await tx.execute({
      sql: `UPDATE ballots SET candidate_id = ?, used_at = datetime('now')
            WHERE id = ? AND used_at IS NULL`,
      args: [candidateId, Number(ballot.id)],
    });
    if (marked.rowsAffected === 0) {
      throw new DomainError("Kode ballot ini sudah dipakai untuk memilih.");
    }

    await tx.commit();
    return {
      candidateName: String(candidate.name),
      eventTitle: String(ballot.title),
      eventSlug: String(ballot.slug),
    };
  } catch (err) {
    await tx.rollback().catch(() => undefined);
    throw err;
  } finally {
    tx.close();
  }
}
