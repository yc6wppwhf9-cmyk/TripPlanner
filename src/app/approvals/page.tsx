"use client";

import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { PageHeader, fmtDate } from "@/components/ui";
import { money } from "@/lib/policy";

function daysUntil(d: string) {
  return (new Date(d).getTime() - new Date().setHours(0, 0, 0, 0)) / 86_400_000;
}

export default function Approvals() {
  const { me, visibleRequests, canAct, approve, reject, userById } = useStore();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const queue = visibleRequests.filter(canAct).sort((a, b) => a.departDate.localeCompare(b.departDate));

  if (me.role === "employee") return <div className="card p-8 text-sm text-slate-500">Approvals are for managers and HR. Switch user at the top right to try them.</div>;

  return (
    <>
      <PageHeader
        title="Approvals"
        subtitle={me.role === "hr" ? "Second step: HR confirms after the manager. You can also override a pending manager step." : "First step: approve your team's trips. HR checks them next."}
      />
      {!queue.length && <div className="card p-8 text-center text-sm text-slate-500">You are all caught up.</div>}
      <div className="space-y-3">
        {queue.map((r) => {
          const emp = userById(r.employeeId);
          const soon = daysUntil(r.departDate) < 10;
          return (
            <div key={r.id} className="card flex flex-wrap items-start gap-4 p-4">
              <div className="min-w-[220px] flex-1">
                <Link href={`/requests/${r.id}`} className="font-medium text-brand-700 hover:underline">
                  {r.origin} → {r.destination}
                </Link>
                <div className="text-sm">{r.purpose}</div>
                <div className="mt-1 text-xs text-slate-500">
                  {emp?.name} · {emp?.department} · {fmtDate(r.departDate)} – {fmtDate(r.returnDate)}
                  {soon && <span className="ml-2 rounded bg-red-50 px-1.5 py-0.5 font-medium text-red-700">Departs soon</span>}
                </div>
              </div>
              <div className="text-right">
                <div className="font-semibold tabular-nums">{money(r.estimatedBudget)}</div>
                <div className="text-xs text-slate-500">estimate</div>
              </div>
              <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                <input
                  className="input sm:!w-56"
                  placeholder="Comment (optional)"
                  value={notes[r.id] ?? ""}
                  onChange={(e) => setNotes((n) => ({ ...n, [r.id]: e.target.value }))}
                />
                <button className="btn-primary" onClick={() => approve(r.id, notes[r.id] || undefined)}>Approve</button>
                <button className="btn-danger" onClick={() => reject(r.id, notes[r.id] || undefined)}>Reject</button>
                <Link href={`/requests/${r.id}`} className="btn-secondary">Check fares</Link>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
