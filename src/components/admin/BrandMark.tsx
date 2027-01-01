export function BrandMark({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className="block shrink-0"
    >
      <path
        d="M12 2c1.2 2.4 2 4.2 2 6.2A2.2 2.2 0 0 1 12 10.4 2.2 2.2 0 0 1 10 8.2C10 6.2 10.8 4.4 12 2Z"
        fill="var(--accent)"
      />
      <path
        d="M8.2 11.2c0-1.7.7-3.2 1.8-4.4-.2 2.1.5 3.5 1.8 4.6 1.4 1.1 2.2 2.5 2.2 4.2 0 2.4-1.9 4.4-4.2 4.4S5.6 18 5.6 15.6c0-1.8.9-3.3 2.6-4.4Z"
        fill="var(--gold)"
        opacity="0.95"
      />
      <path
        d="M15.8 11.2c1.7 1.1 2.6 2.6 2.6 4.4 0 2.4-1.9 4.4-4.2 4.4-1.2 0-2.3-.5-3.1-1.3 2.2-.3 3.7-1.8 3.7-3.9 0-1.5-.7-2.7-1.8-3.7 1-.3 2-.8 2.8-1.9Z"
        fill="var(--text)"
        opacity="0.9"
      />
    </svg>
  );
}
