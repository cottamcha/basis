import type { CSSProperties, ReactNode } from "react";

// Keep the formatter's exact string. The containing result controls available width.
export function Amount({
  children,
  text,
}: {
  children: ReactNode;
  text?: string;
}) {
  const length = (text ?? String(children)).length;
  return (
    <span
      className={length > 12 ? "amount wideAmount" : "amount"}
      style={{ "--characters": Math.max(1, length) } as CSSProperties}
    >
      {children}
    </span>
  );
}
