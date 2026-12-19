<div align="center">

<img src="public/logo.svg" width="96" height="96" alt="Listo logo">

# Listo

**A beautiful, offline-first to-do list for your computer and your phone.<br>Reminders, recurring tasks and a calendar. Share lists with anyone, with no server and no account.**

![Status: work in progress](https://img.shields.io/badge/status-work%20in%20progress-f59e0b?style=flat-square)
![License: MIT](https://img.shields.io/badge/license-MIT-6d5dfc?style=flat-square)
![Platforms](https://img.shields.io/badge/platforms-Web%20·%20Windows%20·%20macOS%20·%20Linux%20·%20Android%20·%20iOS-22c55e?style=flat-square)
![Made with React](https://img.shields.io/badge/React-19-61dafb?style=flat-square)

[**Open the web app →**](https://unnse.github.io/listo/) &nbsp;·&nbsp; [**Download for desktop →**](https://github.com/uNNse/listo/releases)

</div>

> [!WARNING]
> **🚧 Work in progress.** Listo is under active development. Things will change, break and (hopefully) get better.
> Use *Settings → Export backup* now and then while we're still in early days.

<p align="center">
  <img src="docs/screenshots/desktop-light.png" alt="Listo on desktop: task list and task details with time, reminder and repeat" width="100%">
</p>

<p align="center">
  <img src="docs/screenshots/mobile-light.png" alt="Listo on a phone" width="24%">
  &nbsp;
  <img src="docs/screenshots/mobile-dark.png" alt="Task details on a phone, dark theme" width="24%">
  &nbsp;
  <img src="docs/screenshots/desktop-dark.png" alt="Completed view with streak and weekly stats, dark theme" width="48%">
</p>

<p align="center">
  <img src="docs/screenshots/calendar.png" alt="Calendar view" width="49%">
  <img src="docs/screenshots/palette-dark.png" alt="Command palette" width="49%">
</p>

## ✨ Features

**Plan**
- **Smart quick-add.** Type `Gym tomorrow 7:30 every week !2 #health` and you get a task due tomorrow at 7:30 that repeats weekly, with medium priority and the tag `health`
- **Due dates and times, reminders and recurring tasks** (daily, weekdays, weekly, monthly, yearly)
- **Subtasks, notes, tags, priorities.** Move tasks between lists or duplicate them
- **Lists**, each with an emoji, a color and a progress ring

**See**
- **Today** (overdue tasks listed separately), **Upcoming** (grouped by day), **Calendar** (month view), **All**, **Completed**
- **Progress stats:** streak 🔥, tasks done in the last 7 days, total done
- **Search**, and a **command palette** (`Ctrl+K`) to jump to any task, list or action
- **Sorting** by your own order (drag & drop), due date, priority or A → Z

**Get reminded**
- **System notifications** with **✓ Done** and **⏰ Snooze 10 min** buttons right in the notification
- **App icon badge** showing how many tasks are due today (installed app)
- **Export to calendar (.ics)**, including reminders and recurrence, for Google, Apple or Outlook calendars

**Feel**
- Clean, calm design with light and dark themes, 8 accent colors, smooth animations and confetti 🎉 when you finish a list
- **Phone gestures:** swipe right to complete, swipe left to delete, drag the handle to reorder
- **Keyboard shortcuts:** `N` adds a task, `/` searches, `Ctrl+K` opens the palette, `Esc` closes
- **English and Polish** (switch in Settings)

**Own your data**
- **Offline-first.** Everything is stored on your device. No accounts, analytics or tracking
- **Serverless sharing** via link or QR code (see [How sharing works](#-how-sharing-works-without-a-server))
- **Backup** export and import (JSON), **undo** after deletes, sync between open tabs

### Quick-add syntax

| You type | Result |
| --- | --- |
| `#work` | tag `work` |
| `!1` `!2` `!3` (or `!` `!!` `!!!`) | low / medium / high priority |
| `today`, `tomorrow` | due date |
| `mon` … `sun`, `friday` | next occurrence of that weekday |
| `@24.12`, `@2027-01-15` | exact date |
| `15:30`, `at 7:00`, `3pm` | time (today, or tomorrow if that time has passed) |
| `every day`, `weekdays`, `every week`, `monthly`, `yearly` | repeat |

Polish works too: `dziś`, `jutro`, `pojutrze`, `pon` … `nd`, `o 9:00`, `codziennie`, `w dni robocze`,
`co tydzień`, `co miesiąc`, `co rok`.

## 🔔 How reminders work

Listo has no server, so there is nothing that can "push" a notification to you. Instead:

- **Web app / installed PWA:** reminders fire while Listo is open, either in a tab or as the installed
  app running in the background. Turn them on in *Settings → Notifications*.
- **Desktop app:** notifications go through your operating system's notification center.
- **Always-on reminders on any phone:** use *⋮ → Add to calendar (.ics)* on a list, or *Settings → Export
  all to calendar*, and import the file into your calendar app. Your phone's calendar then handles the
  reminders, even when Listo is closed.

## 🔗 How sharing works without a server

When you press **Share**, Listo packs the whole list into a compact format, compresses it with
[lz-string](https://github.com/pieroxy/lz-string) and puts it in the link's **`#fragment`**:

```
https://unnse.github.io/listo/#share=N4IgbiBcCMA0IDsogHIEMAEBnALmgTji…
```

Browsers **never send the part after `#` to a server**, so the list only travels inside the
message you send. Whoever opens the link sees a preview and can add the list to their own device.
You can send it through any messenger, by email, or as a **QR code** you scan from your phone.
In the desktop app, paste a link into *Settings → Import a shared link* or into `Ctrl+K`.

There's nothing to host and nothing to pay for. The web app is a set of static files served for
free by GitHub Pages.

> Shared links are **copies**, not live sync. Real-time collaboration (peer-to-peer, still with no
> server of our own) is on the [roadmap](#-roadmap).

## 📲 Install it

| Platform | How |
| --- | --- |
| **Windows** | [Download](https://github.com/uNNse/listo/releases) `Listo_…_x64-setup.exe`, or install the web app from Chrome/Edge |
| **macOS** | [Download](https://github.com/uNNse/listo/releases) `Listo_…_universal.dmg` (Intel + Apple Silicon) |
| **Linux** | [Download](https://github.com/uNNse/listo/releases) the `.AppImage`, `.deb` or `.rpm` |
| **Android** | Open the [web app](https://unnse.github.io/listo/) in Chrome → ⋮ → *Install app* |
| **iPhone / iPad** | Open the [web app](https://unnse.github.io/listo/) in Safari → Share → *Add to Home Screen* |

> The desktop installers are not code-signed yet. Windows may show a SmartScreen prompt
> (*More info → Run anyway*). On macOS, right-click the app → *Open* the first time.

## 🛠 Development

Requires **Node.js 20+**. The desktop app also needs **[Rust](https://rustup.rs)** and the
[Tauri prerequisites](https://tauri.app/start/prerequisites/).

```bash
git clone https://github.com/uNNse/listo.git
cd listo
npm install
npm run dev          # web app at http://localhost:5173
npm test             # unit tests (Vitest)
npm run build        # type-check and build into dist/
npm run tauri dev    # desktop app in development mode
npm run tauri build  # desktop installers for your OS
```

### Tech stack

- [React 19](https://react.dev) + TypeScript, bundled with [Vite](https://vite.dev)
- [vite-plugin-pwa](https://vite-pwa-org.netlify.app) with a custom service worker (offline support, notification actions)
- [Tauri 2](https://tauri.app) for the native desktop apps
- [lz-string](https://github.com/pieroxy/lz-string) for share links, [qrcode](https://github.com/soldair/node-qrcode) for QR codes
- Hand-written CSS with custom properties (no UI framework), plus `localStorage` for persistence

### Project structure

```
src/
  App.tsx              app shell: views, header, quick-add, task list
  components/          Sidebar, TaskItem, TaskDetail, CalendarView, StatsCard, CommandPalette, dialogs
  store.ts             state, persistence, undo, recurring-task logic
  parse.ts             quick-add parser
  reminders.ts         reminder scheduling and notifications
  recurrence.ts        next date for repeating tasks
  share.ts             serverless share links
  ics.ts               calendar (.ics) export
  stats.ts             streak and weekly stats
  platform.ts          web and desktop (Tauri) integration
  sw.ts                service worker
  i18n.ts              English & Polish strings
src-tauri/             native desktop shell (Rust)
```

Every pure module has a `*.test.ts` file next to it.

**CI/CD:** every push to `main` runs the tests, builds the web app and publishes it to GitHub Pages.
Pushing a tag like `v0.3.0` builds the desktop installers for Windows, macOS and Linux and attaches
them to a GitHub release.

## 🗺 Roadmap

- [x] Lists, tasks, subtasks, notes, tags, priorities, due dates
- [x] Smart views, search, sorting, drag & drop reordering
- [x] Installable PWA with offline support
- [x] Serverless share links and QR codes
- [x] Light / dark themes, accent colors, EN / PL
- [x] Due times, reminders and notifications (with Done / Snooze)
- [x] Recurring tasks
- [x] Calendar view and statistics
- [x] Swipe gestures and touch drag & drop
- [x] Command palette
- [x] Calendar (.ics) export
- [x] Native desktop apps with Tauri
- [ ] Live collaboration over WebRTC (peer-to-peer, no backend)
- [ ] Optional sync through your own storage (e.g. a GitHub Gist or WebDAV)
- [ ] Native mobile builds for app stores
- [ ] Desktop extras: tray icon, global quick-add hotkey, autostart
- [ ] More languages

Ideas and feedback are very welcome. [Open an issue](https://github.com/uNNse/listo/issues).

## 🤝 Contributing

Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) to get started.

## 📄 License

[MIT](LICENSE) © 2026 uNNse
