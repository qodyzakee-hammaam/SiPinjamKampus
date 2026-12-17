"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  AlertTriangle,
  CalendarRange,
  Clock,
  ScrollText,
  Trash2,
} from "lucide-react";
import { GlideSelect } from "@/components/ui/glide-select";
import { notifyRealtimeMutation } from "@/lib/realtime-client";
import { pruneAuditLogsAction } from "@/server/actions/master-data";

export interface AuditLogItem {
  id: string;
  actorId: string | null;
  action: string;
  entity: string;
  entityId: string;
  createdAt: string;
}

const PRESET_DAYS = [
  { value: "7", label: "Lebih lama dari 7 hari" },
  { value: "30", label: "Lebih lama dari 30 hari" },
  { value: "90", label: "Lebih lama dari 90 hari" },
  { value: "180", label: "Lebih lama dari 180 hari" },
  { value: "365", label: "Lebih lama dari 1 tahun (365 hari)" },
  { value: "custom", label: "Jumlah hari khusus…" },
] as const;

const fieldClassName =
  "mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-primary-700 focus:outline-2 focus:outline-primary-700";

export function AuditLogManagement({
  auditLogs,
}: {
  auditLogs: AuditLogItem[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [mode, setMode] = useState<"older_than_days" | "date_range">(
    "older_than_days",
  );
  const [preset, setPreset] = useState<string>("30");
  const [customDays, setCustomDays] = useState<string>("14");
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const effectiveDays =
    preset === "custom" ? Number(customDays) : Number(preset);

  function buildSummary(): string {
    if (mode === "older_than_days") {
      return `lebih lama dari ${effectiveDays} hari`;
    }
    return `pada rentang ${fromDate} s.d. ${toDate} (WIB)`;
  }

  function requestConfirmation(event: React.FormEvent) {
    event.preventDefault();
    setFeedback(null);

    if (mode === "older_than_days") {
      if (
        !Number.isInteger(effectiveDays) ||
        effectiveDays < 1 ||
        effectiveDays > 3650
      ) {
        setFeedback({
          type: "error",
          text: "Masukkan jumlah hari antara 1 hingga 3.650.",
        });
        return;
      }
    } else {
      if (!fromDate || !toDate) {
        setFeedback({
          type: "error",
          text: "Tanggal awal dan tanggal akhir wajib diisi.",
        });
        return;
      }
      if (fromDate > toDate) {
        setFeedback({
          type: "error",
          text: "Tanggal akhir harus sama atau setelah tanggal awal.",
        });
        return;
      }
    }

    setConfirmOpen(true);
  }

  function executePrune() {
    setFeedback(null);
    const payload =
      mode === "older_than_days"
        ? { mode, days: effectiveDays }
        : { mode, from: fromDate, to: toDate };

    startTransition(async () => {
      const result = await pruneAuditLogsAction(payload);
      setConfirmOpen(false);
      if (!result.ok) {
        setFeedback({ type: "error", text: result.error.message });
        return;
      }
      if (result.data.deletedCount === 0) {
        setFeedback({
          type: "success",
          text: "Tidak ada log audit yang ditemukan pada jangka waktu tersebut.",
        });
        return;
      }
      setFeedback({
        type: "success",
        text: `Berhasil menghapus ${result.data.deletedCount} log audit (${buildSummary()}).`,
      });
      notifyRealtimeMutation(["admin"]);
      router.refresh();
    });
  }

  return (
    <div className="grid gap-5">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">
          Log Audit Terbaru
        </h2>
        <p className="text-sm text-slate-600">
          Pantau catatan aktivitas sistem dan bersihkan log audit berdasarkan
          jangka waktu tertentu.
        </p>
      </div>

      <section
        aria-labelledby="prune-audit-heading"
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3
              id="prune-audit-heading"
              className="text-base font-semibold text-slate-900"
            >
              Bersihkan Log Audit
            </h3>
            <p className="mt-0.5 text-sm text-slate-600">
              Pilih retensi berdasarkan usia log atau rentang tanggal tertentu
              (WIB). Aktivitas pembersihan tetap dicatat satu entri pada log
              audit.
            </p>
          </div>
        </div>

        <div
          role="group"
          aria-label="Mode penghapusan log audit"
          className="mt-4 inline-flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1"
        >
          <button
            type="button"
            aria-pressed={mode === "older_than_days"}
            onClick={() => {
              setMode("older_than_days");
              setConfirmOpen(false);
              setFeedback(null);
            }}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === "older_than_days"
                ? "bg-primary-800 text-white shadow-xs"
                : "text-slate-700 hover:bg-white hover:text-slate-900"
            }`}
          >
            <Clock aria-hidden="true" className="size-3.5" />
            <span>Berdasarkan usia (hari)</span>
          </button>
          <button
            type="button"
            aria-pressed={mode === "date_range"}
            onClick={() => {
              setMode("date_range");
              setConfirmOpen(false);
              setFeedback(null);
            }}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === "date_range"
                ? "bg-primary-800 text-white shadow-xs"
                : "text-slate-700 hover:bg-white hover:text-slate-900"
            }`}
          >
            <CalendarRange aria-hidden="true" className="size-3.5" />
            <span>Rentang tanggal (WIB)</span>
          </button>
        </div>

        <form
          onSubmit={requestConfirmation}
          className="mt-4 flex flex-wrap items-end gap-3"
          noValidate
        >
          {mode === "older_than_days" ? (
            <>
              <div className="min-w-56 flex-1 sm:max-w-xs">
                <label
                  htmlFor="audit-retention-preset"
                  className="block text-sm font-medium text-slate-900"
                >
                  Jangka waktu retensi
                </label>
                <GlideSelect
                  id="audit-retention-preset"
                  ariaLabel="Jangka waktu retensi"
                  value={preset}
                  onChange={(nextValue) => {
                    setPreset(nextValue);
                    setConfirmOpen(false);
                  }}
                  showTags={false}
                  className="mt-1"
                  options={PRESET_DAYS.map((option) => ({
                    value: option.value,
                    label: option.label,
                  }))}
                />
              </div>
              {preset === "custom" ? (
                <div className="w-36">
                  <label
                    htmlFor="audit-retention-custom-days"
                    className="block text-sm font-medium text-slate-900"
                  >
                    Jumlah hari
                  </label>
                  <input
                    id="audit-retention-custom-days"
                    type="number"
                    min={1}
                    max={3650}
                    value={customDays}
                    onChange={(event) => {
                      setCustomDays(event.target.value);
                      setConfirmOpen(false);
                    }}
                    className={fieldClassName}
                  />
                </div>
              ) : null}
            </>
          ) : (
            <>
              <div className="w-full sm:w-44">
                <label
                  htmlFor="audit-from-date"
                  className="block text-sm font-medium text-slate-900"
                >
                  Tanggal awal (WIB)
                </label>
                <input
                  id="audit-from-date"
                  type="date"
                  value={fromDate}
                  onChange={(event) => {
                    setFromDate(event.target.value);
                    setConfirmOpen(false);
                  }}
                  className={fieldClassName}
                />
              </div>
              <div className="w-full sm:w-44">
                <label
                  htmlFor="audit-to-date"
                  className="block text-sm font-medium text-slate-900"
                >
                  Tanggal akhir (WIB)
                </label>
                <input
                  id="audit-to-date"
                  type="date"
                  min={fromDate || undefined}
                  value={toDate}
                  onChange={(event) => {
                    setToDate(event.target.value);
                    setConfirmOpen(false);
                  }}
                  className={fieldClassName}
                />
              </div>
            </>
          )}

          <button type="submit" disabled={isPending} className="btn btn-danger">
            <Trash2 aria-hidden="true" className="size-4" />
            <span>Hapus Log Audit</span>
          </button>
        </form>

        {confirmOpen ? (
          <div
            role="alert"
            className="mt-4 flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50/80 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5 text-sm text-red-900">
              <AlertTriangle
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-red-700"
              />
              <p>
                Hapus seluruh log audit{" "}
                <span className="font-semibold">{buildSummary()}</span>?
                Tindakan ini tidak dapat dibatalkan.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                disabled={isPending}
                onClick={executePrune}
                className="btn btn-sm border border-red-700 bg-red-700 text-white hover:bg-red-800"
              >
                {isPending ? "Menghapus…" : "Ya, Hapus Log"}
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() => setConfirmOpen(false)}
                className="btn btn-outline btn-sm"
              >
                Batal
              </button>
            </div>
          </div>
        ) : null}
      </section>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`rounded-lg border px-4 py-3 text-sm font-medium ${
            feedback.type === "error"
              ? "border-red-200 bg-red-50 text-red-800"
              : "border-primary-200 bg-primary-50 text-primary-900"
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {auditLogs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <ScrollText
            aria-hidden="true"
            className="mx-auto size-9 text-slate-400"
          />
          <p className="mt-2 text-sm font-medium text-slate-800">
            Belum ada catatan log audit.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold tracking-wide text-slate-600 uppercase">
              <tr>
                <th scope="col" className="px-4 py-3.5 whitespace-nowrap">
                  Waktu (WIB)
                </th>
                <th scope="col" className="px-4 py-3.5 whitespace-nowrap">
                  Aksi
                </th>
                <th scope="col" className="px-4 py-3.5 whitespace-nowrap">
                  Entitas
                </th>
                <th scope="col" className="px-4 py-3.5 whitespace-nowrap">
                  ID Objek
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <tr key={log.id} className="align-middle hover:bg-slate-50/70">
                  <td className="px-4 py-3 whitespace-nowrap text-slate-700 tabular-nums">
                    {log.createdAt}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-700">
                    {log.entity}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">
                    {log.entityId}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
