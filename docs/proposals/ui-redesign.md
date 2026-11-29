# UI redesign proposal (approved 2026-11-29 and implemented; see D-059)

The audit below describes the interface **before** the redesign. D-059 records which decisions were included and how
the result differs from the mockups.

Mockups (private design canvas): https://claude.ai/artifact/E8rMMcj16V3TWishX6WG5K
All people, venues and prices in them are samples.

## Audit of the current UI

Checked on 2026-11-29 with screenshots at 1280 and 375 px (sample data on the test database), the real dev home page,
a 320 px overflow measurement on nine pages (none overflowed), and a reading of the shared components.

| Area          | Finding                                                                                                                                                                                                                                                                                                            |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Home          | Leads with place search. No "Post a request" anywhere on it. On the real dev data all 7 category cards read "no locations yet" and all 4 city cards "No locations added yet". Large decorative card headers; no explanation of what has been checked.                                                              |
| Header / nav  | No mobile menu: links wrap to 3 rows at 375 px when signed in, 2–3 signed out. No primary action for customers. No current-page marker. No skip link.                                                                                                                                                              |
| Footer        | After this change it holds only "System status".                                                                                                                                                                                                                                                                   |
| Request form  | One long column. Venue cannot be chosen in the form at all: it only arrives from a `?location=` link. City comes before task. No "what happens next".                                                                                                                                                              |
| Quotes        | Price, name, languages and message only. Nothing about what was checked, where they work or what they offer; the customer must open each profile. Price outranks identity.                                                                                                                                         |
| Application   | 4,324 px tall at 375 px (about five screens); five separate save buttons; a progress list followed by a list of failures such as "Your account is not an assistant account", shown to someone who is still drafting.                                                                                               |
| States        | No `loading.tsx` or `error.tsx` anywhere (only `not-found.tsx`): no skeletons and no route-level retry. Empty and unavailable states exist for lists. Buttons have busy and disabled states.                                                                                                                       |
| Accessibility | Input borders are about 1.5:1 against white (WCAG 1.4.11 asks 3:1). No skip link. No reduced-motion handling (the spinner always spins). Good: labelled fields, visible focus outline, text colours pass 4.5:1 (muted 5.7:1, button 4.7:1). Not done: screen-reader and full keyboard testing, automated axe scan. |
| Tokens        | Coral on warm white, one radius and one shadow token, system font.                                                                                                                                                                                                                                                 |

## Direction: "evergreen and marigold"

Calm, warm, trustworthy. Evergreen for actions, marigold only to mark the current step (the "your place in line"
motif that links how-it-works, request progress and application progress), sand to separate areas instead of borders.
Not Airbnb's coral or photo grid (Qyou has no photos) and not Apple's monochrome.

| Token                      | Value                                                                                                                               | Use                                                                 |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| ink / ink-muted            | `#191A17` / `#5B5E57`                                                                                                               | Text (17.5:1; 6.6:1 on white, 6.0:1 on sand)                        |
| paper / sand / hairline    | `#FFFFFF` / `#F6F4EF` / `#E4E1D9`                                                                                                   | Surfaces and decorative separators                                  |
| control-border             | `#8A8D85` (3.4:1)                                                                                                                   | Inputs and secondary buttons                                        |
| green / green-hover / mint | `#14513B` / `#0F3F2E` / `#E6F0EA`                                                                                                   | Actions (white 9.3:1) / hover / selection and notices (green 7.9:1) |
| marigold                   | `#F2A93B`                                                                                                                           | Current step and avatars; never text                                |
| warning, warning-bg        | `#7A4B00`, `#FBF0D9`                                                                                                                | Venue rules, unverified email (6.6:1)                               |
| danger / focus             | `#B3261E` (6.5:1) / `#1D5FD6`, 3 px ring                                                                                            | Errors / keyboard focus                                             |
| Type                       | Bricolage Grotesque (headings), Figtree (UI)                                                                                        | Self-hosted with `next/font`, so the CSP is unchanged               |
| Scale                      | 56/34/21/16/14 px (phone 32/26/19/16/14)                                                                                            | Nothing under 13 px                                                 |
| Space / radius             | 4 8 12 16 24 32 48 64 / 12 control, 18–20 card, 24 sheet, full chip                                                                 |                                                                     |
| Depth / icons / motion     | Flat; one soft shadow on choosable cards; 2 px green for selected / 24 px line icons with labels / 150 ms, off under reduced motion |                                                                     |

## Desktop and phone

Desktop: two columns where a summary or progress rail helps (request, quotes, application). Phone: single column,
sticky bottom action, three-step request flow, quote confirmation as a bottom sheet (a focus-trapped dialog), signed-in
bottom bar (Home, Assistants, Requests, Account; Jobs for assistants), signed-out menu button. Layouts to be tested at
320, 375, 768, 1024 and 1280 px.

## Accessibility plan (target WCAG 2.2 AA)

Skip link and landmarks; `aria-current` for nav and steps; errors tied to fields with `aria-describedby` and a focused
error summary on submit; polite status for saves; 44 px targets; focus moves into the confirm dialog and back; no
hover-only actions; reduced motion respected; axe checks added to the browser suite (a dev-only dependency, to approve).

## What the mockups need that does not exist yet (please decide)

1. **Richer quote cards** show offered task, city, preferred times, approval month and what was checked. The data exists and
   is already public on profiles, but the quote API returns only name, slug, languages, message, price and `selectable`.
   Needs a read-only API extension from the public allow-list. Without it, cards stay as sparse as today plus layout.
2. **Venue picker** in the request form: new UI over the existing public venue API. Venue rules already exist.
3. **"Newest" sort** for quotes: small, optional. Cheapest first stays the default.
4. **Wording:** "Choose" / "Yes, select this assistant" instead of "Accept this quote" / "Yes, accept". "Select" sounds less
   like a booking. Browser and component tests would change with it.
5. **Application as steps** with one save per step. Same endpoints; no autosave.
6. **Eligibility list** hidden until approval, replaced by the progress timeline. Eligibility rules do not change.

Not in the mockups because the data does not exist: photos, ratings, reviews, completed jobs, response times,
verification of experience, a review timeline or how the reviewer will get in touch. Note for you: with phone removed,
**email is the only way Qyou has to arrange the manual identity review**, and the app does not say how that happens.

## Components

- **Reuse (restyle):** `Button`, `TextField`, `Alert`, `PasswordField`, `LimitationNotice`, `useApiAction`, form logic in the
  request, quote and assistant forms, `states.tsx`, `Pagination`, eligibility badges, category icons.
- **Replace:** global tokens, `SiteHeader`, footer, home hero and search, category cards, `AssistantCard`, quote list,
  `Checklist` + `Section` stack, `StatusBanner`, `StatusPill`.
- **Introduce:** `PageShell` with skip link, `MobileTabBar`, `MenuSheet`, `Card`, `Field` family (select, textarea, choice card,
  chip group), `StepProgress`, `Timeline`, `QuoteCard`, `ConfirmDialog`, `SummaryRail`, `Avatar`, `Skeleton`, `EmptyState` v2,
  `ErrorState`, route `loading.tsx` / `error.tsx`.

## Implementation sequence (after approval)

1. Tokens, fonts, buttons, fields, alerts; restyle without moving pages.
2. Shell: header, menu, tab bar, footer, skip link; loading, error and empty states.
3. Home and category entry points.
4. Request creation (with venue picker if approved), request list and detail.
5. Quote comparison and confirmation (with the API extension if approved).
6. Assistant application and dashboard, then discovery, profiles and assistant job pages.
7. Account, authentication and admin review pages.
8. Accessibility and responsive pass at all widths; update browser tests; full verification.

Each step keeps the tests green. Business rules, authorization and the API (except item 1) do not change.
