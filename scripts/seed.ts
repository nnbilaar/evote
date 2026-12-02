/**
 * Data contoh supaya aplikasi langsung bisa dicoba.
 * Aman dijalankan berulang: event yang slug-nya sudah ada dilewati.
 *
 *   npm run seed
 */
import { getDb } from "../src/lib/db";

interface SeedEvent {
  slug: string;
  title: string;
  description: string;
  status: "open" | "closed";
  candidates: { name: string; origin: string; description: string }[];
  products: {
    name: string;
    description: string;
    kind: "ballot" | "product";
    price: number;
    ballots: number;
  }[];
}

const EVENTS: SeedEvent[] = [
  {
    slug: "kampus-favorit-2026",
    title: "Duta Kampus Favorit 2026",
    description:
      "Dukung kandidat favoritmu di Duta Kampus Favorit 2026. Satu ballot berlaku untuk satu suara. Beli ballot langsung, atau dapatkan ballot gratis dari pembelian paket data dan produk di AJAK MAIN.",
    status: "open",
    candidates: [
      { name: "Aulia Rahma", origin: "Universitas Airlangga", description: "Mengusung kampus inklusif dan kolaboratif." },
      { name: "Bima Pratama", origin: "ITS Surabaya", description: "Fokus pada digitalisasi layanan mahasiswa." },
      { name: "Citra Dewi", origin: "Universitas Negeri Surabaya", description: "Membangun ekosistem wirausaha kampus." },
      { name: "Dimas Saputra", origin: "UPN Veteran Jawa Timur", description: "Menghidupkan komunitas kreatif dan seni." },
    ],
    products: [
      { name: "1 Ballot", description: "Satu suara untuk kandidat pilihanmu.", kind: "ballot", price: 5000, ballots: 1 },
      { name: "Paket 5 Ballot", description: "Lima suara, hemat 20%.", kind: "ballot", price: 20000, ballots: 5 },
      { name: "Paket 20 Ballot", description: "Dua puluh suara untuk dukung habis-habisan.", kind: "ballot", price: 70000, ballots: 20 },
      { name: "Paket Data 5GB", description: "Masa aktif 30 hari, termasuk 1 ballot gratis.", kind: "product", price: 25000, ballots: 1 },
      { name: "Paket Data 15GB", description: "Masa aktif 30 hari, termasuk 3 ballot gratis.", kind: "product", price: 60000, ballots: 3 },
    ],
  },
  {
    slug: "duta-wisata-2025",
    title: "Duta Wisata Pelajar 2025",
    description: "Voting untuk event ini sudah ditutup. Berikut hasil akhirnya.",
    status: "closed",
    candidates: [
      { name: "Alya Rahma", origin: "Jawa Barat", description: "Duta budaya dan literasi." },
      { name: "Bagas Pratama", origin: "Jawa Tengah", description: "Duta wisata alam dan lingkungan." },
      { name: "Citra Lestari", origin: "Bali", description: "Duta seni pertunjukan." },
    ],
    products: [
      { name: "1 Ballot", description: "Satu suara.", kind: "ballot", price: 3000, ballots: 1 },
    ],
  },
];

async function main() {
  const db = await getDb();

  for (const ev of EVENTS) {
    const exists = await db.execute({ sql: "SELECT id FROM events WHERE slug = ?", args: [ev.slug] });
    if (exists.rows.length > 0) {
      console.log(`- lewati "${ev.slug}" (sudah ada)`);
      continue;
    }

    const inserted = await db.execute({
      sql: "INSERT INTO events (slug, title, description, status) VALUES (?, ?, ?, ?)",
      args: [ev.slug, ev.title, ev.description, ev.status],
    });
    const eventId = Number(inserted.lastInsertRowid);

    await db.batch([
      ...ev.candidates.map((c, i) => ({
        sql: "INSERT INTO candidates (event_id, number, name, origin, description) VALUES (?, ?, ?, ?, ?)",
        args: [eventId, i + 1, c.name, c.origin, c.description],
      })),
      ...ev.products.map((p) => ({
        sql: `INSERT INTO products (event_id, name, description, kind, price, ballots_per_unit)
              VALUES (?, ?, ?, ?, ?, ?)`,
        args: [eventId, p.name, p.description, p.kind, p.price, p.ballots],
      })),
    ]);
    console.log(`+ "${ev.slug}": ${ev.candidates.length} kandidat, ${ev.products.length} produk`);
  }
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err);
    process.exit(1);
  },
);
