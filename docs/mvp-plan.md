# Smart Packing List MVP Plan

## A) App Architecture (Expo Router)

- `app/(auth)/*`: unauthenticated screens (`login`, `signup`).
- `app/(app)/*`: authenticated area (`trips`, trip detail, packing checklist).
- `app/_layout.tsx`: root provider wiring + route guard redirect logic.
- `src/providers/session-provider.tsx`: Supabase session source of truth.
- `src/lib/*`: infra clients and env access (`supabase`, `env`).
- `src/features/*`: feature-level modules (trips, packing generator, checklist).
- `src/types/*`: shared schema/domain types.

## B) Supabase Schema + RLS

Tables:
- `trips`: user-owned trip records.
- `packing_items`: user-owned generated and editable checklist items.

Relationships:
- `trips.user_id -> auth.users.id` (many trips per user).
- `packing_items.trip_id -> trips.id` (many items per trip).
- `packing_items.user_id -> auth.users.id` (explicit ownership for direct RLS checks).

RLS strategy:
- `select/insert/update/delete` policies on both tables limited to `auth.uid() = user_id`.
- Insert policy on `packing_items` verifies the referenced trip also belongs to `auth.uid()`.

## C) TypeScript Types

- `src/types/database.ts`: Supabase row/insert/update types.
- `src/types/domain.ts`: app-friendly domain models and enums.

## D) Packing Generator Design

- `src/features/packing/generator.ts` exports deterministic generator:
  - Input context: `tripType`, `tripLengthDays`, optional `weatherHint` (future).
  - Internal templates per trip type.
  - Quantity rule: `ceil(baseQuantity + days * perDayMultiplier)` with sane clamps.
  - Output shape aligned with `packing_items` insert payload.
- Extension point: future weather integration can add conditional boosts based on `weatherHint`.

## E) Implementation Checkpoints

1. **Foundation** (this checkpoint): Router groups, Tailwind wiring, Supabase client, schema/types, generator skeleton.
2. **Auth**: email/password sign up + login + logout + session persistence UX.
3. **Trips**: create/list/detail with Supabase queries and validation.
4. **Generate list**: create initial packing items from generator when trip is created or on explicit action.
5. **Checklist**: packed/unpacked toggles persisted to Supabase, optimistic updates.
6. **Polish**: error states, loading states, empty states, and small tests for generator logic.
