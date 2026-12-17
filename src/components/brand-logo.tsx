import { useId } from "react";
import { cn } from "@/lib/utils";

export function BrandLogo({
  className = "size-8",
  variant = "badge",
}: {
  className?: string;
  /** `badge` includes the rounded brand squircle; `emblem` renders the mark alone on dark surfaces. */
  variant?: "badge" | "emblem";
}) {
  const uid = useId().replace(/:/g, "");
  const bgId = `sipinjam-bg-${uid}`;
  const sparkId = `sipinjam-spark-${uid}`;

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 64 64"
      fill="none"
      className={cn("shrink-0", className)}
    >
      <defs>
        <linearGradient
          id={bgId}
          x1="8"
          y1="4"
          x2="58"
          y2="60"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#1b75ae" />
          <stop offset="52%" stopColor="#166395" />
          <stop offset="100%" stopColor="#0a2e45" />
        </linearGradient>
        <linearGradient
          id={sparkId}
          x1="25"
          y1="10"
          x2="39"
          y2="23"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#dcebf6" />
        </linearGradient>
      </defs>

      {variant === "badge" ? (
        <>
          <rect width="64" height="64" rx="16" fill={`url(#${bgId})`} />
          <rect
            x="1.5"
            y="1.5"
            width="61"
            height="61"
            rx="14.5"
            stroke="#ffffff"
            strokeOpacity="0.2"
            strokeWidth="1.5"
          />
        </>
      ) : null}

      {/* Opened top flaps of campus equipment box */}
      <path d="M14.5 30L23.5 23.5L32 28L23 34.5L14.5 30Z" fill="#dcebf6" />
      <path d="M49.5 30L40.5 23.5L32 28L41 34.5L49.5 30Z" fill="#87bce0" />

      {/* Left & right isometric body facets */}
      <path d="M16 32L31 39.5V54L16 46.5V32Z" fill="#ffffff" />
      <path d="M48 32L33 39.5V54L48 46.5V32Z" fill="#b9d7ec" />

      {/* Verified handover checkmark crest */}
      <circle
        cx="32"
        cy="16.5"
        r="8.5"
        fill="#0c3652"
        stroke="#87bce0"
        strokeOpacity="0.55"
        strokeWidth="1.4"
      />
      <path
        d="M27.8 16.7L30.8 19.7L36.6 13.7"
        stroke={`url(#${sparkId})`}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
