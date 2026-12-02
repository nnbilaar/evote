"use client";

import Link from "next/link";
import { useState } from "react";
import { formatNumber } from "@/lib/format";
import type { EventSummary } from "@/lib/queries";

type EventFilter = "all" | "open" | "closed";

const STATUS_LABEL = { open: "Lagi voting", closed: "Voting selesai", draft: "Segera" } as const;
const FILTERS: { id: EventFilter; label: string }[] = [
  { id: "all", label: "Semua" },
  { id: "open", label: "Lagi voting" },
  { id: "closed", label: "Selesai" },
];

export function EventExplorer({ events }: { events: EventSummary[] }) {
  const [filter, setFilter] = useState<EventFilter>("all");
  const visibleEvents = events.filter((event) => filter === "all" || event.status === filter);

  return (
    <div className="event-explorer">
      <div className="event-filters" role="group" aria-label="Filter event">
        {FILTERS.map(({ id, label }) => (
          <button
            key={id}
            className={`event-filter${filter === id ? " is-active" : ""}`}
            type="button"
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {visibleEvents.length ? (
        <div className="event-card-grid" key={filter}>
          {visibleEvents.map((event) => (
            <Link
              key={event.id}
              href={`/events/${event.slug}`}
              className="event-card"
            >
              <div className="event-card-content">
                <div className="event-card-topline">
                  <span className={`badge badge-${event.status}`}>{STATUS_LABEL[event.status]}</span>
                  <span className="event-card-candidate-count">{event.candidate_count} kandidat</span>
                </div>
                <h3>{event.title}</h3>
                {event.description && <p className="event-card-description">{event.description}</p>}
                <div className="event-card-footer">
                  <span className="event-card-details">{formatNumber(event.votes_cast)} suara masuk</span>
                  <span className="event-card-action">
                    {event.status === "open" ? "Lihat event" : "Lihat hasil"}
                    <span aria-hidden="true">→</span>
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <p className="event-filter-empty muted">
          {filter === "open" ? "Belum ada voting yang dibuka." : "Belum ada event yang selesai."}
        </p>
      )}
    </div>
  );
}
