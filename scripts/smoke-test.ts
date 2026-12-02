/**
 * Uji alur inti tanpa UI (memakai database dari DATABASE_URL).
 *   DATABASE_URL=file:test.db npm run seed && DATABASE_URL=file:test.db npm run test:flow
 */
import assert from "node:assert/strict";
import { createOrder, markOrderPaid } from "../src/lib/orders";
import { castVote } from "../src/lib/voting";
import {
  getBallotsByOrder,
  getCandidates,
  getEventBySlug,
  getProducts,
  getResults,
} from "../src/lib/queries";

async function rejects(fn: () => Promise<unknown>, pattern: RegExp, label: string) {
  try {
    await fn();
  } catch (err) {
    assert.match((err as Error).message, pattern, label);
    console.log(`  ok  ${label}`);
    return;
  }
  assert.fail(`${label}: seharusnya ditolak`);
}

async function main() {
  const event = (await getEventBySlug("kampus-favorit-2026"))!;
  assert.ok(event, "event seed ada");
  const products = await getProducts(event.id, { activeOnly: true });
  const candidates = await getCandidates(event.id);
  const before = await getResults(event.id);

  const pack5 = products.find((p) => p.name === "Paket 5 Ballot")!;
  const paketData = products.find((p) => p.name === "Paket Data 15GB")!;

  console.log("Pembelian ballot");
  const order1 = await createOrder({ productId: pack5.id, quantity: 2, buyerName: "Budi", buyerEmail: "budi@example.com" });
  assert.equal(order1.status, "pending");
  assert.equal(order1.total, 40000);
  assert.equal((await getBallotsByOrder(order1.id)).length, 0);
  console.log("  ok  ballot belum ada sebelum dibayar");

  assert.equal(await markOrderPaid(order1.code), 10);
  assert.equal((await getBallotsByOrder(order1.id)).length, 10);
  console.log("  ok  2 x Paket 5 Ballot = 10 ballot");

  assert.equal(await markOrderPaid(order1.code), 0);
  assert.equal((await getBallotsByOrder(order1.id)).length, 10);
  console.log("  ok  bayar dua kali tidak menggandakan ballot");

  console.log("Pembelian produk (paket data)");
  const order2 = await createOrder({ productId: paketData.id, quantity: 2, buyerName: "Sari", buyerEmail: "sari@example.com" });
  assert.equal(await markOrderPaid(order2.code), 6);
  console.log("  ok  2 paket data x 3 ballot gratis = 6 ballot");

  console.log("Voting");
  const [b1] = await getBallotsByOrder(order1.id);
  const receipt = await castVote(b1.code, candidates[0].id);
  assert.equal(receipt.candidateName, candidates[0].name);
  console.log("  ok  vote berhasil");

  await rejects(() => castVote(b1.code, candidates[1].id), /sudah dipakai/, "kode yang sama ditolak");
  await rejects(() => castVote("AAAA-BBBB-CCCC", candidates[0].id), /tidak ditemukan/, "kode palsu ditolak");

  const [b2] = (await getBallotsByOrder(order1.id)).slice(1);
  await rejects(() => castVote(b2.code, 999999), /tidak valid/, "kandidat tidak valid ditolak");

  const racers = await Promise.allSettled([
    castVote(b2.code, candidates[2].id),
    castVote(b2.code, candidates[3].id),
    castVote(b2.code, candidates[1].id),
  ]);
  assert.equal(racers.filter((r) => r.status === "fulfilled").length, 1);
  console.log("  ok  3 vote bersamaan dengan 1 kode: hanya 1 yang masuk");

  const after = await getResults(event.id);
  const total = (rs: typeof after) => rs.reduce((s, r) => s + r.votes, 0);
  assert.equal(total(after) - total(before), 2);
  console.log("  ok  total suara bertambah tepat 2");

  console.log("\nSemua pengujian lulus.");
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err);
    process.exit(1);
  },
);
