import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Results } from "@/components/Results";
import { formatRupiah } from "@/lib/format";
import { getEventBySlug, getProducts, getResults } from "@/lib/queries";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getEventBySlug((await params).slug);
  return { title: event?.title ?? "Event tidak ditemukan" };
}

export default async function EventPage({ params }: Props) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event || event.status === "draft") notFound();

  const [results, products] = await Promise.all([
    getResults(event.id),
    getProducts(event.id, { activeOnly: true }),
  ]);
  const isOpen = event.status === "open";

  return (
    <>
      <header className="event-detail-header stack" style={{ "--gap": "0.9rem" } as React.CSSProperties}>
        <span className="orders-kicker">AJAK MAIN · EVENT</span>
        <span className={`badge badge-${event.status}`}>{isOpen ? "Voting dibuka" : "Voting ditutup"}</span>
        <h1>{event.title}</h1>
        <p className="muted" style={{ maxWidth: "62ch" }}>
          {event.description}
        </p>
        {isOpen && (
          <div style={{ paddingTop: "0.5rem" }}>
            <Link className="btn btn-brand" href="/vote">
              Pakai kode ballot
            </Link>
          </div>
        )}
      </header>

      <section className="section">
        <div className="section-head">
          <div>
            <span className="orders-kicker">HASIL VOTING</span>
            <h2>{isOpen ? "Perolehan suara sementara" : "Hasil akhir"}</h2>
          </div>
        </div>
        <div className="panel event-results-panel">
          <Results results={results} />
        </div>
      </section>

      {isOpen && (
        <section className="section">
          <div className="section-head">
            <div>
              <span className="orders-kicker">PILIH PRODUK</span>
              <h2>Dapatkan ballot</h2>
            </div>
            <p className="muted small">Kode ballot terbit setelah pembayaran lunas.</p>
          </div>
          {products.length === 0 ? (
            <p className="muted">Belum ada produk yang dijual untuk event ini.</p>
          ) : (
            <div className="product-list">
              {products.map((p) => (
                <article key={p.id} className="product">
                  <div>
                    <h3>{p.name}</h3>
                    <p className="muted small">{p.description}</p>
                    <span className="includes">
                      {p.kind === "ballot"
                        ? `${p.ballots_per_unit} ballot`
                        : `Termasuk ${p.ballots_per_unit} ballot gratis`}
                    </span>
                  </div>
                  <div className="price num">{formatRupiah(p.price)}</div>
                  <Link className="btn btn-brand buy" href={`/events/${event.slug}/checkout?product=${p.id}`}>
                    Beli
                  </Link>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </>
  );
}
