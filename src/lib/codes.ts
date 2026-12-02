import { randomInt } from "node:crypto";

// Tanpa karakter yang mudah tertukar: 0/O, 1/I/L
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

function randomChars(length: number): string {
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[randomInt(ALPHABET.length)];
  return out;
}

/** Kode ballot, contoh: K7QM-2XHB-9TWD (12 karakter, ~59 bit entropi). */
export function generateBallotCode(): string {
  return `${randomChars(4)}-${randomChars(4)}-${randomChars(4)}`;
}

/** Kode pesanan, contoh: INV-8F3K2M9Q */
export function generateOrderCode(): string {
  return `INV-${randomChars(8)}`;
}

/** Merapikan input pengguna: huruf besar, buang spasi, sisipkan tanda hubung. */
export function normalizeBallotCode(input: string): string {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (raw.length !== 12) return input.trim().toUpperCase();
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}
