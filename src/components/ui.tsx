"use client";

import Link from "next/link";
import type { RequestStatus, TravelRequest } from "@/lib/types";
import { useStore } from "@/lib/store";
import { money } from "@/lib/policy";

const STATUS: Record<RequestStatus, { label: string; cls: string }> = {
  pending_manager: { label: "Awaiting manager", cls: "bg-amber-50 text-amber-800 ring-amber-200" },
  pending_hr: { label: "Awaiting HR", cls: "bg-orange-50 text-orange-800 ring-orange-200" },
  approved: { label: "Approved, to book", cls: "bg-sky-50 text-sky-800 ring-sky-200" },
  booked: { label: "Booked", cls: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  rejected: { label: "Rejected", cls: "bg-red-50 text-red-700 ring-red-200" },
  cancelled: { label: "Cancelled", cls: "bg-slate-100 text-slate-600 ring-slate-200" },
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  const s = STATUS[status];
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${s.cls}`}>{s.label}</span>;
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function fmtDate(d: string) {
  return new Date(d + (d.length === 10 ? "T00:00:00" : "")).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function RequestTable({ rows, empty }: { rows: TravelRequest[]; empty?: string }) {
  const { userById } = useStore();
  if (!rows.length) return <div className="card p-8 text-center text-sm text-slate-500">{empty ?? "Nothing here yet."}</div>;
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[720px]">
        <thead className="border-b border-slate-200 bg-slate-50">
          <tr>
            <th className="th">Request</th>
            <th className="th">Traveller</th>
            <th className="th">Route</th>
            <th className="th">Dates</th>
            <th className="th text-right">Budget</th>
            <th className="th">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((r) => (
            <tr key={r.id} className="hover:bg-slate-50">
              <td className="td">
                <Link href={`/requests/${r.id}`} className="font-medium text-brand-700 hover:underline">
                  {r.id}
                </Link>
                <div className="max-w-[220px] truncate text-xs text-slate-500">{r.purpose}</div>
              </td>
              <td className="td">
                {userById(r.employeeId)?.name}
                <div className="text-xs text-slate-500">{userById(r.employeeId)?.department}</div>
              </td>
              <td className="td">
                {r.origin} → {r.destination}
              </td>
              <td className="td whitespace-nowrap">
                {fmtDate(r.departDate)} – {fmtDate(r.returnDate)}
              </td>
              <td className="td text-right tabular-nums">
                {r.booking ? money(r.booking.total) : money(r.estimatedBudget)}
                {r.booking && <div className="text-xs text-slate-500">actual</div>}
              </td>
              <td className="td">
                <StatusBadge status={r.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="card p-4">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
      {hint && <div className="mt-0.5 text-xs text-slate-500">{hint}</div>}
    </div>
  );
}
