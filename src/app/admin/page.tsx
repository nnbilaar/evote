import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime, formatNumber, formatRupiah } from "@/lib/format";
import { getTotals, listEvents, listOrders } from "@/lib/queries";
import { createEventAction, logoutAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin", robots: { index: false } };

type Props = { searchParams: Promise<{ error?: string }> };

export default async function AdminPage({ searchParams }: Props) {
  await requireAdmin();
  const { error } = await searchParams;
  const [totals, events, orders] = await Promise.all([getTotals(), listEvents(), listOrders(30)]);

  return (
    <div className="stack" style={{ "--gap": "2.5rem" } as React.CSSProperties}>
      <div className="section-head" style={{ marginBottom: 0 }}>
        <h1 style={{ fontSize: "2.2rem" }}>Admin</h1>
        <form action={logoutAction}>
          <button className="btn btn-ghost btn-small" type="submit">
            Keluar
          </button>
        </form>
      </div>

      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}

      <div className="stats">
        <div className="stat"><span className="muted small">Pendapatan</span><b className="num">{formatRupiah(totals.revenue)}</b></div>
        <div className="stat"><span className="muted small">Pesanan lunas</span><b className="num">{formatNumber(totals.paid_orders)}</b></div>
        <div className="stat"><span className="muted small">Ballot terbit</span><b className="num">{formatNumber(totals.ballots)}</b></div>
        <div className="stat"><span className="muted small">Suara masuk</span><b className="num">{formatNumber(totals.votes)}</b></div>
      </div>

      <section className="stack" style={{ "--gap": "1rem" } as React.CSSProperties}>
        <h2>Event</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Event</th><th>Status</th><th className="right">Kandidat</th><th className="right">Ballot</th><th className="right">Suara</th><th /></tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id}>
                  <td>{e.title}</td>
                  <td><span className={`badge badge-${e.status}`}>{e.status}</span></td>
                  <td className="right num">{e.candidate_count}</td>
                  <td className="right num">{formatNumber(e.ballots_sold)}</td>
                  <td className="right num">{formatNumber(e.votes_cast)}</td>
                  <td className="right"><Link className="btn btn-ghost btn-small" href={`/admin/events/${e.id}`}>Kelola</Link></td>
                </tr>
              ))}
              {events.length === 0 && <tr><td colSpan={6} className="muted">Belum ada event. Buat yang pertama di bawah.</td></tr>}
            </tbody>
          </table>
        </div>

        <form action={createEventAction} className="panel form-grid">
          <h3>Buat event baru</h3>
          <div className="field">
            <label htmlFor="title">Judul</label>
            <input id="title" name="title" type="text" required minLength={3} maxLength={120} />
          </div>
          <div className="field">
            <label htmlFor="description">Deskripsi</label>
            <textarea id="description" name="description" maxLength={1000} />
          </div>
          <div><button className="btn btn-brand" type="submit">Buat event</button> <span className="muted small">Event baru berstatus draft sampai kamu membukanya.</span></div>
        </form>
      </section>

      <section className="stack" style={{ "--gap": "1rem" } as React.CSSProperties}>
        <h2>Pesanan terbaru</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Kode</th><th>Pembeli</th><th>Produk</th><th className="right">Total</th><th>Status</th><th>Waktu</th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td><Link href={`/orders/${o.code}`}><u>{o.code}</u></Link></td>
                  <td>{o.buyer_name}</td>
                  <td>{o.quantity} × {o.product_name}</td>
                  <td className="right num">{formatRupiah(o.total)}</td>
                  <td><span className={`badge badge-${o.status}`}>{o.status}</span></td>
                  <td>{formatDateTime(o.created_at)}</td>
                </tr>
              ))}
              {orders.length === 0 && <tr><td colSpan={6} className="muted">Belum ada pesanan.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
