"use client";

import { useState } from "react";

interface CopyButtonProps {
  text: string;
  label: string;
  className?: string;
}

function copyWithFallback(text: string): boolean {
  const activeElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();

  try {
    return document.execCommand("copy");
  } finally {
    textarea.remove();
    activeElement?.focus();
  }
}

export function CopyButton({ text, label, className = "btn btn-ghost btn-small" }: CopyButtonProps) {
  const [message, setMessage] = useState("");

  async function copyText() {
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      try {
        copied = copyWithFallback(text);
      } catch {
        copied = false;
      }
    }

    setMessage(copied ? "Tersalin" : "Gagal menyalin. Salin manual.");
  }

  return (
    <div className="copy-action">
      <button className={className} type="button" onClick={copyText}>
        {label}
      </button>
      <span className="copy-message muted small" aria-live="polite">
        {message}
      </span>
    </div>
  );
}
