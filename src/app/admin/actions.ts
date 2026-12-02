"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  checkAdminPassword,
  createAdminSession,
  destroyAdminSession,
  requireAdmin,
} from "@/lib/auth";
import { getDb } from "@/lib/db";
import { slugify } from "@/lib/format";
import type { FormState } from "@/app/actions";

function fail(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

const isUnique = (err: unknown) => err instanceof Error && /UNIQUE constraint failed/i.test(err.message);

/* ---------- Sesi ---------- */

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const password = String(formData.get("password") ?? "");
  if (!checkAdminPassword(password)) return { error: "Password salah." };
  await createAdminSession();
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  await destroyAdminSession();
  redirect("/admin/login");
}

/* ---------- Event ---------- */

const eventSchema = z.object({
  title: z.string().trim().min(3, "Judul minimal 3 karakter.").max(120),
  description: z.string().trim().max(1000).default(""),
});

export async function createEventAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const parsed = eventSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) fail("/admin", parsed.error.issues[0].message);

  const slug = slugify(parsed.data.title);
  if (!slug) fail("/admin", "Judul harus mengandung huruf atau angka.");

  const db = await getDb();
  let id: number;
  try {
    const res = await db.execute({
      sql: "INSERT INTO events (slug, title, description, status) VALUES (?, ?, ?, 'draft')",
      args: [slug, parsed.data.title, parsed.data.description],
    });
    id = Number(res.lastInsertRowid);
  } catch (err) {
    if (isUnique(err)) fail("/admin", "Sudah ada event dengan judul serupa.");
    throw err;
  }
  revalidatePath("/", "layout");
  redirect(`/admin/events/${id}`);
}

const statusSchema = z.object({
  eventId: z.coerce.number().int().positive(),
  status: z.enum(["draft", "open", "closed"]),
});

export async function setEventStatusAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const parsed = statusSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) fail("/admin", "Status tidak valid.");
  const db = await getDb();
  await db.execute({
    sql: "UPDATE events SET status = ? WHERE id = ?",
    args: [parsed.data.status, parsed.data.eventId],
  });
  revalidatePath("/", "layout");
  redirect(`/admin/events/${parsed.data.eventId}`);
}

/* ---------- Kandidat ---------- */

const candidateSchema = z.object({
  eventId: z.coerce.number().int().positive(),
  name: z.string().trim().min(2, "Nama kandidat minimal 2 karakter.").max(80),
  origin: z.string().trim().max(80).default(""),
  description: z.string().trim().max(300).default(""),
});

export async function addCandidateAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const parsed = candidateSchema.safeParse(Object.fromEntries(formData));
  const back = (id: unknown) => `/admin/events/${Number(id) || ""}`;
  if (!parsed.success) fail(back(formData.get("eventId")), parsed.error.issues[0].message);

  const { eventId, name, origin, description } = parsed.data;
  const db = await getDb();
  await db.execute({
    sql: `INSERT INTO candidates (event_id, number, name, origin, description)
          VALUES (?, (SELECT COALESCE(MAX(number), 0) + 1 FROM candidates WHERE event_id = ?), ?, ?, ?)`,
    args: [eventId, eventId, name, origin, description],
  });
  revalidatePath("/", "layout");
  redirect(back(eventId));
}

/* ---------- Produk ---------- */

const productSchema = z.object({
  eventId: z.coerce.number().int().positive(),
  name: z.string().trim().min(2, "Nama produk minimal 2 karakter.").max(80),
  description: z.string().trim().max(300).default(""),
  kind: z.enum(["ballot", "product"]),
  price: z.coerce.number().int().min(0, "Harga tidak boleh negatif.").max(100_000_000),
  ballotsPerUnit: z.coerce.number().int().min(1, "Minimal 1 ballot per unit.").max(200),
});

export async function addProductAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const parsed = productSchema.safeParse(Object.fromEntries(formData));
  const back = (id: unknown) => `/admin/events/${Number(id) || ""}`;
  if (!parsed.success) fail(back(formData.get("eventId")), parsed.error.issues[0].message);

  const { eventId, name, description, kind, price, ballotsPerUnit } = parsed.data;
  const db = await getDb();
  await db.execute({
    sql: `INSERT INTO products (event_id, name, description, kind, price, ballots_per_unit)
          VALUES (?, ?, ?, ?, ?, ?)`,
    args: [eventId, name, description, kind, price, ballotsPerUnit],
  });
  revalidatePath("/", "layout");
  redirect(back(eventId));
}

export async function toggleProductAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const productId = Number(formData.get("productId"));
  const eventId = Number(formData.get("eventId"));
  if (!Number.isInteger(productId) || !Number.isInteger(eventId)) redirect("/admin");
  const db = await getDb();
  await db.execute({
    sql: "UPDATE products SET active = 1 - active WHERE id = ? AND event_id = ?",
    args: [productId, eventId],
  });
  revalidatePath("/", "layout");
  redirect(`/admin/events/${eventId}`);
}
