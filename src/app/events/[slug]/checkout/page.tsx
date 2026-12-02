import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getEventBySlug, getProduct } from "@/lib/queries";
import { formatRupiah } from "@/lib/format";
import { CheckoutForm } from "./CheckoutForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout" };

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ product?: string }>;
};

export default async function CheckoutPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { product: productParam } = await searchParams;

  const event = await getEventBySlug(slug);
  const product = productParam ? await getProduct(Number(productParam)) : null;
  if (!event || event.status === "draft" || !product || product.event_id !== event.id) notFound();

  if (event.status !== "open" || !product.active) {
    return (
      <div className="narrow stack">
        <h1>Pembelian ditutup</h1>
        <p className="alert alert-warn">Produk ini sudah tidak tersedia atau voting sudah ditutup.</p>
        <Link className="btn btn-ghost" href={`/events/${event.slug}`}>
          Kembali ke event
        </Link>
      </div>
    );
  }

  return (
    <div className="narrow stack" style={{ "--gap": "1.5rem" } as React.CSSProperties}>
      <div className="stack" style={{ "--gap": "0.6rem" } as React.CSSProperties}>
        <Link href={`/events/${event.slug}`} className="muted small">
          ← {event.title}
        </Link>
        <h1 style={{ fontSize: "2rem" }}>{product.name}</h1>
        <p className="muted">
          {formatRupiah(product.price)} per unit.{" "}
          {product.kind === "ballot"
            ? `Setiap unit berisi ${product.ballots_per_unit} ballot.`
            : `Setiap unit sudah termasuk ${product.ballots_per_unit} ballot gratis.`}
        </p>
      </div>
      <div className="panel">
        <CheckoutForm
          productId={product.id}
          productName={product.name}
          price={product.price}
          ballotsPerUnit={product.ballots_per_unit}
          isBallotProduct={product.kind === "ballot"}
        />
      </div>
    </div>
  );
}
