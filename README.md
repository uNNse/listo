<div align="center">

<img src="public/logo.svg" width="96" height="96" alt="Listo logo">

# Listo

**A beautiful, offline-first to-do list for your computer and your phone.<br>Share lists with anyone, with no server and no account.**

![Status: work in progress](https://img.shields.io/badge/status-work%20in%20progress-f59e0b?style=flat-square)
![License: MIT](https://img.shields.io/badge/license-MIT-6d5dfc?style=flat-square)
![PWA](https://img.shields.io/badge/PWA-installable-22c55e?style=flat-square)
![Made with React](https://img.shields.io/badge/React-19-61dafb?style=flat-square)

[**Open the app →**](https://unnse.github.io/listo/)

</div>

> [!WARNING]
> **🚧 Work in progress.** Listo is under active development. Things will change, break and (hopefully) get better.
> Use *Settings → Export backup* now and then while we're still in early days.

<p align="center">
  <img src="docs/screenshots/desktop-light.png" alt="Listo on desktop (light theme)" width="100%">
</p>

<p align="center">
  <img src="docs/screenshots/mobile-light.png" alt="Listo on a phone" width="24%">
  &nbsp;
  <img src="docs/screenshots/mobile-dark.png" alt="Listo on a phone, dark theme, task details" width="24%">
  &nbsp;
  <img src="docs/screenshots/desktop-dark.png" alt="Listo on desktop (dark theme)" width="48%">
</p>

## ✨ Features

- **Clean, calm design** with light and dark themes, 8 accent colors and smooth animations, including a little confetti when you finish a list 🎉
- **One app for desktop and mobile.** It's a Progressive Web App, so you can install it on Windows, macOS, Linux, Android and iOS, and it works fully **offline**
- **Smart quick-add.** Type `Buy milk tomorrow !3 #home` and get a task due tomorrow, marked high priority and tagged `home`
- **Smart views:** Today (with overdue), Upcoming (grouped by day), All tasks, Completed
- **Lists** with an emoji, a color and a progress ring
- **Task details:** notes, subtasks, due date, priority and tags. You can also move a task between lists
- **Serverless sharing.** Share a list as a link or a QR code (see [How sharing works](#-how-sharing-works-without-a-server))
- **Sorting** by your own order (drag & drop), due date, priority or A → Z
- **Search** across titles, notes and tags
- **Undo** for deletes, **backup** export and import (JSON), sync across open tabs
- **Keyboard shortcuts:** `N` adds a task, `/` searches, `Esc` closes
- **English and Polish** (switch in Settings)
- **Private by design.** No accounts, analytics or tracking. Your data stays in your browser

### Quick-add syntax

| You type | Result |
| --- | --- |
| `#work` | tag `work` |
| `!1` `!2` `!3` (or `!` `!!` `!!!`) | low / medium / high priority |
| `today`, `tomorrow` | due date |
| `mon` … `sun`, `friday` | next occurrence of that weekday |
| `@24.12`, `@2027-01-15` | exact date |

Polish keywords work too: `dziś`, `jutro`, `pojutrze`, `pon`, `wt`, `śr`, `czw`, `pt`, `sob`, `nd`.

## 🔗 How sharing works without a server

When you press **Share**, Listo packs the whole list into a compact format, compresses it with
[lz-string](https://github.com/pieroxy/lz-string) and puts it in the link's **`#fragment`**:

```
https://unnse.github.io/listo/#share=N4IgbiBcCMA0IDsogHIEMAEBnALmgTji…
```

Browsers **never send the part after `#` to a server**, so the list only travels inside the
message you send. Whoever opens the link sees a preview and can add the list to their own device.
You can send it through any messenger, by email, or as a **QR code** you scan from your phone.

There's nothing to host and nothing to pay for. The app itself is a set of static files served
for free by GitHub Pages, and you can also run it from any static host or locally.

> Shared links are **copies**, not live sync. Real-time collaboration (peer-to-peer, still with no
> server of our own) is on the [roadmap](#-roadmap).

## 📲 Install it

| Platform | How |
| --- | --- |
| **Windows / macOS / Linux** | Open the app in Chrome or Edge, then use the install icon in the address bar or **Install app** in the sidebar |
| **Android** | Open in Chrome → ⋮ → *Install app* / *Add to Home screen* |
| **iPhone / iPad** | Open in Safari → Share → *Add to Home Screen* |

Once installed, Listo opens in its own window like a native app and works offline.

## 🛠 Development

Requires **Node.js 20+**.

```bash
git clone https://github.com/uNNse/listo.git
cd listo
npm install
npm run dev        # start the dev server at http://localhost:5173
npm test           # run unit tests (Vitest)
npm run build      # type-check and build into dist/
npm run preview    # serve the production build
```

### Tech stack

- [React 19](https://react.dev) + TypeScript, bundled with [Vite](https://vite.dev)
- [vite-plugin-pwa](https://vite-pwa-org.netlify.app) (Workbox) for offline support and installability
- [lz-string](https://github.com/pieroxy/lz-string) for share links, [qrcode](https://github.com/soldair/node-qrcode) for QR codes
- Hand-written CSS with custom properties (no UI framework), plus `localStorage` for persistence

### Project structure

```
src/
  App.tsx              app shell: views, header, quick-add, task list
  components/          Sidebar, TaskItem, TaskDetail, dialogs, icons
  store.ts             state, persistence, undo, pure update helpers
  parse.ts             quick-add parser (+ parse.test.ts)
  share.ts             serverless share links (+ share.test.ts)
  i18n.ts              English & Polish strings
  styles.css           design tokens, themes, layout, animations
```

Deployment is automatic: every push to `main` runs the tests, builds the app and publishes it to
GitHub Pages (see [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)).

## 🗺 Roadmap

- [x] Lists, tasks, subtasks, notes, tags, priorities, due dates
- [x] Smart views, search, sorting, drag & drop reordering
- [x] Installable PWA with offline support
- [x] Serverless share links + QR codes
- [x] Light / dark themes, accent colors, EN / PL
- [ ] Native desktop builds with [Tauri](https://tauri.app) (tiny `.exe` / `.dmg` / `.AppImage`)
- [ ] Native mobile builds (Tauri mobile or Capacitor) for app stores
- [ ] Live collaboration over WebRTC (peer-to-peer, no backend)
- [ ] Recurring tasks (every day / week / month)
- [ ] Reminders and notifications
- [ ] Touch-friendly drag & drop and swipe gestures on mobile
- [ ] Optional sync through your own storage (e.g. a GitHub Gist or WebDAV)
- [ ] Calendar view and statistics
- [ ] More languages

Ideas and feedback are very welcome. [Open an issue](https://github.com/uNNse/listo/issues).

## 🤝 Contributing

Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) to get started.

## 📄 License

[MIT](LICENSE) © 2026 uNNse
