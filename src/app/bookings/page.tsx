"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { PageHeader, Stat, StatusBadge, fmtDate } from "@/components/ui";
import { money } from "@/lib/policy";

export default function Bookings() {
  const { me, requests, userById } = useStore();
  if (me.role !== "hr") return <div className="card p-8 text-sm text-slate-500">Bookings are managed by HR. Switch to Priya Shah (HR) at the top right.</div>;

  const toBook = requests.filter((r) => r.status === "approved");
  const booked = requests.filter((r) => r.status === "booked").sort((a, b) => a.departDate.localeCompare(b.departDate));
  const spend = booked.reduce((s, r) => s + (r.booking?.total ?? 0), 0);
  const est = booked.reduce((s, r) => s + r.estimatedBudget, 0);

  const byDept = new Map<string, number>();
  booked.forEach((r) => {
    const d = userById(r.employeeId)?.department ?? "Other";
    byDept.set(d, (byDept.get(d) ?? 0) + (r.booking?.total ?? 0));
  });

  return (
    <>
      <PageHeader title="Bookings" subtitle="Every confirmed trip, plus approved requests still waiting to be booked." />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="To book" value={toBook.length} />
        <Stat label="Booked trips" value={booked.length} />
        <Stat label="Booked spend" value={money(spend)} />
        <Stat label="vs estimates" value={money(spend - est)} hint={spend <= est ? "under estimate" : "over estimate"} />
      </div>

      {toBook.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 font-semibold">Approved, waiting to be booked</h2>
          <div className="space-y-2">
            {toBook.map((r) => (
              <div key={r.id} className="card flex flex-wrap items-center gap-4 p-4 text-sm">
                <div className="flex-1">
                  <div className="font-medium">{userById(r.employeeId)?.name} · {r.origin} → {r.destination}</div>
                  <div className="text-xs text-slate-500">{fmtDate(r.departDate)} – {fmtDate(r.returnDate)} · estimate {money(r.estimatedBudget)}</div>
                </div>
                <Link href={`/requests/${r.id}`} className="btn-primary">Compare and book</Link>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mb-8">
        <h2 className="mb-3 font-semibold">Confirmed bookings</h2>
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px]">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="th">Reference</th>
                <th className="th">Traveller</th>
                <th className="th">Trip</th>
                <th className="th text-right">Flight</th>
                <th className="th text-right">Hotel</th>
                <th className="th text-right">Total</th>
                <th className="th">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {booked.map((r) => (
                <tr key={r.id}>
                  <td className="td"><Link href={`/requests/${r.id}`} className="font-medium text-brand-700 hover:underline">{r.booking?.reference}</Link></td>
                  <td className="td">{userById(r.employeeId)?.name}</td>
                  <td className="td">{r.origin} → {r.destination}<div className="text-xs text-slate-500">{fmtDate(r.departDate)}</div></td>
                  <td className="td text-right tabular-nums">{money(r.booking?.flightCost ?? 0)}</td>
                  <td className="td text-right tabular-nums">{money(r.booking?.hotelCost ?? 0)}</td>
                  <td className="td text-right font-medium tabular-nums">{money(r.booking?.total ?? 0)}</td>
                  <td className="td"><StatusBadge status={r.status} /></td>
                </tr>
              ))}
              {!booked.length && <tr><td colSpan={7} className="td text-center text-slate-500">No bookings yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {byDept.size > 0 && (
        <section>
          <h2 className="mb-3 font-semibold">Spend by department</h2>
          <div className="card space-y-3 p-4">
            {[...byDept.entries()].sort((a, b) => b[1] - a[1]).map(([d, v]) => (
              <div key={d} className="flex items-center gap-3 text-sm">
                <div className="w-32">{d}</div>
                <div className="h-2 flex-1 rounded-full bg-slate-100">
                  <div className="h-2 rounded-full bg-brand-500" style={{ width: `${(v / spend) * 100}%` }} />
                </div>
                <div className="w-20 text-right tabular-nums">{money(v)}</div>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
