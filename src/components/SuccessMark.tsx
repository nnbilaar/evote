export function SuccessMark({ small = false }: { small?: boolean }) {
  return (
    <span className={`success-mark${small ? " success-mark-small" : ""}`} aria-hidden="true">
      <svg viewBox="0 0 64 64" fill="none">
        <circle cx="32" cy="32" r="27" />
        <path d="m19 32 9 9 18-19" />
      </svg>
    </span>
  );
}
