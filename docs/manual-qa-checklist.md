# Smart Packing List Manual QA Checklist

## Auth

- Sign up with a new email and password.
- Sign in with the same credentials.
- Confirm app lands on `Your Trips`.
- Log out and confirm you are redirected to auth screens.

## Trips

- Create a trip with valid ISO dates (`YYYY-MM-DD`).
- Try invalid dates (for example end before start) and confirm validation error appears.
- Confirm created trip appears in list.
- Open trip detail and confirm destination, dates, and trip type are correct.

## Packing Generation

- On trip detail, tap `Generate packing list`.
- Confirm generated items appear with deterministic quantities.
- Leave and re-open trip detail; verify generated items persist.
- Tap `Regenerate packing list`; confirm items are replaced and still deterministic.

## Checklist State

- Toggle several items to `Packed`.
- Confirm visual state updates immediately.
- Re-open trip and confirm packed state persists.
- Toggle items back to unpacked and confirm persistence.

## Session + Persistence

- Kill and relaunch app.
- Confirm session is restored and user remains signed in.
- Confirm trips and packing state are still present.

## Smoke Technical Checks

- `pnpm exec tsc --noEmit` passes.
- `pnpm test:unit` passes.
