"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { loginAction } from "../actions";

export function LoginForm() {
  const [state, action] = useActionState<FormState, FormData>(loginAction, {});
  return (
    <form action={action} className="panel form-grid">
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      {state.error && (
        <p className="alert alert-error" role="alert">
          {state.error}
        </p>
      )}
      <SubmitButton pendingLabel="Memeriksa…">Masuk</SubmitButton>
    </form>
  );
}
