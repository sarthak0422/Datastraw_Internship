
import { useCallback, useEffect, useMemo, useState } from "react";
import api from "./services/api";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";

type ApiListResponse = {
  success: boolean;
  count?: number;
  data?: any[];
};

type RosterResponse = {
  success: boolean;
  data?: {
    roster?: {
      _id: string;
      month: string;
      state: string;
      generatedAt?: string;
    };
    summary?: {
      assignmentCount?: number;
      primaryCount?: number;
      backupCount?: number;
    };
    assignments?: any[];
  };
};

type ValidationResponse = {
  success: boolean;
  data?: {
    summary?: {
      totalAssignments?: number;
      totalGaps?: number;
      totalUnfilledSlots?: number;
      totalConflicts?: number;
      weeklyOffOverrides?: number;
      isValid?: boolean;
    };
    gaps?: any[];
    conflicts?: any[];
    weeklyOffOverrides?: any[];
  };
};

type CalendarDay = {
  date: string;
  dayNumber: number;
  assignments: any[];
} | null;

type ViewMode = "calendar" | "employees";

const INITIAL_MONTH = "2027-01";

const RESOURCE_ENDPOINTS = [
  { key: "employees", endpoint: "/employees" },
  { key: "pods", endpoint: "/pods" },
  { key: "brands", endpoint: "/brands" },
  { key: "processes", endpoint: "/processes" },
  { key: "assignments", endpoint: "/assignments" },
  { key: "holidays", endpoint: "/holidays" },
  { key: "leaves", endpoint: "/leaves" },
] as const;

const formatDate = (value?: string) => {
  if (!value) return "—";

  const date = String(value).slice(0, 10);

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (value?: string) => {
  if (!value) return "Not generated";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not generated";

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const getErrorMessage = (error: any) =>
  error?.response?.data?.message ||
  error?.message ||
  "Something went wrong. Please try again.";

const getDateKey = (value: any) => {
  if (!value) return "";
  return String(value).slice(0, 10);
};

const getEmployeeName = (assignment: any) =>
  assignment?.employee?.name ||
  assignment?.employee?.fullName ||
  "Unknown employee";

const getProcessName = (assignment: any) =>
  assignment?.process?.name || "Unknown process";

const getShiftLabel = (assignment: any) => {
  const start = assignment?.shift?.start;
  const end = assignment?.shift?.end;

  if (start && end) return `${start} – ${end}`;

  return assignment?.shift?.name || "Shift not specified";
};

function App() {
  const [month, setMonth] = useState(INITIAL_MONTH);

  const [apiStatus, setApiStatus] = useState("Checking");
  const [databaseStatus, setDatabaseStatus] = useState("Checking");

  const [counts, setCounts] = useState({
    employees: 0,
    pods: 0,
    brands: 0,
    processes: 0,
    assignments: 0,
    holidays: 0,
    leaves: 0,
  });

  const [roster, setRoster] = useState<RosterResponse["data"] | null>(null);

  const [validation, setValidation] = useState<
    ValidationResponse["data"] | null
  >(null);

  const [viewMode, setViewMode] = useState<ViewMode>("calendar");

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [activeSection, setActiveSection] = useState("#overview");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotice("");

    try {
      const healthResponse = await api.get("/health");

      if (healthResponse.data?.success) {
        setApiStatus("Connected");
        setDatabaseStatus("Connected through backend");
      } else {
        setApiStatus("Unavailable");
        setDatabaseStatus("Unable to verify");
      }

      const results = await Promise.all(
        RESOURCE_ENDPOINTS.map(async (resource) => {
          const response = await api.get<ApiListResponse>(resource.endpoint);

          return {
            key: resource.key,
            count: response.data.count ?? response.data.data?.length ?? 0,
          };
        }),
      );

      setCounts((previous) => {
        const next = { ...previous };

        results.forEach((result) => {
          next[result.key] = result.count;
        });

        return next;
      });

      const rosterResult = await api
        .get<RosterResponse>(`/rosters/${month}`)
        .catch((requestError) => {
          if (requestError.response?.status === 404) {
            return null;
          }

          throw requestError;
        });

      if (!rosterResult) {
        setRoster(null);
        setValidation(null);
        setNotice(`No roster has been generated for ${month} yet.`);
      } else {
        setRoster(rosterResult.data.data ?? null);

        try {
          const validationResult = await api.get<ValidationResponse>(
            `/rosters/${month}/validation`,
          );

          setValidation(validationResult.data.data ?? null);
        } catch (validationError) {
          console.error("Roster validation error:", validationError);
          setValidation(null);
        }
      }
    } catch (requestError) {
      console.error("Dashboard loading error:", requestError);
      setError(getErrorMessage(requestError));
      setApiStatus("Connection issue");
      setDatabaseStatus("Unable to verify");
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    const sections = [
      "overview",
      "monthly-roster",
      "staffing-gaps",
      "conflicts",
    ];

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) =>
              b.intersectionRatio - a.intersectionRatio,
          )[0];

        if (visible) {
          setActiveSection(`#${visible.target.id}`);
        }
      },
      {
        rootMargin: "-15% 0px -65% 0px",
        threshold: [0, 0.25, 0.5, 1],
      },
    );

    sections.forEach((id) => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });

    return () => observer.disconnect();
  }, [roster, validation]);

  const handleGenerate = async () => {
    if (!month) {
      setError("Please select a month.");
      return;
    }

    setGenerating(true);
    setError("");
    setNotice("");

    try {
      const response = await api.post("/rosters/generate", {
        month,
      });

      setNotice(response.data?.message || `Roster generated for ${month}.`);

      await loadDashboard();
    } catch (requestError) {
      console.error("Roster generation error:", requestError);
      setError(getErrorMessage(requestError));
    } finally {
      setGenerating(false);
    }
  };

  const assignments = roster?.assignments ?? [];
  const gaps = validation?.gaps ?? [];
  const conflicts = validation?.conflicts ?? [];
  const weeklyOffOverrides = validation?.weeklyOffOverrides ?? [];
  const validationSummary = validation?.summary;

  // Group staffing gaps by process.
  const gapsByCategory = useMemo(() => {
    const grouped = new Map<
      string,
      {
        processName: string;
        totalUnfilled: number;
        affectedDays: Set<string>;
      }
    >();

    gaps.forEach((gap: any) => {
      const processName =
        gap.processName ||
        gap.process?.name ||
        gap.category ||
        "Uncategorized";

      if (!grouped.has(processName)) {
        grouped.set(processName, {
          processName,
          totalUnfilled: 0,
          affectedDays: new Set<string>(),
        });
      }

      const item = grouped.get(processName)!;

      const unfilled =
        gap.unfilledSlots ??
        gap.missingSlots ??
        Math.max(
          0,
          Number(gap.required ?? 0) -
            Number(gap.assigned ?? gap.assignedCount ?? 0),
        );

      item.totalUnfilled += Number(unfilled) || 0;

      const date = getDateKey(gap.date);

      if (date) {
        item.affectedDays.add(date);
      }
    });

    return Array.from(grouped.values()).sort(
      (a, b) => b.totalUnfilled - a.totalUnfilled,
    );
  }, [gaps]);

  // Create the Monday-first monthly calendar.
  const calendarDays = useMemo<CalendarDay[]>(() => {
    if (!month) return [];

    const [year, monthNumber] = month.split("-").map(Number);

    if (!year || !monthNumber || monthNumber < 1 || monthNumber > 12) {
      return [];
    }

    const firstDay = new Date(year, monthNumber - 1, 1);
    const daysInMonth = new Date(year, monthNumber, 0).getDate();
    const startingOffset = (firstDay.getDay() + 6) % 7;

    const days: CalendarDay[] = [];

    for (let i = 0; i < startingOffset; i++) {
      days.push(null);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = `${month}-${String(day).padStart(2, "0")}`;

      days.push({
        date,
        dayNumber: day,
        assignments: assignments.filter(
          (assignment: any) => getDateKey(assignment.date) === date,
        ),
      });
    }

    while (days.length % 7 !== 0) {
      days.push(null);
    }

    return days;
  }, [month, assignments]);

  const calendarMonthLabel = useMemo(() => {
    const [year, monthNumber] = month.split("-").map(Number);

    if (!year || !monthNumber) return "";

    return new Date(year, monthNumber - 1, 1).toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
    });
  }, [month]);

  // Build employee rows for the employee-oriented roster view.
  const employeeRows = useMemo(() => {
    const employeeMap = new Map<string, any>();

    assignments.forEach((assignment: any) => {
      const employee = assignment.employee;

      if (!employee) return;

      const employeeId = String(employee._id || employee.id || "");

      if (!employeeId) return;

      if (!employeeMap.has(employeeId)) {
        employeeMap.set(employeeId, {
          id: employeeId,
          name: getEmployeeName(assignment),
          pod: employee.pod?.name || employee.podName || "—",
          assignments: [],
        });
      }

      employeeMap.get(employeeId).assignments.push(assignment);
    });

    return Array.from(employeeMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }, [assignments]);

  const daysInSelectedMonth = useMemo(() => {
    const [year, monthNumber] = month.split("-").map(Number);

    if (!year || !monthNumber) return 0;

    return new Date(year, monthNumber, 0).getDate();
  }, [month]);

  const statCards = [
    {
      label: "Employees",
      value: counts.employees,
      detail: "Registered employees",
      color: "text-blue-600",
    },
    {
      label: "Pods",
      value: counts.pods,
      detail: "Operational teams",
      color: "text-violet-600",
    },
    {
      label: "Brands",
      value: counts.brands,
      detail: "Managed brands",
      color: "text-indigo-600",
    },
    {
      label: "Processes",
      value: counts.processes,
      detail: "Configured processes",
      color: "text-cyan-600",
    },
    {
      label: "Assignments",
      value: counts.assignments,
      detail: "Employee-process links",
      color: "text-emerald-600",
    },
    {
      label: "Holidays",
      value: counts.holidays,
      detail: "Public holidays",
      color: "text-amber-600",
    },
    {
      label: "Leave records",
      value: counts.leaves,
      detail: "Planned leave and comp-off",
      color: "text-rose-600",
    },
  ];

  const coveragePercentage =
    validationSummary?.totalAssignments !== undefined
      ? (
          (validationSummary.totalAssignments /
            Math.max(
              1,
              validationSummary.totalAssignments +
                (validationSummary.totalUnfilledSlots ?? 0),
            )) *
          100
        ).toFixed(1)
      : null;

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar activeSection={activeSection} />

      <div className="min-w-0 flex-1">
        {/* Connection status header */}
        <header className="border-b border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 lg:px-8">
            <div>
              <p className="text-sm font-semibold text-slate-800">
                Smart Roster Management System
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                Plan · Allocate · Operate
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-2 rounded-full border border-slate-200 px-3 py-2">
                <span
                  className={`h-2 w-2 rounded-full ${
                    apiStatus === "Connected"
                      ? "bg-emerald-500"
                      : "bg-amber-500"
                  }`}
                />
                <span className="text-slate-600">API: {apiStatus}</span>
              </div>

              <div className="flex items-center gap-2 rounded-full border border-slate-200 px-3 py-2">
                <span
                  className={`h-2 w-2 rounded-full ${
                    databaseStatus.startsWith("Connected")
                      ? "bg-emerald-500"
                      : "bg-amber-500"
                  }`}
                />
                <span className="text-slate-600">
                  Database: {databaseStatus}
                </span>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1600px] px-5 py-7 lg:px-8">
          <Topbar
            month={month}
            onMonthChange={setMonth}
            onRefresh={loadDashboard}
            onGenerate={handleGenerate}
            loading={loading}
            generating={generating}
          />

          {/* Errors and notices */}
          {error && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <strong className="font-semibold">Error: </strong>
              {error}
            </div>
          )}

          {notice && (
            <div className="mb-5 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
              {notice}
            </div>
          )}

          {/* System overview */}
          <section id="overview" className="mb-8 scroll-mt-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                  Management overview
                </p>
                <h2 className="mt-1 text-lg font-bold">System overview</h2>
              </div>

              {loading && (
                <span className="text-xs text-slate-500">
                  Loading data...
                </span>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {statCards.map((card) => (
                <div
                  key={card.label}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <p className="text-sm font-medium text-slate-500">
                    {card.label}
                  </p>

                  <p
                    className={`mt-2 text-3xl font-bold tabular-nums ${card.color}`}
                  >
                    {loading ? "—" : card.value}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">{card.detail}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Roster summary and validation */}
          <section className="mb-8 grid gap-5 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">Monthly roster</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Schedule status for {month}
                  </p>
                </div>

                {roster && (
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                    {roster.roster?.state ?? "DRAFT"}
                  </span>
                )}
              </div>

              {!roster ? (
                <div className="mt-6 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center">
                  <p className="font-semibold text-slate-700">
                    No roster generated
                  </p>
                  <p className="mt-2 text-sm text-slate-500">
                    Select a month and generate a roster to see assignments and
                    staffing coverage here.
                  </p>
                </div>
              ) : (
                <>
                  <div className="mt-6 grid gap-4 sm:grid-cols-3">
                    <div className="rounded-lg bg-slate-50 p-4">
                      <p className="text-xs font-medium text-slate-500">
                        Saved assignments
                      </p>
                      <p className="mt-1 text-2xl font-bold">
                        {roster.summary?.assignmentCount ?? assignments.length}
                      </p>
                    </div>

                    <div className="rounded-lg bg-slate-50 p-4">
                      <p className="text-xs font-medium text-slate-500">
                        Primary assignments
                      </p>
                      <p className="mt-1 text-2xl font-bold">
                        {roster.summary?.primaryCount ?? 0}
                      </p>
                    </div>

                    <div className="rounded-lg bg-slate-50 p-4">
                      <p className="text-xs font-medium text-slate-500">
                        Backup assignments
                      </p>
                      <p className="mt-1 text-2xl font-bold">
                        {roster.summary?.backupCount ?? 0}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5">
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-600">
                        Staffing coverage
                      </span>
                      <span className="font-bold tabular-nums">
                        {coveragePercentage !== null
                          ? `${coveragePercentage}%`
                          : "—"}
                      </span>
                    </div>

                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-blue-600 transition-all"
                        style={{
                          width: `${Math.min(
                            100,
                            Number(coveragePercentage ?? 0),
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  <p className="mt-4 text-xs text-slate-400">
                    Last generated: {formatDateTime(roster.roster?.generatedAt)}
                  </p>
                </>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-bold">Validation summary</h2>
              <p className="mt-1 text-sm text-slate-500">
                Checks performed on the saved roster
              </p>

              {!validation ? (
                <p className="mt-6 text-sm text-slate-500">
                  Generate a roster to view validation results.
                </p>
              ) : (
                <div className="mt-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600">
                      Staffing gaps
                    </span>
                    <span className="font-bold tabular-nums">
                      {validationSummary?.totalGaps ?? gaps.length}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600">
                      Unfilled slots
                    </span>
                    <span className="font-bold tabular-nums">
                      {validationSummary?.totalUnfilledSlots ?? 0}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600">Conflicts</span>
                    <span className="font-bold tabular-nums">
                      {validationSummary?.totalConflicts ?? conflicts.length}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600">
                      Weekly-off overrides
                    </span>
                    <span className="font-bold tabular-nums">
                      {validationSummary?.weeklyOffOverrides ??
                        weeklyOffOverrides.length}
                    </span>
                  </div>

                  <div
                    className={`rounded-lg p-3 text-sm font-semibold ${
                      validationSummary?.isValid
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    {validationSummary?.isValid
                      ? "No gaps or conflicts detected"
                      : "Review the reported gaps and conflicts"}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Roster views */}
          {roster && (
            <>
              <section
                id="monthly-roster"
                className="mb-8 scroll-mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold">Roster Schedule</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      {calendarMonthLabel} · Daily employee assignments
                    </p>
                  </div>

                  <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-1">
                    <button
                      type="button"
                      onClick={() => setViewMode("calendar")}
                      className={`rounded-md px-3 py-2 text-xs font-semibold ${
                        viewMode === "calendar"
                          ? "bg-white text-blue-700 shadow-sm"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      Calendar
                    </button>

                    <button
                      type="button"
                      onClick={() => setViewMode("employees")}
                      className={`rounded-md px-3 py-2 text-xs font-semibold ${
                        viewMode === "employees"
                          ? "bg-white text-blue-700 shadow-sm"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      Employee Grid
                    </button>
                  </div>
                </div>

                <div className="mb-4 flex flex-wrap gap-4 text-xs font-medium">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                    Primary
                  </span>

                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-violet-500" />
                    Backup
                  </span>

                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    Staffing gap
                  </span>
                </div>

                {!assignments.length ? (
                  <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center">
                    <p className="font-semibold text-slate-700">
                      No assignments available
                    </p>
                    <p className="mt-2 text-sm text-slate-500">
                      Generate a roster to populate this schedule.
                    </p>
                  </div>
                ) : viewMode === "calendar" ? (
                  <div className="overflow-x-auto">
                    <div className="min-w-[700px]">
                      <div className="grid grid-cols-7 border-b border-slate-200">
                        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
                          (day) => (
                            <div
                              key={day}
                              className="px-1 py-2 text-center text-[11px] font-bold uppercase tracking-wide text-slate-500"
                            >
                              {day}
                            </div>
                          ),
                        )}
                      </div>

                      <div className="grid grid-cols-7">
                        {calendarDays.map((day, index) => (
                          <div
                            key={day?.date ?? `empty-${index}`}
                            className={`min-h-[105px] border-b border-r border-slate-100 p-1.5 ${
                              !day ? "bg-slate-50/70" : "bg-white"
                            }`}
                          >
                            {day && (
                              <>
                                <div className="mb-1.5 flex items-center justify-between">
                                  <span className="text-xs font-semibold text-slate-700">
                                    {day.dayNumber}
                                  </span>

                                  {day.assignments.length > 0 && (
                                    <span className="rounded-full bg-blue-50 px-1.5 py-0.5 text-[9px] font-semibold text-blue-700">
                                      {day.assignments.length}
                                    </span>
                                  )}
                                </div>

                                <div className="space-y-1">
                                  {day.assignments
                                    .slice(0, 2)
                                    .map((item: any, itemIndex: number) => (
                                      <div
                                        key={
                                          item._id ??
                                          `${day.date}-${itemIndex}`
                                        }
                                        title={`${getProcessName(
                                          item,
                                        )} · ${getEmployeeName(
                                          item,
                                        )} · ${getShiftLabel(item)}`}
                                        className={`rounded border-l-[3px] px-1.5 py-1 ${
                                          item.assignmentType === "PRIMARY"
                                            ? "border-blue-500 bg-blue-50"
                                            : "border-violet-500 bg-violet-50"
                                        }`}
                                      >
                                        <p className="truncate text-[10px] font-bold text-slate-800">
                                          {getProcessName(item)}
                                        </p>

                                        <p className="truncate text-[10px] text-slate-700">
                                          {getEmployeeName(item)}
                                        </p>

                                        <p className="truncate text-[9px] text-slate-500">
                                          {getShiftLabel(item)}
                                        </p>
                                      </div>
                                    ))}

                                  {day.assignments.length > 2 && (
                                    <p className="px-1 text-[10px] font-semibold text-slate-500">
                                      +{day.assignments.length - 2} more
                                    </p>
                                  )}

                                  {day.assignments.length === 0 && (
                                    <p className="pt-3 text-center text-[10px] text-slate-300">
                                      —
                                    </p>
                                  )}
                                </div>
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[850px] border-collapse text-left">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50">
                          <th className="sticky left-0 z-10 min-w-[170px] bg-slate-50 px-3 py-3 text-xs font-bold uppercase text-slate-500">
                            Employee
                          </th>

                          <th className="min-w-[110px] px-3 py-3 text-xs font-bold uppercase text-slate-500">
                            Pod
                          </th>

                          {Array.from(
                            { length: daysInSelectedMonth },
                            (_, index) => index + 1,
                          ).map((day) => (
                            <th
                              key={day}
                              className="min-w-[42px] px-1 py-3 text-center text-[10px] font-semibold text-slate-500"
                            >
                              {day}
                            </th>
                          ))}
                        </tr>
                      </thead>

                      <tbody>
                        {employeeRows.map((employee) => (
                          <tr
                            key={employee.id}
                            className="border-b border-slate-100 hover:bg-slate-50"
                          >
                            <td className="sticky left-0 z-10 bg-white px-3 py-3">
                              <p className="text-xs font-semibold text-slate-800">
                                {employee.name}
                              </p>
                            </td>

                            <td className="px-3 py-3 text-xs text-slate-500">
                              {employee.pod}
                            </td>

                            {Array.from(
                              { length: daysInSelectedMonth },
                              (_, index) => index + 1,
                            ).map((day) => {
                              const date = `${month}-${String(day).padStart(
                                2,
                                "0",
                              )}`;

                              const dayAssignments =
                                employee.assignments.filter(
                                  (assignment: any) =>
                                    getDateKey(assignment.date) === date,
                                );

                              return (
                                <td
                                  key={day}
                                  className="px-1 py-2 text-center"
                                >
                                  {dayAssignments.length > 0 ? (
                                    <div
                                      title={dayAssignments
                                        .map(
                                          (assignment: any) =>
                                            `${getProcessName(
                                              assignment,
                                            )} · ${getShiftLabel(assignment)}`,
                                        )
                                        .join("\n")}
                                      className={`mx-auto flex h-7 w-7 items-center justify-center rounded text-[9px] font-bold ${
                                        dayAssignments.some(
                                          (assignment: any) =>
                                            assignment.assignmentType ===
                                            "PRIMARY",
                                        )
                                          ? "bg-blue-100 text-blue-700"
                                          : "bg-violet-100 text-violet-700"
                                      }`}
                                    >
                                      {dayAssignments.length}
                                    </div>
                                  ) : (
                                    <span className="text-[10px] text-slate-200">
                                      —
                                    </span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <p className="mt-3 text-xs text-slate-400">
                      Numbers indicate assignments for that employee on that
                      date. Hover over a cell to inspect process and shift
                      details.
                    </p>
                  </div>
                )}
              </section>

              {/* Staffing gaps and conflicts */}
              <section className="mb-8 grid gap-5 lg:grid-cols-2">
                <div
                  id="staffing-gaps"
                  className="scroll-mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold">Staffing gaps</h2>
                      <p className="mt-1 text-sm text-slate-500">
                        Unfilled positions grouped by process
                      </p>
                    </div>

                    <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                      {gapsByCategory.length} categories
                    </span>
                  </div>

                  {gapsByCategory.length === 0 ? (
                    <p className="mt-5 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
                      No staffing gaps reported.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-2">
                      {gapsByCategory.map((category) => (
                        <div
                          key={category.processName}
                          className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50 p-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-800">
                              {category.processName}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              {category.affectedDays.size} affected days
                            </p>
                          </div>

                          <div className="shrink-0 text-right">
                            <p className="text-lg font-bold text-amber-700">
                              {category.totalUnfilled}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              unfilled slots
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div
                  id="conflicts"
                  className="scroll-mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <h2 className="text-lg font-bold">Conflicts</h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Availability and scheduling issues
                  </p>

                  {conflicts.length === 0 ? (
                    <p className="mt-5 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
                      No conflicts reported.
                    </p>
                  ) : (
                    <div className="mt-4 max-h-[350px] space-y-3 overflow-y-auto">
                      {conflicts.map((conflict: any, index: number) => (
                        <div
                          key={`${conflict.type}-${conflict.date}-${index}`}
                          className="rounded-lg border border-red-200 bg-red-50 p-3"
                        >
                          <p className="font-semibold text-red-800">
                            {String(
                              conflict.type || "Scheduling conflict",
                            ).replaceAll("_", " ")}
                          </p>

                          <p className="mt-1 text-xs text-slate-600">
                            {formatDate(conflict.date)} ·{" "}
                            {conflict.employeeName ?? ""}
                          </p>

                          <p className="mt-1 text-sm text-slate-700">
                            {conflict.message ?? "Review this assignment."}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* Weekly-off overrides */}
              <section className="mb-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-lg font-bold">Weekly-off overrides</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Employees assigned on their preferred weekly-off day
                </p>

                {weeklyOffOverrides.length === 0 ? (
                  <p className="mt-5 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
                    No weekly-off overrides reported.
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[500px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                          <th className="px-3 py-3">Employee</th>
                          <th className="px-3 py-3">Date</th>
                          <th className="px-3 py-3">Process</th>
                          <th className="px-3 py-3">Reason</th>
                        </tr>
                      </thead>

                      <tbody>
                        {weeklyOffOverrides.map(
                          (item: any, index: number) => (
                            <tr
                              key={item._id ?? index}
                              className="border-b border-slate-100"
                            >
                              <td className="px-3 py-3 font-medium">
                                {item.employeeName ??
                                  item.employee?.name ??
                                  "Unknown employee"}
                              </td>
                              <td className="px-3 py-3 text-slate-600">
                                {formatDate(item.date)}
                              </td>
                              <td className="px-3 py-3 text-slate-600">
                                {item.processName ??
                                  item.process?.name ??
                                  "—"}
                              </td>
                              <td className="px-3 py-3 text-slate-600">
                                {item.reason ?? "Preferred weekly-off override"}
                              </td>
                            </tr>
                          ),
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-400">
            RosterFlow · Datastraw Technologies Assessment
          </footer>
        </main>
      </div>
    </div>
  );
}

export default App;
