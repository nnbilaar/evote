import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getOrderByCode } from "@/lib/queries";
import { OrderHistory } from "./OrderHistory";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Riwayat pesanan" };

type Props = { searchParams: Promise<{ code?: string }> };

export default async function OrderLookupPage({ searchParams }: Props) {
  const { code } = await searchParams;
  let notFoundCode: string | null = null;

  if (code) {
    const normalized = code.trim().toUpperCase();
    if (await getOrderByCode(normalized)) redirect(`/orders/${normalized}`);
    notFoundCode = code;
  }

  return (
    <div className="order-history-page">
      <header className="orders-page-header">
        <span className="orders-kicker">AREA PEMBELI</span>
        <h1>Riwayat pesanan</h1>
        <p>Pesanan yang pernah kamu buka tersimpan otomatis di browser ini. Cari berdasarkan kode INV jika menggunakan perangkat lain.</p>
      </header>

      <section className="orders-lookup panel">
        <div className="orders-lookup-heading">
          <span className="orders-kicker">PESANAN LAIN</span>
          <h2>Cari dengan kode pesanan</h2>
          <p className="muted small">Masukkan kode yang diawali INV- untuk membuka detail transaksi.</p>
        </div>
        <form method="get" className="orders-lookup-form">
          <div className="field">
            <label htmlFor="code">Kode pesanan</label>
            <input id="code" name="code" type="text" placeholder="INV-XXXXXXXX" autoComplete="off" defaultValue={notFoundCode ?? ""} required />
          </div>
          <button className="btn btn-brand" type="submit">
            Cari pesanan
          </button>
          {notFoundCode && (
            <p className="alert alert-error orders-lookup-error" role="alert">
              Pesanan dengan kode tersebut tidak ditemukan. Periksa kembali penulisannya.
            </p>
          )}
        </form>
      </section>

      <OrderHistory />
    </div>
  );
}
