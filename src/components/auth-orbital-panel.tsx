import type { CSSProperties } from "react";
import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  FileCheck2,
  Lock,
  MailCheck,
  Projector,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";

interface OrbitNode {
  label: string;
  Icon: LucideIcon;
  x: number;
  y: number;
}

const innerNodes: OrbitNode[] = [
  { label: "Sesi Aman", Icon: Lock, x: 0, y: -88 },
  { label: "Domain Kampus", Icon: MailCheck, x: 76, y: 44 },
  { label: "Persetujuan", Icon: ClipboardCheck, x: -76, y: 44 },
];

const outerNodes: OrbitNode[] = [
  { label: "Audio/Visual", Icon: Projector, x: 99, y: -99 },
  { label: "Bukti Digital", Icon: FileCheck2, x: 99, y: 99 },
  { label: "Foto Kondisi", Icon: Camera, x: -99, y: 99 },
  { label: "Real-Time", Icon: Clock3, x: -99, y: -99 },
];

const trustHighlights = [
  "Khusus @paramadina.ac.id",
  "3 Peran Terkontrol",
  "Foto Kondisi & Audit",
];

export function AuthOrbitalPanel() {
  return (
    <aside
      aria-label="Keamanan dan fitur SiPinjam Kampus"
      className="relative hidden overflow-hidden bg-linear-to-br from-primary-950 via-[#0e3f5e] to-primary-900 p-8 text-white lg:flex lg:flex-col lg:justify-between xl:p-10"
    >
      {/* Ambient brand-blue lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-primary-600/35 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 size-72 rounded-full bg-primary-300/15 blur-3xl"
      />

      {/* Top badge bar */}
      <div className="relative z-10 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-primary-300/25 bg-white/[0.08] px-3 py-1 text-[11px] font-semibold tracking-wide text-primary-100 uppercase">
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-primary-300"
          />
          Portal Kampus
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-primary-100/90">
          <ShieldCheck
            aria-hidden="true"
            className="size-3.5 text-primary-300"
          />
          Terverifikasi
        </span>
      </div>

      {/* Centerpiece: Compact Orbital Trust Ring */}
      <div
        aria-hidden="true"
        className="relative z-10 my-4 flex flex-1 items-center justify-center"
      >
        <div className="relative flex size-[21rem] items-center justify-center">
          {/* Outer ring guide */}
          <div className="absolute size-[17.5rem] rounded-full border border-primary-300/20 shadow-[inset_0_0_50px_rgba(22,99,149,0.22)]" />

          {/* Inner dashed orbital guide */}
          <div className="absolute size-44 rounded-full border border-dashed border-white/20" />

          {/* Core subtle glow ring */}
          <div className="absolute size-28 rounded-full border border-primary-300/20 bg-primary-800/20" />

          {/* Center hub */}
          <div className="relative z-20 flex size-20 flex-col items-center justify-center rounded-full border border-primary-300/45 bg-linear-to-b from-primary-800 to-primary-950 shadow-2xl shadow-primary-950/70 ring-6 ring-white/[0.06]">
            <BrandLogo variant="emblem" className="size-10" />
            <span className="text-[9px] font-bold tracking-wider text-primary-200 uppercase">
              SiPinjam
            </span>
          </div>

          {/* Inner rotating orbit (clockwise) */}
          <div
            className="orbit-spin-cw absolute size-44"
            style={{ "--orbit-duration": "34s" } as CSSProperties}
          >
            {innerNodes.map(({ label, Icon, x, y }) => (
              <div
                key={label}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                style={{ marginLeft: `${x}px`, marginTop: `${y}px` }}
              >
                <div
                  className="orbit-spin-ccw flex items-center gap-1.5 rounded-full border border-primary-200/35 bg-primary-900/90 px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-white shadow-lg shadow-primary-950/40 backdrop-blur-md"
                  style={{ "--orbit-duration": "34s" } as CSSProperties}
                >
                  <Icon className="size-3 shrink-0 text-primary-300" />
                  <span>{label}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Outer rotating orbit (counter-clockwise) */}
          <div
            className="orbit-spin-ccw absolute size-[17.5rem]"
            style={{ "--orbit-duration": "48s" } as CSSProperties}
          >
            {outerNodes.map(({ label, Icon, x, y }) => (
              <div
                key={label}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                style={{ marginLeft: `${x}px`, marginTop: `${y}px` }}
              >
                <div
                  className="orbit-spin-cw flex items-center gap-1.5 rounded-full border border-white/18 bg-primary-950/85 px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-primary-100 shadow-lg shadow-primary-950/40 backdrop-blur-md"
                  style={{ "--orbit-duration": "48s" } as CSSProperties}
                >
                  <Icon className="size-3 shrink-0 text-primary-300" />
                  <span>{label}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom trust summary */}
      <div className="relative z-10 border-t border-white/12 pt-5">
        <p className="text-base font-bold tracking-tight text-white">
          Akses satu pintu untuk fasilitas kampus.
        </p>
        <p className="mt-1 text-xs leading-relaxed text-primary-100/85 sm:text-sm">
          Dilindungi verifikasi email kampus, persetujuan petugas, dan bukti
          serah terima yang tercatat.
        </p>
        <ul className="mt-3.5 flex flex-wrap gap-1.5">
          {trustHighlights.map((item) => (
            <li
              key={item}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/14 bg-white/[0.07] px-2.5 py-1 text-[11px] font-medium text-primary-100"
            >
              <CheckCircle2
                aria-hidden="true"
                className="size-3 shrink-0 text-primary-300"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
