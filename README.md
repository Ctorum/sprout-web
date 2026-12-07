This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

Sprout needs the `sprout-api` backend running.

```bash
bun install
bun dev
```

Open [http://localhost:3000](http://localhost:3000) and log in or create an account.

| Variable | Default | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8080` | Base URL of the API. Inlined at build time. |

The API must allow the web origin through `CORS_ORIGIN`.

Checks, also run by `.github/workflows/ci.yml`: `bun run lint`, `bun run typecheck`, `bun run build`.

## Structure

Everything lives under `app/[lang]/`.

- `(app)/` holds the signed-in pages inside the navigation shell: Home, `goals`, `accounts`, `investments`, `debts`. Each page owns its folder and its dictionary key (`goalsPage`, `accountsPage`, `investmentsPage`, `debtsPage`). `(auth)/` holds `login` and `register`.
- `data.ts`: scopes and API types.
- `api.ts`: `api<T>(path, { method, body })` unwraps the response envelope and throws `ApiError` (`status`, `message`, `detail`, `retryAfter` in seconds when the response has `Retry-After`; status `0` means the server was unreachable or did not answer within 30 seconds). A 401 on an authenticated request clears the session, and `SessionGuard` then does a full reload to the login page.
- Signing in and out are full page loads on purpose: Next keeps visited routes mounted (Cache Components), so this is what drops the previous session's forms and data.
- `store.ts`: the token and the selected scope in `localStorage` (`useToken`, `useScope`, `writeStored`).
- `useResource.ts`: `useResource<T>(path)` returns `{ data, error, loading, reload }`; `useScopeData()` adds `scope` and reads `/scopes/{scope}`. `reload` keeps the current data on screen while refetching.
- `ui.tsx`: `Button`, `Field`, `Select`, `Form`, `Dialog`, `FormDialog`, `ConfirmDelete`, `Notice`, `LoadError`, `Skeleton`. `Form` handles the pending state and turns errors into dictionary text. A dialog can still be dismissed with Escape while its request runs, so `onDone` is skipped then and `onSubmit` must do its own `reload()`; pass `errors={{ 409: ... }}` to word a status for one screen, or throw `FormError` with a translated message.

Server `detail` messages are not shown, because they are not translated.

## Internationalization

Routes are prefixed with the locale: `/en` and `/pt`.

- `proxy.ts` redirects unprefixed paths using the `lang` cookie, then the `Accept-Language` header, then `en`. Visiting a locale route refreshes the cookie.
- Translations live in `app/[lang]/dictionaries/{en,pt}.json`. Read them with `getDictionary()` from `app/[lang]/dictionaries.ts`.
- To add a locale, add its JSON file, register it in `dictionaries.ts` and in `locales` inside `proxy.ts`, and add it to the language list in `app/[lang]/Preferences.tsx`.
- Every user-facing string goes through a dictionary. Keep both files in sync.

## Code Conventions

- **No comments in code.** Never write comments inside source files (`.ts`, `.tsx`, `.css`). Make names and structure explain intent. Put explanations here in the documentation instead.
- Colors, spacing and type tokens are defined in `app/globals.css`. Neutrals are tinted navy (hue 265); `grow` (green) marks progress and gain, `info` (violet) marks labels and plan lines, `debt` (coral) marks shortfalls. Use the semantic token utilities (`bg-surface`, `text-muted`, `bg-grow`) rather than raw colors.
- Themes: light is the default; dark applies through `data-theme="dark"` on `<html>`. A script in `app/[lang]/layout.tsx` sets it before paint from `localStorage` (`theme`) or the system preference, and the toggle in `Preferences.tsx` updates both.
- Goal progress comes from the API (`goal.progress`); the web app does not recompute it. Currency and dates are formatted in `app/[lang]/format.ts`; keep `Intl` options explicit so server and browser output match.
- Every colored gain/loss or debt/credit signal also carries a sign, icon or text, so color is never the only cue.
- Product and design context: `PRODUCT.md`.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans)

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
