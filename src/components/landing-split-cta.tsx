import type { CSSProperties } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  Cable,
  CalendarCheck2,
  Camera,
  CheckCircle2,
  ClipboardList,
  Clock3,
  FileCheck2,
  Laptop,
  Mic,
  Monitor,
  PackageOpen,
  Projector,
  ShieldCheck,
  Speaker,
  Sparkles,
  Wrench,
  type LucideIcon,
} from "lucide-react";

interface MarqueeTag {
  label: string;
  Icon: LucideIcon;
  accent?: boolean;
}

const marqueeRows: Array<{
  id: string;
  direction: "left" | "right";
  duration: string;
  tags: MarqueeTag[];
}> = [
  {
    id: "equipment-av",
    direction: "left",
    duration: "32s",
    tags: [
      { label: "Proyektor LCD", Icon: Projector, accent: true },
      { label: "Laptop Kerja", Icon: Laptop },
      { label: "Mikrofon Nirkabel", Icon: Mic },
      { label: "Speaker Aktif", Icon: Speaker, accent: true },
      { label: "Kamera Dokumentasi", Icon: Camera },
      { label: "Layar Proyektor", Icon: Monitor },
    ],
  },
  {
    id: "equipment-event",
    direction: "right",
    duration: "36s",
    tags: [
      { label: "Kursi Lipat", Icon: PackageOpen },
      { label: "Kabel Roll", Icon: Cable, accent: true },
      { label: "Audio/Visual", Icon: Projector },
      { label: "Elektronik", Icon: Laptop },
      { label: "Perlengkapan Acara", Icon: Sparkles, accent: true },
      { label: "Peralatan Umum", Icon: Wrench },
    ],
  },
  {
    id: "workflow-features",
    direction: "left",
    duration: "38s",
    tags: [
      { label: "Cek Stok Real-Time", Icon: CheckCircle2, accent: true },
      { label: "Kalender Ketersediaan", Icon: CalendarCheck2 },
      { label: "Persetujuan Petugas", Icon: ShieldCheck },
      { label: "Foto Kondisi Barang", Icon: Camera, accent: true },
      { label: "Bukti Serah Terima", Icon: FileCheck2 },
      { label: "Pengingat Otomatis", Icon: BellRing },
    ],
  },
];

const quickSteps = [
  {
    step: "01",
    title: "Ajukan",
    detail: "Pilih barang & jadwal",
    Icon: ClipboardList,
  },
  {
    step: "02",
    title: "Disetujui",
    detail: "Verifikasi oleh petugas",
    Icon: ShieldCheck,
  },
  {
    step: "03",
    title: "Serah Terima",
    detail: "Foto kondisi & bukti",
    Icon: CalendarCheck2,
  },
];

function MarqueePill({ label, Icon, accent }: MarqueeTag) {
  return (
    <span
      className={
        accent
          ? "inline-flex shrink-0 items-center gap-2 rounded-full border border-primary-300/40 bg-primary-800/75 px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-white shadow-xs transition duration-150 hover:border-primary-200/70 hover:bg-primary-700/90 sm:text-sm"
          : "inline-flex shrink-0 items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3.5 py-2 text-xs font-medium whitespace-nowrap text-primary-50 transition duration-150 hover:border-primary-200/45 hover:bg-white/[0.15] sm:text-sm"
      }
    >
      <Icon
        aria-hidden="true"
        className={
          accent
            ? "size-3.5 shrink-0 text-primary-200 sm:size-4"
            : "size-3.5 shrink-0 text-primary-300 sm:size-4"
        }
      />
      <span>{label}</span>
    </span>
  );
}

function MarqueeRow({
  direction,
  duration,
  tags,
}: {
  direction: "left" | "right";
  duration: string;
  tags: MarqueeTag[];
}) {
  const trackClass =
    direction === "left" ? "marquee-track-left" : "marquee-track-right";

  return (
    <div className="marquee-mask group overflow-hidden">
      <div
        className={`flex w-max items-center group-hover:[animation-play-state:paused] motion-reduce:w-full motion-reduce:flex-wrap ${trackClass}`}
        style={{ "--marquee-duration": duration } as CSSProperties}
      >
        <div className="flex shrink-0 items-center gap-2.5 pr-2.5 motion-reduce:flex-wrap">
          {tags.map((tag) => (
            <MarqueePill key={tag.label} {...tag} />
          ))}
        </div>
        <div
          aria-hidden="true"
          className="flex shrink-0 items-center gap-2.5 pr-2.5 motion-reduce:hidden"
        >
          {tags.map((tag) => (
            <MarqueePill key={`${tag.label}-dup`} {...tag} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function LandingSplitCta() {
  return (
    <section
      id="beranda"
      aria-labelledby="landing-cta-heading"
      className="mx-auto flex w-full max-w-6xl scroll-mt-0 items-center px-5 pt-24 pb-10 sm:px-8 sm:pt-28 sm:pb-14 lg:min-h-svh lg:pt-28 lg:pb-14"
    >
      <div className="landing-enter relative w-full overflow-hidden rounded-3xl border border-primary-700/60 bg-linear-to-br from-primary-950 via-[#0e3f5e] to-primary-900 text-white shadow-2xl shadow-primary-950/20">
        {/* Ambient brand-blue radial depth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -left-24 size-96 rounded-full bg-primary-600/35 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -bottom-32 size-96 rounded-full bg-primary-300/15 blur-3xl"
        />

        <div className="relative z-10 grid lg:grid-cols-[1.06fr_0.94fr]">
          {/* Left side: Split CTA headline, value proposition, and actions */}
          <div className="flex flex-col justify-between p-6 sm:p-9 lg:p-11 xl:p-12">
            <div>
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-primary-300/25 bg-white/[0.08] px-3.5 py-1.5 text-xs font-semibold tracking-wide text-primary-100 uppercase">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full bg-primary-300"
                />
                Layanan Fasilitas Kampus
              </span>

              <h1
                id="landing-cta-heading"
                className="mt-5 max-w-xl text-3xl leading-[1.12] font-bold tracking-tight text-white sm:text-4xl lg:text-[2.65rem]"
              >
                Pinjam peralatan kampus tanpa antre di ruang sarana.
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-primary-100/90 sm:text-lg">
                Ajukan proyektor, laptop, kursi lipat, atau kabel roll dalam
                satu alur. Petugas memverifikasi jadwal, kamu mengambil barang,
                dan bukti serah terima langsung siap dicetak.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/daftar"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-primary-950 shadow-lg shadow-primary-950/20 transition duration-150 ease-out hover:-translate-y-0.5 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:translate-y-0"
                >
                  <span>Daftar dengan email kampus</span>
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/[0.08] px-5 py-3 text-sm font-semibold text-white transition duration-150 ease-out hover:-translate-y-0.5 hover:border-primary-200/60 hover:bg-white/[0.15] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:translate-y-0"
                >
                  <span>Masuk ke akun</span>
                </Link>
              </div>
            </div>

            <div className="mt-7 border-t border-white/12 pt-5">
              <ul className="flex flex-wrap gap-x-5 gap-y-2.5 text-xs text-primary-100/85 sm:text-sm">
                <li className="flex items-center gap-2">
                  <ShieldCheck
                    aria-hidden="true"
                    className="size-4 shrink-0 text-primary-300"
                  />
                  <span>Khusus email @paramadina.ac.id</span>
                </li>
                <li className="flex items-center gap-2">
                  <Clock3
                    aria-hidden="true"
                    className="size-4 shrink-0 text-primary-300"
                  />
                  <span>Status diperbarui real-time</span>
                </li>
                <li className="flex items-center gap-2">
                  <FileCheck2
                    aria-hidden="true"
                    className="size-4 shrink-0 text-primary-300"
                  />
                  <span>Bukti serah terima digital</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Right side: Tag marquee panel + compact 3-step summary */}
          <div className="landing-enter landing-enter-delay flex min-w-0 flex-col justify-between gap-6 border-t border-white/12 bg-primary-950/50 p-6 sm:p-8 lg:border-t-0 lg:border-l lg:border-white/12 lg:p-10">
            <div>
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold tracking-wider text-primary-200 uppercase">
                  Peralatan & Fitur Utama
                </p>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-primary-300/30 bg-primary-800/60 px-3 py-1 text-xs font-semibold text-primary-100">
                  <PackageOpen aria-hidden="true" className="size-3.5" />4
                  Kategori
                </span>
              </div>
              <p className="mt-1.5 text-sm text-primary-100/80">
                Siap diajukan untuk kelas, seminar, dan kegiatan kampus
              </p>
            </div>

            <div
              className="-mx-6 grid gap-3.5 py-2 sm:-mx-8 lg:-mx-10"
              aria-label="Daftar peralatan dan fitur peminjaman"
            >
              {marqueeRows.map((row) => (
                <MarqueeRow
                  key={row.id}
                  direction={row.direction}
                  duration={row.duration}
                  tags={row.tags}
                />
              ))}
            </div>

            <ol className="grid grid-cols-1 gap-2.5 border-t border-white/12 pt-5 sm:grid-cols-3">
              {quickSteps.map(({ step, title, detail, Icon }) => (
                <li
                  key={step}
                  className="rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-3 transition duration-150 hover:border-primary-300/35 hover:bg-white/[0.09]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold tracking-wider text-primary-300">
                      {step}
                    </span>
                    <Icon
                      aria-hidden="true"
                      className="size-4 text-primary-200"
                    />
                  </div>
                  <p className="mt-2 text-sm font-semibold text-white">
                    {title}
                  </p>
                  <p className="mt-0.5 text-xs text-primary-100/80">{detail}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
