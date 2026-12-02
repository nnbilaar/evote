"use client";

import { useActionState, useState } from "react";
import { checkoutAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { formatNumber, formatRupiah } from "@/lib/format";

interface Props {
  productId: number;
  productName: string;
  price: number;
  ballotsPerUnit: number;
  isBallotProduct: boolean;
}

export function CheckoutForm({ productId, productName, price, ballotsPerUnit, isBallotProduct }: Props) {
  const [state, action] = useActionState<FormState, FormData>(checkoutAction, {});
  const [quantity, setQuantity] = useState(1);
  const qty = Number.isFinite(quantity) && quantity > 0 ? quantity : 0;

  return (
    <form action={action} className="form-grid" noValidate>
      <input type="hidden" name="productId" value={productId} />

      <div className="field">
        <label htmlFor="quantity">Jumlah {isBallotProduct ? "paket" : "produk"}</label>
        <div className="quantity-control">
          <button
            type="button"
            className="quantity-step"
            aria-label="Kurangi jumlah"
            disabled={qty <= 1}
            onClick={() => setQuantity(Math.max(1, qty - 1))}
          >
            −
          </button>
          <input
            id="quantity"
            name="quantity"
            type="number"
            inputMode="numeric"
            min={1}
            max={100}
            value={Number.isNaN(quantity) ? "" : quantity}
            onChange={(e) => setQuantity(e.target.valueAsNumber)}
            required
          />
          <button
            type="button"
            className="quantity-step"
            aria-label="Tambah jumlah"
            disabled={qty >= 100}
            onClick={() => setQuantity(Math.min(100, qty + 1))}
          >
            +
          </button>
        </div>
        <span className="hint">Maksimal 100 unit per pesanan.</span>
      </div>

      <div className="form-grid cols-2">
        <div className="field">
          <label htmlFor="buyerName">Nama</label>
          <input id="buyerName" name="buyerName" type="text" autoComplete="name" required />
        </div>
        <div className="field">
          <label htmlFor="buyerEmail">Email</label>
          <input id="buyerEmail" name="buyerEmail" type="email" autoComplete="email" required />
        </div>
      </div>

      <div className="checkout-summary" aria-live="polite">
        <div className="checkout-summary-line">
          <span className="muted">{qty} × {productName}</span>
          <b className="num">{formatRupiah(price * qty)}</b>
        </div>
        <div className="checkout-summary-ballots">
          <span className="summary-ballot-icon" aria-hidden="true">✓</span>
          <span className="muted">Ballot yang kamu dapat</span>
          <b className="num">{formatNumber(ballotsPerUnit * qty)}</b>
        </div>
      </div>

      {state.error && (
        <p className="alert alert-error" role="alert">
          {state.error}
        </p>
      )}

      <SubmitButton className="btn btn-brand btn-block" pendingLabel="Membuat pesanan…">
        Buat pesanan
      </SubmitButton>
    </form>
  );
}
