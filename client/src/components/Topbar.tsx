
type TopbarProps = {
  month: string;
  onMonthChange: (month: string) => void;
  onRefresh: () => void;
  onGenerate: () => void;
  loading: boolean;
  generating: boolean;
};

export default function Topbar({
  month,
  onMonthChange,
  onRefresh,
  onGenerate,
  loading,
  generating,
}: TopbarProps) {
  return (
    <div className="mb-7 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:flex-row md:items-center md:justify-between">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
          Workforce workspace
        </p>
        <h2 className="mt-1 text-xl font-bold text-slate-900">
          Management overview
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Monitor workforce operations and manage monthly schedules.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <label>
          <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-500">
            Roster month
          </span>
          <input
            type="month"
            value={month}
            onChange={(event) => onMonthChange(event.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </label>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading || generating}
          className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Refresh
        </button>

        <button
          type="button"
          onClick={onGenerate}
          disabled={loading || generating || !month}
          className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {generating ? "Generating..." : "Generate roster"}
        </button>
      </div>
    </div>
  );
}
