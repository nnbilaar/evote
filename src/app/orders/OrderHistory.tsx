"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const STORAGE_KEY = "evote-order-history";
const ORDER_CODE_PATTERN = /^INV-[A-Z0-9]{8}$/;

interface SavedOrder {
  code: string;
  createdAt: string | null;
}

function isSavedOrder(value: unknown): value is SavedOrder {
  if (!value || typeof value !== "object") return false;

  const order = value as Record<string, unknown>;
  return (
    typeof order.code === "string" &&
    ORDER_CODE_PATTERN.test(order.code) &&
    (order.createdAt === null || typeof order.createdAt === "string")
  );
}

function getOrderTimestamp(value: string | null): number {
  if (!value) return Number.NEGATIVE_INFINITY;
  const date = new Date(value.includes("T") ? value : `${value.replace(" ", "T")}Z`);
  return Number.isNaN(date.getTime()) ? Number.NEGATIVE_INFINITY : date.getTime();
}

function formatOrderDate(value: string | null): string {
  const timestamp = getOrderTimestamp(value);
  if (!Number.isFinite(timestamp)) return "Tanggal belum tersimpan";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(timestamp);
}

export function OrderHistory({ currentCode, currentCreatedAt }: { currentCode?: string; currentCreatedAt?: string }) {
  const [orders, setOrders] = useState<SavedOrder[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      const parsed: unknown = saved ? JSON.parse(saved) : [];
      if (!Array.isArray(parsed)) throw new Error("Format riwayat pesanan tidak valid.");

      const previousOrders = parsed.flatMap((value): SavedOrder[] => {
        if (typeof value === "string" && ORDER_CODE_PATTERN.test(value)) {
          return [{ code: value, createdAt: null }];
        }
        return isSavedOrder(value) ? [value] : [];
      });
      const existingOrder = previousOrders.find((order) => order.code === currentCode);
      const nextOrders = currentCode
        ? [
            {
              code: currentCode,
              createdAt: currentCreatedAt ?? existingOrder?.createdAt ?? null,
            },
            ...previousOrders.filter((order) => order.code !== currentCode),
          ]
        : previousOrders;
      nextOrders.sort((a, b) => {
        const difference = getOrderTimestamp(b.createdAt) - getOrderTimestamp(a.createdAt);
        return Number.isNaN(difference) ? 0 : difference;
      });

      if (currentCode) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextOrders));
      setOrders(nextOrders);
      setLoaded(true);
    } catch {
      setError("Riwayat tidak dapat disimpan di browser ini. Simpan kode INV untuk membuka pesanan lagi.");
      setLoaded(true);
    }
  }, [currentCode]);

  if (currentCode) return null;

  return (
    <section className="order-history-card">
      <header className="order-history-heading">
        <div>
          <span className="orders-kicker">TERSIMPAN OTOMATIS</span>
          <h2>Pesananmu</h2>
        </div>
        <span className="order-count">{loaded && !error ? `${orders.length} PESANAN` : "RIWAYAT"}</span>
      </header>
      {error ? (
        <p className="alert alert-warn" role="status">{error}</p>
      ) : !loaded ? (
        <p className="orders-empty-state muted">Memuat riwayat…</p>
      ) : orders.length ? (
        <ul className="order-history-list" aria-label="Daftar pesanan tersimpan">
          {orders.map((order) => (
            <li key={order.code}>
              <span className="order-history-mark" aria-hidden="true">INV</span>
              <span className="order-history-code">
                <span className="order-history-date">{formatOrderDate(order.createdAt)}</span>
                <b className="num">{order.code}</b>
              </span>
              <Link href={`/orders/${order.code}`} className="order-history-open" aria-label={`Buka pesanan ${order.code}`}>
                Buka <span aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="orders-empty-state muted">
          Belum ada pesanan tersimpan. Setelah kamu membuka detail pesanan, pesanan itu akan muncul di sini.
        </p>
      )}
      <p className="order-history-note muted small">
        Riwayat hanya tersimpan di browser ini. Hindari menyimpannya di perangkat bersama.
      </p>
    </section>
  );
}
