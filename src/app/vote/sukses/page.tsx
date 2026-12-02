import type { Metadata } from "next";
import Link from "next/link";
import { SuccessMark } from "@/components/SuccessMark";

export const metadata: Metadata = { title: "Suara terkirim", robots: { index: false } };

type Props = { searchParams: Promise<{ event?: string; kandidat?: string }> };

export default async function VoteSuccessPage({ searchParams }: Props) {
  const { event, kandidat } = await searchParams;

  return (
    <div className="narrow vote-success-card center stack" style={{ "--gap": "1.25rem" } as React.CSSProperties}>
      <SuccessMark />
      <span className="orders-kicker">SUARA TERCATAT</span>
      <h1 style={{ fontSize: "2.2rem" }}>Voting berhasil!</h1>
      <p className="muted">
        {kandidat ? (
          <>Pilihanmu untuk <b>{kandidat}</b> sudah masuk. Terima kasih sudah berpartisipasi.</>
        ) : (
          "Suaramu sudah masuk. Terima kasih sudah berpartisipasi."
        )}
      </p>
      <div className="vote-success-actions">
        {event && (
          <Link className="btn btn-brand" href={`/events/${encodeURIComponent(event)}`}>
            Lihat hasil voting
          </Link>
        )}
        <Link className="btn btn-ghost" href="/vote">
          Pakai ballot lain
        </Link>
      </div>
    </div>
  );
}
