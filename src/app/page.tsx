"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { PageHeader, RequestTable, Stat } from "@/components/ui";
import { money } from "@/lib/policy";

export default function Dashboard() {
  const { me, visibleRequests, canAct } = useStore();
  const pending = visibleRequests.filter(canAct);
  const toBook = visibleRequests.filter((r) => r.status === "approved");
  const booked = visibleRequests.filter((r) => r.status === "booked");
  const spend = booked.reduce((s, r) => s + (r.booking?.total ?? 0), 0);
  const inFlight = visibleRequests.filter((r) => r.status === "pending_manager" || r.status === "pending_hr");

  return (
    <>
      <PageHeader
        title={`Hello, ${me.name.split(" ")[0]}`}
        subtitle={
          me.role === "hr"
            ? "Everything that needs HR across the company."
            : me.role === "manager"
              ? "Your team's travel and what is waiting for you."
              : "Your trips and where each request stands."
        }
        action={
          <Link href="/requests/new" className="btn-primary">
            New travel request
          </Link>
        }
      />

      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {me.role === "employee" ? (
          <>
            <Stat label="In approval" value={inFlight.length} />
            <Stat label="Approved, to book" value={toBook.length} />
            <Stat label="Booked trips" value={booked.length} />
            <Stat label="Booked spend" value={money(spend)} />
          </>
        ) : (
          <>
            <Stat label="Waiting for you" value={pending.length} hint="approve or reject" />
            <Stat label={me.role === "hr" ? "Ready to book" : "Approved"} value={toBook.length} />
            <Stat label="Booked trips" value={booked.length} />
            <Stat label="Booked spend" value={money(spend)} hint={me.role === "hr" ? "all departments" : "your team"} />
          </>
        )}
      </div>

      {me.role !== "employee" && (
        <section className="mb-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Waiting for your approval</h2>
            <Link href="/approvals" className="text-sm text-brand-700 hover:underline">
              Open approvals
            </Link>
          </div>
          <RequestTable rows={pending} empty="No requests are waiting for you." />
        </section>
      )}

      {me.role === "hr" && (
        <section className="mb-8">
          <h2 className="mb-3 font-semibold">Approved and ready to book</h2>
          <RequestTable rows={toBook} empty="Nothing to book right now." />
        </section>
      )}

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">{me.role === "employee" ? "My requests" : "Recent requests"}</h2>
          <Link href="/requests" className="text-sm text-brand-700 hover:underline">
            View all
          </Link>
        </div>
        <RequestTable rows={visibleRequests.slice(0, 5)} />
      </section>
    </>
  );
}
