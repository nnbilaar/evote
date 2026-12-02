import Link from "next/link";
import { CopyButton } from "./CopyButton";

interface TicketProps {
  code: string;
  eventTitle: string;
  used?: boolean;
  /** Tampilkan tautan "Pakai" ke halaman voting dengan kode terisi. */
  showVoteLink?: boolean;
  className?: string;
}

/** Tiket ballot: kode besar di kiri, status di bagian sobekan kanan. */
export function Ticket({ code, eventTitle, used = false, showVoteLink = false, className = "" }: TicketProps) {
  return (
    <div className={`ticket ${used ? "is-used" : ""} ${className}`.trim()}>
      <div className="ticket-main">
        <span className="ticket-event">{eventTitle}</span>
        <span className="ticket-code">{code}</span>
      </div>
      <div className="ticket-stub">
        {used ? (
          <span className="badge badge-closed">Sudah dipakai</span>
        ) : (
          <>
            <span className="badge badge-paid">Siap dipakai</span>
            {showVoteLink && (
              <>
                <CopyButton text={code} label="Salin kode" />
                <Link className="btn btn-brand btn-small" href={`/vote?code=${encodeURIComponent(code)}`}>
                  Pakai
                </Link>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
