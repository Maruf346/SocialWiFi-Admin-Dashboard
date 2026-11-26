import { useEffect, useMemo, useState } from "react";
import { financeApi } from "../../../api/financeApi";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const buildCalendarDays = (monthDate) => {
  const firstDay = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
  const lastDay = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0);
  const cells = [];

  for (let index = 0; index < firstDay.getDay(); index += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= lastDay.getDate(); day += 1) {
    cells.push(day);
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
};

const formatCurrency = (value) => {
  const amount = Number(value || 0);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount >= 1000 ? 0 : 2,
  }).format(amount);
};

const toDateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const formatDisplayDate = (date) =>
  new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(date);

const formatDisplayDateWithYear = (date) =>
  new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);

const FleetPayments = () => {
  const today = new Date();
  const [selectedDate, setSelectedDate] = useState(today);
  const [visibleMonth, setVisibleMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [calendarMode, setCalendarMode] = useState("day");
  const [summary, setSummary] = useState(null);
  const [fleetPlans, setFleetPlans] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPlans, setTotalPlans] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const calendarDays = useMemo(() => buildCalendarDays(visibleMonth), [visibleMonth]);
  const monthSelected = calendarMode === "month";
  const yearSelected = calendarMode === "year";

  const query = useMemo(() => {
    if (yearSelected) {
      return { period: "year", year: visibleMonth.getFullYear(), page };
    }
    if (monthSelected) {
      return {
        period: "month",
        year: visibleMonth.getFullYear(),
        month: visibleMonth.getMonth() + 1,
        page,
      };
    }
    return {
      period: "day",
      date: toDateKey(selectedDate),
      year: selectedDate.getFullYear(),
      month: selectedDate.getMonth() + 1,
      day: selectedDate.getDate(),
      page,
    };
  }, [monthSelected, page, selectedDate, visibleMonth, yearSelected]);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      try {
        setLoading(true);
        setError("");
        const [summaryRes, listRes] = await Promise.all([
          financeApi.getFleetPaymentsSummary(query),
          financeApi.listFleetPayments(query),
        ]);
        if (!isMounted) return;
        setSummary(summaryRes);
        const listItems = Array.isArray(listRes)
          ? listRes
          : Array.isArray(listRes?.results)
            ? listRes.results
            : listRes?.data || [];
        setFleetPlans(listItems);
        setTotalPlans(listRes?.count ?? listItems.length);
      } catch (err) {
        if (!isMounted) return;
        setError(err.message || "Failed to load fleet payments.");
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [query]);

  const monthLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(visibleMonth);

  const periodLabel = yearSelected
    ? `${visibleMonth.getFullYear()}`
    : monthSelected
      ? `${new Intl.DateTimeFormat("en-US", { month: "long" }).format(visibleMonth)} ${visibleMonth.getFullYear()}`
      : formatDisplayDateWithYear(selectedDate);

  const barText = summary?.display_bar_text || `${periodLabel}: ${formatCurrency(summary?.total_amount)}`;
  const yearOptions = Array.from({ length: 12 }, (_, index) => visibleMonth.getFullYear() - 5 + index);

  const isSelectedDay = (day) => {
    if (!day) return false;
    return (
      selectedDate.getFullYear() === visibleMonth.getFullYear() &&
      selectedDate.getMonth() === visibleMonth.getMonth() &&
      selectedDate.getDate() === day
    );
  };

  return (
    <div className="min-h-full bg-white px-2 py-3 text-[#666] md:px-8 md:py-6">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-xl font-normal text-[#999] md:text-2xl">Fleet payments</h1>
      </div>

      {error && (
        <div className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-[440px_minmax(0,1fr)]">
        <div className="w-full max-w-[440px] rounded-[10px] border border-[#d9d9d9] bg-[#f3f3f3] p-0 shadow-sm">
          <div className="mb-1 flex items-center justify-between bg-[#ececec] px-4 py-3 text-[#4a4a4a]">
            <span className="text-[18px] font-medium leading-none">{formatDisplayDate(selectedDate)}</span>
          </div>

          {calendarMode === "day" ? (
            <>
              <div className="mb-3 flex items-center justify-between px-4 pt-2 pb-1">
                <button
                  type="button"
                  onClick={() => setCalendarMode("month")}
                  className="text-left text-[20px] font-medium text-[#333] cursor-pointer"
                >
                  {monthLabel}
                </button>
                <div className="flex items-center gap-2 text-[#666]">
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1))
                    }
                    className="text-[16px] leading-none cursor-pointer"
                  >
                    ▲
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1))
                    }
                    className="text-[16px] leading-none cursor-pointer"
                  >
                    ▼
                  </button>
                </div>
              </div>

              <div className="px-4 pb-4">
                <div className="grid grid-cols-7 gap-1 text-center text-[13px] text-[#666]">
                  {WEEKDAYS.map((day) => (
                    <div key={day} className="pb-2 font-medium">{day}</div>
                  ))}
                  {calendarDays.map((day, index) => (
                    <button
                      key={`${day ?? "empty"}-${index}`}
                      type="button"
                      onClick={() => {
                        if (day) {
                          setSelectedDate(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day));
                          setPage(1);
                        }
                      }}
                      className={`flex h-9 w-9 items-center justify-center rounded-full text-[14px] transition cursor-pointer ${
                        !day ? "invisible" : "text-[#555] hover:bg-[#e0e0e0]"
                      } ${isSelectedDay(day) ? "bg-[#f28d4d] text-white shadow-sm" : ""}`}
                    >
                      {day ?? ""}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : calendarMode === "month" ? (
            <div className="px-4 py-3">
              <div className="mb-4 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setCalendarMode("year")}
                  className="text-[18px] font-medium text-[#333] cursor-pointer"
                >
                  {visibleMonth.getFullYear()}
                </button>
                <div className="flex items-center gap-2 text-[#666]">
                  <button
                    type="button"
                    onClick={() => setVisibleMonth(new Date(visibleMonth.getFullYear() - 1, visibleMonth.getMonth(), 1))}
                    className="text-[16px] leading-none cursor-pointer"
                  >
                    ▲
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibleMonth(new Date(visibleMonth.getFullYear() + 1, visibleMonth.getMonth(), 1))}
                    className="text-[16px] leading-none cursor-pointer"
                  >
                    ▼
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-3 text-center">
                {MONTHS.map((month, index) => (
                  <button
                    key={month}
                    type="button"
                    onClick={() => {
                      setVisibleMonth(new Date(visibleMonth.getFullYear(), index, 1));
                      setCalendarMode("month");
                      setPage(1);
                    }}
                    className={`flex h-12 w-12 items-center justify-center rounded-full text-[16px] transition cursor-pointer ${
                      visibleMonth.getMonth() === index ? "bg-[#f28d4d] text-white" : "text-[#444] hover:bg-[#e8e8e8]"
                    }`}
                  >
                    {month}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="px-4 py-3">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-[18px] font-medium text-[#333]">{visibleMonth.getFullYear()}</span>
                <div className="flex items-center gap-2 text-[#666]">
                  <button
                    type="button"
                    onClick={() => setVisibleMonth(new Date(visibleMonth.getFullYear() - 1, visibleMonth.getMonth(), 1))}
                    className="text-[16px] leading-none cursor-pointer"
                  >
                    ▲
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibleMonth(new Date(visibleMonth.getFullYear() + 1, visibleMonth.getMonth(), 1))}
                    className="text-[16px] leading-none cursor-pointer"
                  >
                    ▼
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-3 text-center">
                {yearOptions.map((year) => (
                  <button
                    key={year}
                    type="button"
                    onClick={() => {
                      setVisibleMonth(new Date(year, visibleMonth.getMonth(), 1));
                      setCalendarMode("year");
                      setPage(1);
                    }}
                    className={`flex h-12 w-12 items-center justify-center rounded-full text-[16px] transition cursor-pointer ${
                      year === visibleMonth.getFullYear() ? "bg-[#f28d4d] text-white" : "text-[#444] hover:bg-[#e8e8e8]"
                    }`}
                  >
                    {year}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex w-full flex-col gap-4 pt-1">
          <div className="w-full rounded-[8px] bg-[#f39f5f] px-4 py-3 text-[14px] font-medium text-white shadow-sm">
            {loading ? "Loading fleet summary..." : barText}
          </div>

          <div className="overflow-hidden rounded-[8px] border border-[#d9d9d9] bg-[#f1f1f1] shadow-sm">
            <div className="border-b border-[#d9d9d9] bg-[#f3f3f3] px-4 py-3 text-[16px] font-semibold uppercase tracking-wide text-[#333]">
              Fleet plans
            </div>

            <div className="max-h-[420px] overflow-y-auto">
              {loading ? (
                <div className="px-4 py-6 text-center text-sm text-[#777]">Loading fleet plans...</div>
              ) : fleetPlans.length === 0 ? (
                <div className="px-4 py-6 text-center text-sm text-[#777]">
                  No fleet payments due in this period.
                </div>
              ) : (
                fleetPlans.map((plan, index) => (
                  <div
                    key={plan.id ?? index}
                    className={`flex w-full items-center justify-between border-b border-[#d9d9d9] px-4 py-3 text-left text-[14px] text-[#333] last:border-b-0 ${
                      index % 2 === 0 ? "bg-[#f8f8f8]" : "bg-[#f3f3f3]"
                    }`}
                  >
                    <div>
                      <span className="font-medium">{plan.company_name}</span>
                      <span className="ml-2 text-xs text-[#666]">({plan.driver_limit} drivers)</span>
                    </div>
                    <span className="font-semibold text-[#151d56]">{plan.formatted_amount}</span>
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[#d9d9d9] bg-[#f3f3f3] px-4 py-3 text-[12px] text-[#666]">
              <span>{`1–${fleetPlans.length} of ${totalPlans} fleet plans`}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="text-[#555] disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <span className="font-semibold text-[#333]">{page}</span>
                <button
                  type="button"
                  disabled={fleetPlans.length < 15}
                  onClick={() => setPage((p) => p + 1)}
                  className="text-[#555] disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FleetPayments;
