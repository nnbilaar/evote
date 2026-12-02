import { formatNumber } from "@/lib/format";
import type { CandidateResult } from "@/lib/types";

/** Perolehan suara per kandidat; pemimpin sementara diberi warna merah. */
export function Results({ results }: { results: CandidateResult[] }) {
  const total = results.reduce((sum, r) => sum + r.votes, 0);
  const top = Math.max(0, ...results.map((r) => r.votes));

  return (
    <div role="list" aria-label="Perolehan suara">
      {results.map((r) => {
        const pct = total === 0 ? 0 : (r.votes / total) * 100;
        return (
          <div key={r.id} role="listitem" className={`result ${top > 0 && r.votes === top ? "lead" : ""}`}>
            <span className="no">{r.number}</span>
            <span className="who">
              {r.name} <span className="muted small">{r.origin}</span>
            </span>
            <span className="votes num">
              {formatNumber(r.votes)} <span className="muted small">({pct.toFixed(1)}%)</span>
            </span>
            <div className="track" aria-hidden="true">
              <div className="fill" style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
      <p className="muted small" style={{ marginTop: "0.75rem" }}>
        Total {formatNumber(total)} suara masuk.
      </p>
    </div>
  );
}
