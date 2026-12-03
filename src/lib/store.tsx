"use client";

// Client-side store for the demo. Data lives in the browser (localStorage) so
// the app runs with no backend. The action names here map 1:1 to the tables in
// supabase/schema.sql, so moving to Supabase means replacing this file only.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Booking, RequestStatus, TravelRequest, User } from "./types";
import { USERS, seedRequests } from "./sample-data";

const KEY = "hr-travel-demo-v1";

interface State {
  currentUserId: string;
  requests: TravelRequest[];
}

interface Store extends State {
  ready: boolean;
  users: User[];
  me: User;
  userById: (id: string) => User | undefined;
  switchUser: (id: string) => void;
  submitRequest: (
    r: Omit<TravelRequest, "id" | "status" | "createdAt" | "history" | "employeeId">,
  ) => string;
  approve: (id: string, comment?: string) => void;
  reject: (id: string, comment?: string) => void;
  cancel: (id: string, comment?: string) => void;
  book: (id: string, b: Omit<Booking, "reference" | "bookedAt" | "bookedById">) => void;
  canAct: (r: TravelRequest) => boolean;
  visibleRequests: TravelRequest[];
  reset: () => void;
}

const Ctx = createContext<Store | null>(null);

function initial(): State {
  return { currentUserId: "u-hr", requests: seedRequests() };
}

function code(len = 4) {
  return Math.random().toString(36).slice(2, 2 + len).toUpperCase();
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  // Start empty so nothing time-dependent runs during prerender; seed on mount.
  const [state, setState] = useState<State>({ currentUserId: "u-hr", requests: [] });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from storage once on mount
      setState(raw ? JSON.parse(raw) : initial());
    } catch {
      setState(initial());
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
  }, [state, ready]);

  const userById = useCallback((id: string) => USERS.find((u) => u.id === id), []);
  const me = userById(state.currentUserId) ?? USERS[0];

  const update = useCallback(
    (id: string, status: RequestStatus, action: string, comment?: string, extra?: Partial<TravelRequest>) =>
      setState((s) => ({
        ...s,
        requests: s.requests.map((r) =>
          r.id === id
            ? {
                ...r,
                ...extra,
                status,
                history: [...r.history, { at: new Date().toISOString(), byId: s.currentUserId, action, comment }],
              }
            : r,
        ),
      })),
    [],
  );

  const canAct = useCallback(
    (r: TravelRequest) => {
      if (me.role === "hr") return r.status === "pending_hr" || r.status === "pending_manager";
      if (me.role === "manager") {
        const emp = userById(r.employeeId);
        return r.status === "pending_manager" && emp?.managerId === me.id;
      }
      return false;
    },
    [me, userById],
  );

  const visibleRequests = useMemo(() => {
    const list =
      me.role === "hr"
        ? state.requests
        : me.role === "manager"
          ? state.requests.filter(
              (r) => r.employeeId === me.id || userById(r.employeeId)?.managerId === me.id,
            )
          : state.requests.filter((r) => r.employeeId === me.id);
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [state.requests, me, userById]);

  const store: Store = {
    ...state,
    ready,
    users: USERS,
    me,
    userById,
    visibleRequests,
    canAct,
    switchUser: (id) => setState((s) => ({ ...s, currentUserId: id })),
    submitRequest: (data) => {
      const id = `TR-${1000 + state.requests.length + 1}-${code(2)}`;
      const now = new Date().toISOString();
      // Managers' own trips skip the manager step and go straight to HR.
      const status: RequestStatus = me.role === "employee" ? "pending_manager" : "pending_hr";
      setState((s) => ({
        ...s,
        requests: [
          { ...data, id, employeeId: me.id, status, createdAt: now, history: [{ at: now, byId: me.id, action: "Submitted" }] },
          ...s.requests,
        ],
      }));
      return id;
    },
    approve: (id, comment) => {
      const r = state.requests.find((x) => x.id === id);
      if (!r) return;
      if (r.status === "pending_manager") {
        // HR approving at the manager step is an override and fully approves it.
        if (me.role === "hr") update(id, "approved", "HR approved (manager step overridden)", comment);
        else update(id, "pending_hr", "Manager approved", comment);
      } else if (r.status === "pending_hr") update(id, "approved", "HR approved", comment);
    },
    reject: (id, comment) =>
      update(id, "rejected", me.role === "hr" ? "HR rejected" : "Manager rejected", comment),
    cancel: (id, comment) => update(id, "cancelled", "Cancelled", comment),
    book: (id, b) => {
      const reference = `BK-${code(4)}`;
      update(id, "booked", "Booked", `Ref ${reference}`, {
        booking: { ...b, reference, bookedAt: new Date().toISOString(), bookedById: me.id },
      });
    },
    reset: () => setState(initial()),
  };

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}
