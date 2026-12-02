"use client";

import { useActionState, useState } from "react";
import { castVoteAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/SubmitButton";
import type { Candidate } from "@/lib/types";

export function VoteForm({ code, candidates }: { code: string; candidates: Candidate[] }) {
  const [state, action] = useActionState<FormState, FormData>(castVoteAction, {});
  const [selectedCandidate, setSelectedCandidate] = useState<number | null>(null);

  return (
    <form action={action} className="stack" style={{ "--gap": "1.25rem" } as React.CSSProperties}>
      <input type="hidden" name="code" value={code} />
      <fieldset className="picker">
        <legend className="label" style={{ marginBottom: "0.6rem" }}>
          Pilih satu kandidat
        </legend>
        {candidates.map((c) => (
          <div className="pick" key={c.id}>
            <input
              type="radio"
              name="candidateId"
              id={`c${c.id}`}
              value={c.id}
              required
              onChange={() => setSelectedCandidate(c.id)}
            />
            <label htmlFor={`c${c.id}`}>
              <span className="no">{c.number}</span>
              <span>
                <b>{c.name}</b>
                <span className="muted small" style={{ display: "block" }}>
                  {[c.origin, c.description].filter(Boolean).join(" · ")}
                </span>
              </span>
            </label>
          </div>
        ))}
      </fieldset>

      {state.error && (
        <p className="alert alert-error" role="alert">
          {state.error}
        </p>
      )}

      <div className="vote-submit">
        <p className="muted small" aria-live="polite">
          {selectedCandidate
            ? `Sip, kamu pilih ${candidates.find((candidate) => candidate.id === selectedCandidate)?.name}.`
            : "Pilih kandidat yang kamu dukung."}
        </p>
        <SubmitButton className="btn btn-brand btn-block" pendingLabel="Mengirim suara…">
          Kirim suara
        </SubmitButton>
      </div>
      <p className="muted small center">Cek pilihanmu dulu, ya. Suara yang sudah dikirim tidak bisa diubah.</p>
    </form>
  );
}
