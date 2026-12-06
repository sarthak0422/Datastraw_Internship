
type SidebarProps = {
  activeSection?: string;
};

const navigation = [
  { label: "Overview", href: "#overview", icon: "◫" },
  { label: "Monthly roster", href: "#monthly-roster", icon: "▦" },
  { label: "Staffing gaps", href: "#staffing-gaps", icon: "△" },
  { label: "Conflicts", href: "#conflicts", icon: "⚠" },
];

const management = [
  { label: "Employees", href: "#overview" },
  { label: "Pods", href: "#overview" },
  { label: "Brands", href: "#overview" },
  { label: "Processes", href: "#overview" },
  { label: "Assignments", href: "#overview" },
  { label: "Leaves & holidays", href: "#overview" },
];

export default function Sidebar({ activeSection }: SidebarProps) {
  return (
    <aside className="flex min-h-screen w-60 shrink-0 flex-col border-r border-slate-200 bg-white">
      <div className="border-b border-slate-200 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-xl font-bold text-white">
            R
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900">
              RosterFlow
            </h1>
            <p className="text-xs text-slate-500">Workforce management</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-7 px-3 py-6">
        <div>
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Workspace
          </p>

          <div className="space-y-1">
            {navigation.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  activeSection === item.href
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span className="w-5 text-center text-base">{item.icon}</span>
                {item.label}
              </a>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Management
          </p>

          <div className="space-y-1">
            {management.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                {item.label}
              </a>
            ))}
          </div>
        </div>
      </nav>

      <div className="border-t border-slate-200 p-4">
        <p className="text-xs font-semibold text-slate-700">
          Datastraw Assessment
        </p>
        <p className="mt-1 text-[11px] text-slate-400">
          Smart Roster Management
        </p>
      </div>
    </aside>
  );
}
