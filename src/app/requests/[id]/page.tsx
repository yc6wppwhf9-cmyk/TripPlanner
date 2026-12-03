"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { PageHeader, StatusBadge, fmtDate } from "@/components/ui";
import { Comparison, type Selection } from "@/components/Comparison";
import { flightPolicyIssues, hotelPolicyIssues, money, nightsBetween } from "@/lib/policy";

export default function RequestDetail() {
  const { id } = useParams<{ id: string }>();
  const { requests, me, userById, canAct, approve, reject, cancel, book } = useStore();
  const r = requests.find((x) => x.id === id);
  const [comment, setComment] = useState("");
  const [sel, setSel] = useState<Selection>({});

  if (!r) return <div className="card p-8 text-sm">Request {id} was not found. <Link className="text-brand-700 underline" href="/requests">Back to requests</Link></div>;

  const emp = userById(r.employeeId);
  const nights = nightsBetween(r.departDate, r.returnDate);
  const actionable = canAct(r);
  const canBook = me.role === "hr" && r.status === "approved";
  const canCancel =
    (r.employeeId === me.id && ["pending_manager", "pending_hr", "approved"].includes(r.status)) ||
    (me.role === "hr" && ["pending_manager", "pending_hr", "approved", "booked"].includes(r.status));

  const flightCost = sel.flight?.price ?? 0;
  const hotelCost = sel.hotel ? sel.hotel.pricePerNight * nights : 0;
  const total = flightCost + hotelCost;
  const selectionComplete = (!r.needsFlight || sel.flight) && (!r.needsHotel || sel.hotel);
  const outOfPolicy = [...(sel.flight ? flightPolicyIssues(sel.flight) : []), ...(sel.hotel ? hotelPolicyIssues(sel.hotel) : [])];

  return (
    <>
      <PageHeader
        title={`${r.id} · ${r.origin} → ${r.destination}`}
        subtitle={r.purpose}
        action={<StatusBadge status={r.status} />}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm sm:grid-cols-3">
            <Field k="Traveller" v={`${emp?.name} (${emp?.department})`} />
            <Field k="Manager" v={userById(emp?.managerId ?? "")?.name ?? "Goes to HR directly"} />
            <Field k="Dates" v={`${fmtDate(r.departDate)} – ${fmtDate(r.returnDate)}`} />
            <Field k="Nights" v={String(nights)} />
            <Field k="Needs" v={[r.needsFlight && "Flight", r.needsHotel && "Hotel"].filter(Boolean).join(" + ")} />
            <Field k="Estimated budget" v={money(r.estimatedBudget)} />
            {r.notes && <div className="col-span-full"><Field k="Notes" v={r.notes} /></div>}
          </dl>

          {r.booking && (
            <div className="mt-5 rounded-lg bg-emerald-50 p-4 text-sm">
              <div className="font-semibold text-emerald-800">Booked · {r.booking.reference}</div>
              <div className="mt-1 text-emerald-900">
                Flight {money(r.booking.flightCost)} + Hotel {money(r.booking.hotelCost)} = <b>{money(r.booking.total)}</b>
                {r.booking.total > r.estimatedBudget && <span className="ml-2 text-red-700">({money(r.booking.total - r.estimatedBudget)} over estimate)</span>}
              </div>
              <div className="mt-1 text-xs text-emerald-800">by {userById(r.booking.bookedById)?.name} on {fmtDate(r.booking.bookedAt.slice(0, 10))}</div>
            </div>
          )}

          {(actionable || canCancel) && (
            <div className="mt-6 border-t border-slate-100 pt-5">
              <label className="label">Comment (optional)</label>
              <textarea className="input min-h-16" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Visible to the traveller" />
              <div className="mt-3 flex flex-wrap gap-2">
                {actionable && (
                  <>
                    <button className="btn-primary" onClick={() => { approve(r.id, comment || undefined); setComment(""); }}>
                      {r.status === "pending_manager" && me.role === "hr" ? "Approve (override manager)" : "Approve"}
                    </button>
                    <button className="btn-danger" onClick={() => { reject(r.id, comment || undefined); setComment(""); }}>Reject</button>
                  </>
                )}
                {canCancel && (
                  <button className="btn-secondary ml-auto" onClick={() => { cancel(r.id, comment || undefined); setComment(""); }}>
                    {r.status === "booked" ? "Cancel booking" : "Cancel request"}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="card p-5">
          <h2 className="mb-4 text-sm font-semibold">Approval trail</h2>
          <ol className="relative space-y-4 border-l border-slate-200 pl-4">
            {r.history.map((h, i) => (
              <li key={i} className="text-sm">
                <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-brand-500" />
                <div className="font-medium">{h.action}</div>
                <div className="text-xs text-slate-500">
                  {userById(h.byId)?.name} · {new Date(h.at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
                </div>
                {h.comment && <div className="mt-1 rounded bg-slate-50 px-2 py-1 text-xs text-slate-700">{h.comment}</div>}
              </li>
            ))}
          </ol>
        </div>
      </div>

      {(canBook || r.status === "pending_manager" || r.status === "pending_hr") && (
        <section className="mt-8">
          <h2 className="mb-1 font-semibold">{canBook ? "Choose options and book" : "Fare check for this trip"}</h2>
          <p className="mb-4 text-sm text-slate-500">
            {canBook ? "Pick a flight and a hotel, then confirm. The total is compared to the estimate." : "What this trip would cost today, to help approvers decide."}
          </p>

          {canBook && (
            <div className="card mb-4 flex flex-wrap items-center gap-4 p-4 text-sm">
              {r.needsFlight && <div>Flight: <b>{sel.flight ? `${sel.flight.airline} ${money(flightCost)}` : "not chosen"}</b></div>}
              {r.needsHotel && <div>Hotel: <b>{sel.hotel ? `${sel.hotel.name} ${money(hotelCost)}` : "not chosen"}</b></div>}
              <div>
                Total <b className="tabular-nums">{money(total)}</b>
                <span className={`ml-1 ${total > r.estimatedBudget ? "text-red-600" : "text-emerald-700"}`}>
                  ({total > r.estimatedBudget ? "over" : "within"} {money(r.estimatedBudget)} estimate)
                </span>
              </div>
              {outOfPolicy.length > 0 && <div className="text-red-600">Out of policy: {outOfPolicy.join("; ")}</div>}
              <button
                className="btn-primary ml-auto"
                disabled={!selectionComplete}
                onClick={() => book(r.id, { flightId: sel.flight?.id, hotelId: sel.hotel?.id, flightCost, hotelCost, total })}
              >
                Confirm booking
              </button>
            </div>
          )}

          <Comparison
            origin={r.origin}
            destination={r.destination}
            departDate={r.departDate}
            returnDate={r.returnDate}
            showFlights={r.needsFlight}
            showHotels={r.needsHotel}
            selection={canBook ? sel : undefined}
            onSelect={canBook ? setSel : undefined}
          />
        </section>
      )}
    </>
  );
}

function Field({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-slate-500">{k}</dt>
      <dd className="mt-0.5">{v}</dd>
    </div>
  );
}
