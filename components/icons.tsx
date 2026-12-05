/**
 * One consistent inline SVG icon set (Lucide-style geometry, hand-written
 * paths — no extra dependency). 24x24 grid, stroke 1.8, currentColor,
 * round caps/joins. Use <Icon name="check" size={18} /> everywhere;
 * no unicode/emoji icons anywhere on the page.
 */
import type { ReactNode } from "react";

export type IconName =
  | "arrow-right"
  | "check"
  | "x"
  | "clock"
  | "home"
  | "building"
  | "file-text"
  | "calculator"
  | "search"
  | "key"
  | "euro"
  | "wrench"
  | "lock"
  | "shield-check"
  | "phone"
  | "star"
  | "plus"
  | "map-pin"
  | "users"
  | "scale";

const PATHS: Record<IconName, ReactNode> = {
  "arrow-right": (
    <>
      <path d="M4 12h15" />
      <path d="m13 6 6 6-6 6" />
    </>
  ),
  check: <path d="m4 12.5 5 5L20 6.5" />,
  x: (
    <>
      <path d="M6 6l12 12" />
      <path d="M18 6 6 18" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  home: (
    <>
      <path d="m3 11 9-8 9 8" />
      <path d="M5 9.5V21h14V9.5" />
      <path d="M10 21v-6h4v6" />
    </>
  ),
  building: (
    <>
      <path d="M5 21V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v17" />
      <path d="M15 9h3a1 1 0 0 1 1 1v11" />
      <path d="M3 21h18" />
      <path d="M8 7h2M8 11h2M8 15h2M11.5 7h.01M11.5 11h.01" />
    </>
  ),
  "file-text": (
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
      <path d="M14 3v5h5" />
      <path d="M9 13h6M9 17h6" />
    </>
  ),
  calculator: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M8.5 7h7" />
      <path d="M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 15.5h.01M12 15.5h.01M15.5 15.5h.01" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20.5 20.5-4.6-4.6" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="15.5" r="4.5" />
      <path d="m11.2 12.3 8.3-8.3" />
      <path d="m16 7 3 3M13.5 9.5l2 2" />
    </>
  ),
  euro: (
    <>
      <path d="M18.5 5.8A8 8 0 1 0 18.5 18.2" />
      <path d="M4 10h9M4 14h9" />
    </>
  ),
  wrench: (
    <path d="M14.7 6.3a4.2 4.2 0 0 1 5.5-4L17.6 4.9l1.5 1.5 2.6-2.6a4.2 4.2 0 0 1-5.5 5.5L8.6 17a2.1 2.1 0 0 1-3-3l7.6-7.6a4.2 4.2 0 0 1 1.5-1.1Z" />
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="9.5" rx="2" />
      <path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3" />
      <path d="M12 15.2v1.6" />
    </>
  ),
  "shield-check": (
    <>
      <path d="M12 3l7 2.8v5.7c0 4.4-2.9 7.4-7 9.5-4.1-2.1-7-5.1-7-9.5V5.8Z" />
      <path d="m9 11.8 2.2 2.2L15.5 9.7" />
    </>
  ),
  phone: (
    <path d="M5.2 3.8h3.4l1.5 4.4-2.2 1.7a13.5 13.5 0 0 0 6.2 6.2l1.7-2.2 4.4 1.5v3.4a2 2 0 0 1-2.1 2A17.8 17.8 0 0 1 3.2 5.9a2 2 0 0 1 2-2.1Z" />
  ),
  star: (
    <path
      d="m12 3.6 2.5 5.2 5.7.7-4.2 3.9 1.1 5.6L12 16.3 6.9 19l1.1-5.6L3.8 9.5l5.7-.7Z"
      fill="currentColor"
      stroke="none"
    />
  ),
  plus: (
    <>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </>
  ),
  "map-pin": (
    <>
      <path d="M12 21s-7-5.6-7-11a7 7 0 0 1 14 0c0 5.4-7 11-7 11Z" />
      <circle cx="12" cy="10" r="2.8" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8.5" r="3.5" />
      <path d="M3.5 20a5.5 5.5 0 0 1 11 0" />
      <path d="M15.5 5.6a3.5 3.5 0 0 1 0 5.8M17.8 14.9a5.5 5.5 0 0 1 2.7 5.1" />
    </>
  ),
  scale: (
    <>
      <path d="M12 4v16M7 20h10" />
      <path d="M12 6H5m7 0h7" />
      <path d="m5 6-2.5 5.5a3.6 3.6 0 0 0 5 0L5 6ZM19 6l-2.5 5.5a3.6 3.6 0 0 0 5 0L19 6Z" />
    </>
  ),
};

export function Icon({
  name,
  size = 20,
  className,
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      className={className ? `icon ${className}` : "icon"}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}

export function Stars({ label }: { label: string }) {
  return (
    <span className="stars" role="img" aria-label={label}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Icon key={i} name="star" size={16} />
      ))}
    </span>
  );
}
