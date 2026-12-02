const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export const formatRupiah = (n: number) => rupiah.format(n);

export const formatNumber = (n: number) => new Intl.NumberFormat("id-ID").format(n);

/** SQLite `datetime('now')` menyimpan UTC tanpa zona; tampilkan dalam WIB. */
export function formatDateTime(sqlUtc: string | null): string {
  if (!sqlUtc) return "-";
  const d = new Date(sqlUtc.replace(" ", "T") + "Z");
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(d);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}
