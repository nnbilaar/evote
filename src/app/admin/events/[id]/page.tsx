import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Results } from "@/components/Results";
import { requireAdmin } from "@/lib/auth";
import { formatRupiah } from "@/lib/format";
import { getEventById, getProducts, getResults } from "@/lib/queries";
import { addCandidateAction, addProductAction, setEventStatusAction, toggleProductAction } from "../../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Kelola event", robots: { index: false } };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

const NEXT_STATUS = [
  { value: "draft", label: "Draft (disembunyikan)" },
  { value: "open", label: "Dibuka" },
  { value: "closed", label: "Ditutup" },
] as const;

export default async function AdminEventPage({ params, searchParams }: Props) {
  await requireAdmin();
  const id = Number((await params).id);
  const { error } = await searchParams;
  const event = Number.isInteger(id) ? await getEventById(id) : null;
  if (!event) notFound();

  const [results, products] = await Promise.all([getResults(event.id), getProducts(event.id)]);
  const gap = (v: string) => ({ "--gap": v }) as React.CSSProperties;

  return (
    <div className="stack" style={gap("2.5rem")}>
      <header className="stack" style={gap("0.6rem")}>
        <Link href="/admin" className="muted small">← Admin</Link>
        <h1 style={{ fontSize: "2.2rem" }}>{event.title}</h1>
        <p className="muted small">Halaman publik: <Link href={`/events/${event.slug}`}><u>/events/{event.slug}</u></Link></p>
      </header>

      {error && <p className="alert alert-error" role="alert">{error}</p>}

      <form action={setEventStatusAction} className="panel form-grid cols-2" style={{ alignItems: "end" }}>
        <input type="hidden" name="eventId" value={event.id} />
        <div className="field">
          <label htmlFor="status">Status event</label>
          <select id="status" name="status" defaultValue={event.status}>
            {NEXT_STATUS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
        <div><button className="btn" type="submit">Simpan status</button></div>
      </form>

      <section className="stack" style={gap("1rem")}>
        <h2>Kandidat dan suara</h2>
        {results.length > 0 ? <div className="panel"><Results results={results} /></div> : <p className="muted">Belum ada kandidat.</p>}
        <form action={addCandidateAction} className="panel form-grid">
          <input type="hidden" name="eventId" value={event.id} />
          <h3>Tambah kandidat</h3>
          <div className="form-grid cols-2">
            <div className="field"><label htmlFor="c-name">Nama</label><input id="c-name" name="name" type="text" required maxLength={80} /></div>
            <div className="field"><label htmlFor="c-origin">Asal</label><input id="c-origin" name="origin" type="text" maxLength={80} /></div>
          </div>
          <div className="field"><label htmlFor="c-desc">Keterangan</label><input id="c-desc" name="description" type="text" maxLength={300} /></div>
          <div><button className="btn btn-brand" type="submit">Tambah kandidat</button></div>
        </form>
      </section>

      <section className="stack" style={gap("1rem")}>
        <h2>Produk</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Nama</th><th>Jenis</th><th className="right">Harga</th><th className="right">Ballot / unit</th><th>Status</th><th /></tr></thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{p.kind === "ballot" ? "Ballot" : "Produk"}</td>
                  <td className="right num">{formatRupiah(p.price)}</td>
                  <td className="right num">{p.ballots_per_unit}</td>
                  <td><span className={`badge ${p.active ? "badge-paid" : "badge-closed"}`}>{p.active ? "dijual" : "nonaktif"}</span></td>
                  <td className="right">
                    <form action={toggleProductAction} className="inline-form">
                      <input type="hidden" name="productId" value={p.id} />
                      <input type="hidden" name="eventId" value={event.id} />
                      <button className="btn btn-ghost btn-small" type="submit">{p.active ? "Nonaktifkan" : "Aktifkan"}</button>
                    </form>
                  </td>
                </tr>
              ))}
              {products.length === 0 && <tr><td colSpan={6} className="muted">Belum ada produk.</td></tr>}
            </tbody>
          </table>
        </div>
        <form action={addProductAction} className="panel form-grid">
          <input type="hidden" name="eventId" value={event.id} />
          <h3>Tambah produk</h3>
          <div className="form-grid cols-2">
            <div className="field"><label htmlFor="p-name">Nama</label><input id="p-name" name="name" type="text" required maxLength={80} /></div>
            <div className="field">
              <label htmlFor="p-kind">Jenis</label>
              <select id="p-kind" name="kind" defaultValue="ballot">
                <option value="ballot">Ballot (paket suara)</option>
                <option value="product">Produk lain (paket data, voucher, merchandise)</option>
              </select>
            </div>
            <div className="field"><label htmlFor="p-price">Harga (Rp)</label><input id="p-price" name="price" type="number" min={0} step={500} required /></div>
            <div className="field">
              <label htmlFor="p-ballots">Ballot per unit</label>
              <input id="p-ballots" name="ballotsPerUnit" type="number" min={1} max={200} defaultValue={1} required />
              <span className="hint">Jumlah ballot yang terbit untuk setiap 1 unit yang dibeli.</span>
            </div>
          </div>
          <div className="field"><label htmlFor="p-desc">Deskripsi</label><input id="p-desc" name="description" type="text" maxLength={300} /></div>
          <div><button className="btn btn-brand" type="submit">Tambah produk</button></div>
        </form>
      </section>
    </div>
  );
}
