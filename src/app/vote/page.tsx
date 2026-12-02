import type { Metadata } from "next";
import Link from "next/link";
import { normalizeBallotCode } from "@/lib/codes";
import { getBallotByCode, getCandidates } from "@/lib/queries";
import { VoteForm } from "./VoteForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pakai ballot" };

type Props = { searchParams: Promise<{ code?: string }> };

export default async function VotePage({ searchParams }: Props) {
  const { code: rawCode } = await searchParams;
  const compactCode = rawCode?.toUpperCase().replace(/[^A-Z0-9]/g, "") ?? "";
  const multipleCodes = compactCode.length > 12;
  const code = rawCode && !multipleCodes ? normalizeBallotCode(rawCode) : "";
  const ballot = code ? await getBallotByCode(code) : null;

  let problem: string | null = null;
  if (multipleCodes) problem = "Kolom ini menerima satu kode ballot saja. Tempel atau masukkan satu kode, lalu gunakan kode berikutnya secara terpisah.";
  else if (code && !ballot) problem = "Kode ballot tidak ditemukan. Periksa kembali penulisannya.";
  else if (ballot?.used_at) problem = "Kode ballot ini sudah dipakai untuk memilih.";
  else if (ballot && ballot.event_status !== "open") problem = "Voting untuk event ini sudah ditutup.";

  const candidates = ballot && !problem ? await getCandidates(ballot.event_id) : [];

  return (
    <div className="narrow vote-page stack" style={{ "--gap": "1.5rem" } as React.CSSProperties}>
      <header className="vote-page-heading">
        <h1>{ballot && !problem ? "Yuk, pilih kandidat" : "Punya kode ballot?"}</h1>
        <p className="muted">
          {ballot && !problem
            ? "Pilih satu kandidat yang kamu dukung. Suaramu baru dikirim setelah kamu menekan tombol di bawah."
            : "Masukkan satu kode di bawah, lalu pilih kandidat favoritmu. Satu kode hanya bisa dipakai sekali."}
        </p>
      </header>

      {ballot && !problem ? (
        <>
          <p className="vote-event-note">
            Kode <b className="num">{ballot.code}</b> berlaku untuk <b>{ballot.event_title}</b>.{" "}
            <Link href="/vote">
              <u>Ganti kode</u>
            </Link>
          </p>
          <VoteForm code={ballot.code} candidates={candidates} />
        </>
      ) : (
        <form method="get" className="panel vote-code-form form-grid">
          <div className="field">
            <label htmlFor="code">Kode ballot</label>
            <input
              id="code"
              name="code"
              type="text"
              placeholder="XXXX-XXXX-XXXX"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              defaultValue={rawCode ?? ""}
              required
            />
            <span className="hint">Punya beberapa kode? Pakai satu dulu, lalu ulangi untuk kode berikutnya.</span>
          </div>
          {problem && (
            <p className="alert alert-error" role="alert">
              {problem}
            </p>
          )}
          <button className="btn btn-brand" type="submit">
            Lanjut
          </button>
        </form>
      )}
    </div>
  );
}
