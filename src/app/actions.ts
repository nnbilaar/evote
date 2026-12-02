"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { normalizeBallotCode } from "@/lib/codes";
import { createOrder, DomainError, markOrderPaid } from "@/lib/orders";
import { castVote } from "@/lib/voting";

export interface FormState {
  error?: string;
}

const checkoutSchema = z.object({
  productId: z.coerce.number().int().positive("Produk tidak valid."),
  quantity: z.coerce
    .number({ error: "Jumlah harus berupa angka." })
    .int("Jumlah harus bilangan bulat.")
    .min(1, "Jumlah minimal 1.")
    .max(100, "Jumlah maksimal 100 per pesanan."),
  buyerName: z.string().trim().min(2, "Nama minimal 2 karakter.").max(80, "Nama terlalu panjang."),
  buyerEmail: z.string().trim().email("Format email tidak valid.").max(120, "Email terlalu panjang."),
});

export async function checkoutAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = checkoutSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  let code: string;
  try {
    const order = await createOrder(parsed.data);
    code = order.code;
  } catch (err) {
    if (err instanceof DomainError) return { error: err.message };
    throw err;
  }
  redirect(`/orders/${code}?created=1`);
}

/**
 * Pembayaran SIMULASI. Pada produksi, panggilan `markOrderPaid` dipindah ke
 * webhook payment gateway (mis. Midtrans/Xendit) setelah notifikasi lunas diverifikasi.
 */
export async function payOrderAction(formData: FormData): Promise<void> {
  const code = String(formData.get("code") ?? "");
  if (!/^INV-[A-Z0-9]{8}$/.test(code)) redirect("/orders");
  let paid = false;
  try {
    paid = (await markOrderPaid(code)) > 0;
  } catch (err) {
    if (!(err instanceof DomainError)) throw err;
  }
  revalidatePath(`/orders/${code}`);
  redirect(`/orders/${code}${paid ? "?paid=1" : ""}`);
}

const voteSchema = z.object({
  code: z.string().min(1, "Masukkan kode ballot."),
  candidateId: z.coerce.number({ error: "Pilih salah satu kandidat." }).int().positive("Pilih salah satu kandidat."),
});

export async function castVoteAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = voteSchema.safeParse({
    code: normalizeBallotCode(String(formData.get("code") ?? "")),
    candidateId: formData.get("candidateId") ?? undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  let target: string;
  try {
    const receipt = await castVote(parsed.data.code, parsed.data.candidateId);
    const q = new URLSearchParams({ event: receipt.eventSlug, kandidat: receipt.candidateName });
    target = `/vote/sukses?${q}`;
  } catch (err) {
    if (err instanceof DomainError) return { error: err.message };
    throw err;
  }
  revalidatePath("/", "layout");
  redirect(target);
}
