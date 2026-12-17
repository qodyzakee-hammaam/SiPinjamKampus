"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { RotateCcw } from "lucide-react";
import { GlideSelect } from "@/components/ui/glide-select";

const MONTHS = [
  { value: "01", label: "Januari" },
  { value: "02", label: "Februari" },
  { value: "03", label: "Maret" },
  { value: "04", label: "April" },
  { value: "05", label: "Mei" },
  { value: "06", label: "Juni" },
  { value: "07", label: "Juli" },
  { value: "08", label: "Agustus" },
  { value: "09", label: "September" },
  { value: "10", label: "Oktober" },
  { value: "11", label: "November" },
  { value: "12", label: "Desember" },
];

interface CatalogMonthFilterProps {
  selectedMonth: string; // YYYY-MM
  currentMonth: string; // YYYY-MM (WIB)
}

export function CatalogMonthFilter({
  selectedMonth,
  currentMonth,
}: CatalogMonthFilterProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [selectedYearStr, selectedMonthNum] = selectedMonth.split("-");
  const selectedYear = Number(selectedYearStr);
  const currentYear = Number(currentMonth.slice(0, 4));

  const yearSet = new Set<number>([selectedYear]);
  for (let year = currentYear - 1; year <= currentYear + 5; year += 1) {
    yearSet.add(year);
  }
  const years = [...yearSet].sort((a, b) => a - b);

  function navigateTo(nextYear: number, nextMonthNum: string) {
    const target = `${String(nextYear).padStart(4, "0")}-${nextMonthNum}`;
    startTransition(() => {
      router.push(`?month=${target}`, { scroll: false });
    });
  }

  return (
    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
      <div className="grid gap-1 text-xs font-medium text-slate-600 sm:flex sm:items-center sm:gap-2">
        <label htmlFor="calendar-month" className="sm:sr-only">
          Bulan
        </label>
        <GlideSelect
          id="calendar-month"
          ariaLabel="Pilih bulan kalender"
          disabled={isPending}
          value={selectedMonthNum}
          onChange={(nextMonth) => navigateTo(selectedYear, nextMonth)}
          options={MONTHS}
          showTags={false}
          className="sm:w-40"
        />
      </div>

      <div className="grid gap-1 text-xs font-medium text-slate-600 sm:flex sm:items-center sm:gap-2">
        <label htmlFor="calendar-year" className="sm:sr-only">
          Tahun
        </label>
        <GlideSelect
          id="calendar-year"
          ariaLabel="Pilih tahun kalender"
          disabled={isPending}
          value={String(selectedYear)}
          onChange={(nextYear) =>
            navigateTo(Number(nextYear), selectedMonthNum)
          }
          options={years.map((year) => ({
            value: String(year),
            label: String(year),
          }))}
          showTags={false}
          className="sm:w-28"
        />
      </div>

      {selectedMonth !== currentMonth ? (
        <button
          type="button"
          disabled={isPending}
          onClick={() => navigateTo(currentYear, currentMonth.slice(5, 7))}
          className="btn btn-outline btn-sm col-span-2 sm:col-span-1"
        >
          <RotateCcw aria-hidden="true" className="size-3.5" />
          <span>Bulan ini</span>
        </button>
      ) : null}
    </div>
  );
}
