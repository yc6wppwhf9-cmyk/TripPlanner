# TripDesk: HR travel app (first version)

Internal travel tool: employees raise trip requests, managers and HR approve them,
HR books flights and hotels after comparing options side by side.

## Run it

```bash
npm install
npm run dev     # http://localhost:3000
```

Use **"Viewing as"** (top right) to switch between demo people:
Priya (HR), Daniel and Mei (managers), Arjun, Sara and Tom (employees).
"Reset demo data" in the sidebar restores the sample requests.

## Roles and flow

```
Employee submits ─► Manager approves ─► HR approves ─► HR compares fares and books
                    └ reject            └ reject
```
- A manager's own request skips the manager step and goes to HR.
- HR can override a stuck manager step.
- Traveller can cancel until booked; HR can cancel a booking.
- Every step lands in the request's approval trail with an optional comment.

## Screens
| Route | Who | What |
|---|---|---|
| `/` | all | Role-aware dashboard: what waits for you, spend |
| `/requests/new` | all | Raise a request |
| `/requests` | all | List with status filters and search (scoped by role) |
| `/requests/[id]` | all | Details, approve/reject, approval trail, fare check, HR booking |
| `/approvals` | manager, HR | Approval queue with inline approve/reject |
| `/compare` | all | Flight and hotel comparison: sort, filter, tick up to 3 for side by side |
| `/bookings` | HR | Confirmed bookings, to-book queue, spend by department |

## What is placeholder
- **Fares are sample data** (`src/lib/sample-data.ts`), generated per route. Replace
  `searchFlights` / `searchHotels` with a real provider.
- **Travel policy numbers** (`src/lib/policy.ts`) are guesses: hotel nightly caps per city,
  business class only on 6h+ flights.
- **Data lives in the browser** (`src/lib/store.tsx`, localStorage). `supabase/schema.sql`
  is the drafted database with row-level security, ready to apply.
- No login yet. Supabase Auth replaces the "Viewing as" switcher.
- Currency is USD.

Dev mode may log "Could not validate instant navigation" notices; they go away when
pages load data from Supabase on the server.
