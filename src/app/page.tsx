import Link from "next/link";
import { listEvents } from "@/lib/queries";
import { EventExplorer } from "./EventExplorer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const events = await listEvents({ publicOnly: true });

  return (
    <>
      <section className="hero">
        <div>
          <h1>Yuk, dukung jagoanmu!</h1>
          <p className="lead">
            Pilih event, beli ballot kalau belum punya, lalu pilih kandidat favoritmu. Gampang.
          </p>
          <div className="actions">
            <a className="btn btn-brand" href="#event">
              Lihat event
            </a>
            <Link className="btn btn-ghost" href="/vote">
              Sudah punya kode?
            </Link>
          </div>
        </div>
      </section>

      <section className="section" id="event">
        <div className="section-head">
          <div>
            <h2>Voting yang lagi dibuka</h2>
            <p className="muted small">Pilih event untuk lihat kandidat dan ikut voting.</p>
          </div>
        </div>
        {events.length === 0 ? (
          <p className="muted">Belum ada voting yang dibuka. Coba mampir lagi nanti, ya.</p>
        ) : (
          <EventExplorer events={events} />
        )}
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Caranya gampang</h2>
        </div>
        <ol className="steps">
          <li>
            <h3>Beli ballot atau produk</h3>
            <p className="muted">Pilih paket ballot, atau beli paket data dan produk lain yang sudah termasuk ballot.</p>
          </li>
          <li>
            <h3>Dapat kode ballot</h3>
            <p className="muted">Begitu pembayaran lunas, setiap ballot langsung punya kode unik yang tampil di pesananmu.</p>
          </li>
          <li>
            <h3>Pilih dan kirim suara</h3>
            <p className="muted">Masukkan kode, pilih kandidat. Satu kode hanya berlaku sekali.</p>
          </li>
        </ol>
      </section>
    </>
  );
}
