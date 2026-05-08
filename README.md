# Futures Room

Mobile-first meeting MVP for private @futures creator sessions using the public Jitsi Meet iframe API.

## Stack

- Vite + React + TypeScript
- Tailwind CSS
- React Router
- Jitsi iframe API (`https://meet.jit.si/external_api.js`)
- No backend, no database, no auth

## Local run

1. Install dependencies:

```bash
npm install
```

2. Start dev server:

```bash
npm run dev
```

3. Open the shown local URL (usually `http://localhost:5173`).

## Build and preview

```bash
npm run build
npm run preview
```

## Deploy to Vercel (free tier)

1. Install Vercel CLI once:

```bash
npm i -g vercel
```

2. Deploy:

```bash
vercel
```

3. For production deployment:

```bash
vercel --prod
```

`vercel.json` includes SPA rewrites so `/room/...` refresh works.

## Shareable invite URL format

Lobby-generated links use this contract:

```text
/room/<roomName>?name=<displayName>
```

Example:

```text
/room/futures-team-room?name=Tushar
```

## Product behavior

- Lobby validates display name before joining.
- Display name is saved in `localStorage` key: `futures-room-display-name`.
- Meeting page redirects to lobby if `name` is missing.
- Jitsi script is loaded safely with loading and error states.
- Jitsi API instance is disposed on component unmount.
- Meeting starts muted (audio + video), prejoin disabled best-effort.

## Limitations

- Uses public Jitsi (`meet.jit.si`), so advanced customization and strict branding controls may be ignored by upstream server behavior.
- Embedded experience depends on browser permissions and network quality.
- Some mobile browsers can still show prompts or behavior outside iframe control.

## Emergency fallback (if iframe embed fails)

If the embedded meeting does not load, open direct room URL:

```text
https://meet.jit.si/<roomName>
```

For the default team room:

```text
https://meet.jit.si/futures-team-room
```

You can still ask participants to set their display name manually inside Jitsi if needed.
