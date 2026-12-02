import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { payOrderAction } from "@/app/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { Ticket } from "@/components/Ticket";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { getBallotsByOrder, getOrderByCode } from "@/lib/queries";
import { OrderHistory } from "../OrderHistory";
import { SuccessMark } from "@/components/SuccessMark";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pesanan", robots: { index: false } };

type Props = {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ created?: string; paid?: string }>;
};

const STATUS_LABEL = { pending: "Menunggu pembayaran", paid: "Lunas", cancelled: "Dibatalkan" } as const;

export default async function OrderPage({ params, searchParams }: Props) {
  const { code } = await params;
  const { created, paid } = await searchParams;
  const order = await getOrderByCode(code.toUpperCase());
  if (!order) notFound();

  const ballots = order.status === "paid" ? await getBallotsByOrder(order.id) : [];
  const used = ballots.filter((b) => b.used_at).length;

  return (
    <div className="stack" style={{ "--gap": "2rem" } as React.CSSProperties}>
      <header className="stack" style={{ "--gap": "0.6rem" } as React.CSSProperties}>
        <span className={`badge badge-${order.status}`}>{STATUS_LABEL[order.status]}</span>
        <h1 style={{ fontSize: "2.2rem" }}>{order.code}</h1>
        <p className="muted">
          {order.quantity} × {order.product_name} untuk{" "}
          <Link href={`/events/${order.event_slug}`}>
            <u>{order.event_title}</u>
          </Link>
        </p>
      </header>

      <OrderHistory currentCode={order.code} currentCreatedAt={order.created_at} />

      {created === "1" && order.status === "pending" && (
        <div className="order-success-message" role="status">
          <SuccessMark small />
          <div>
            <b>Pesanan berhasil dibuat</b>
            <p className="small">Selesaikan pembayaran simulasi di bawah. Kode ballot akan tersedia setelah pesanan lunas.</p>
          </div>
        </div>
      )}
      {paid === "1" && order.status === "paid" && (
        <div className="order-success-message" role="status">
          <SuccessMark small />
          <div>
            <b>Pembayaran berhasil · ballot siap digunakan</b>
            <p className="small">Kode ballot untuk pesanan ini sudah tersedia di bawah.</p>
          </div>
        </div>
      )}

      <div className="panel">
        <dl style={{ margin: 0, display: "grid", gridTemplateColumns: "auto 1fr", gap: "0.5rem 1.5rem" }}>
          <dt className="muted">Pembeli</dt>
          <dd style={{ margin: 0 }}>{order.buyer_name} ({order.buyer_email})</dd>
          <dt className="muted">Total</dt>
          <dd style={{ margin: 0 }} className="num"><b>{formatRupiah(order.total)}</b></dd>
          <dt className="muted">Dipesan</dt>
          <dd style={{ margin: 0 }}>{formatDateTime(order.created_at)}</dd>
          {order.paid_at && (
            <>
              <dt className="muted">Dibayar</dt>
              <dd style={{ margin: 0 }}>{formatDateTime(order.paid_at)}</dd>
            </>
          )}
        </dl>
      </div>

      {order.status === "pending" && (
        <div className="panel stack">
          <h2>Bayar pesanan</h2>
          <p className="alert alert-warn">
            Ini mode simulasi: tombol di bawah menandai pesanan lunas tanpa transaksi uang sungguhan.
          </p>
          <form action={payOrderAction}>
            <input type="hidden" name="code" value={order.code} />
            <SubmitButton pendingLabel="Memproses pembayaran…">Bayar {formatRupiah(order.total)}</SubmitButton>
          </form>
          <p className="muted small">Simpan kode pesanan ini. Kamu bisa membukanya lagi lewat menu Riwayat pesanan.</p>
        </div>
      )}

      {order.status === "paid" && (
        <section className="stack" style={{ "--gap": "1rem" } as React.CSSProperties}>
          <div className="section-head" style={{ marginBottom: 0 }}>
            <h2>Kode ballot-mu</h2>
            <p className="muted small">
              {ballots.length - used} dari {ballots.length} ballot belum dipakai
            </p>
          </div>
          <div className="ticket-list">
            {ballots.map((b) => (
              <Ticket key={b.id} code={b.code} eventTitle={order.event_title} used={Boolean(b.used_at)} showVoteLink />
            ))}
          </div>
          <p className="muted small">Setiap kode hanya bisa dipakai sekali. Simpan kode pesanan ini untuk membuka kembali riwayat dan semua kode ballot transaksi ini.</p>
        </section>
      )}
    </div>
  );
}
