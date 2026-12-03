"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import type { Role } from "@/lib/types";

const NAV: { href: string; label: string; roles: Role[] }[] = [
  { href: "/", label: "Dashboard", roles: ["employee", "manager", "hr"] },
  { href: "/requests/new", label: "New request", roles: ["employee", "manager", "hr"] },
  { href: "/requests", label: "Requests", roles: ["employee", "manager", "hr"] },
  { href: "/approvals", label: "Approvals", roles: ["manager", "hr"] },
  { href: "/compare", label: "Compare fares", roles: ["employee", "manager", "hr"] },
  { href: "/bookings", label: "Bookings", roles: ["hr"] },
];

const ROLE_LABEL: Record<Role, string> = { employee: "Employee", manager: "Manager", hr: "HR" };

export function Shell({ children }: { children: React.ReactNode }) {
  const { me, users, switchUser, ready, visibleRequests, canAct, reset } = useStore();
  const path = usePathname();
  const pending = visibleRequests.filter(canAct).length;
  // The store can load from localStorage before this Suspense boundary hydrates,
  // so render user-specific UI only after this component has mounted.
  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- mount flag
  useEffect(() => setMounted(true), []);
  if (!mounted || !ready) return <div className="p-8 text-sm text-slate-400">Loading TripDesk…</div>;

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b border-slate-200 bg-white md:w-60 md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex items-center gap-2 px-5 py-4">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-sm font-bold text-white">TD</div>
          <div>
            <div className="text-sm font-semibold">TripDesk</div>
            <div className="text-xs text-slate-500">HR travel</div>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:pb-0">
          {NAV.filter((n) => n.roles.includes(me.role)).map((n) => {
            const active = n.href === "/" ? path === "/" : path === n.href || (n.href !== "/requests" && path.startsWith(n.href)) || (n.href === "/requests" && path.startsWith("/requests/") && path !== "/requests/new");
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`flex items-center justify-between whitespace-nowrap rounded-lg px-3 py-2 text-sm ${
                  active ? "bg-brand-50 font-medium text-brand-700" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {n.label}
                {n.href === "/approvals" && pending > 0 && (
                  <span className="ml-2 rounded-full bg-brand-600 px-1.5 text-xs text-white">{pending}</span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="hidden px-5 pt-8 md:block">
          <button onClick={reset} className="text-xs text-slate-400 hover:text-slate-600">
            Reset demo data
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 md:px-8">
          <div className="rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-800">
            Demo mode: sample fares, data saved in this browser only
          </div>
          <label className="flex items-center gap-2 text-sm">
            <span className="text-slate-500">Viewing as</span>
            <select className="input !w-auto !py-1.5" value={me.id} onChange={(e) => switchUser(e.target.value)}>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({ROLE_LABEL[u.role]}, {u.department})
                </option>
              ))}
            </select>
          </label>
        </header>
        <main className="flex-1 px-4 py-6 md:px-8">{children}</main>
      </div>
    </div>
  );
}
