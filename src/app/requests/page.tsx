"use client";

import { useState } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { PageHeader, RequestTable } from "@/components/ui";
import type { RequestStatus } from "@/lib/types";

const FILTERS: { key: "all" | RequestStatus; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending_manager", label: "Awaiting manager" },
  { key: "pending_hr", label: "Awaiting HR" },
  { key: "approved", label: "To book" },
  { key: "booked", label: "Booked" },
  { key: "rejected", label: "Rejected" },
  { key: "cancelled", label: "Cancelled" },
];

export default function RequestsPage() {
  const { me, visibleRequests, userById } = useStore();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  const [q, setQ] = useState("");

  const rows = visibleRequests.filter((r) => {
    if (filter !== "all" && r.status !== filter) return false;
    if (!q) return true;
    const hay = `${r.id} ${r.purpose} ${r.origin} ${r.destination} ${userById(r.employeeId)?.name}`.toLowerCase();
    return hay.includes(q.toLowerCase());
  });

  return (
    <>
      <PageHeader
        title={me.role === "hr" ? "All travel requests" : me.role === "manager" ? "Team requests" : "My requests"}
        action={
          <Link href="/requests/new" className="btn-primary">
            New request
          </Link>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`rounded-full px-3 py-1 text-sm ${
              filter === f.key ? "bg-slate-900 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
            }`}
          >
            {f.label}
          </button>
        ))}
        <input className="input ml-auto !w-64" placeholder="Search id, person, city…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <RequestTable rows={rows} empty="No requests match." />
    </>
  );
}
