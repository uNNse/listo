# Contributing to Listo

Thanks for wanting to help! Listo is a **work in progress**, so there is plenty to do.

## Getting started

```bash
npm install
npm run dev
```

Before opening a pull request, please make sure these pass:

```bash
npm test
npm run build
```

## Guidelines

- **Keep it light.** Listo has very few dependencies on purpose. Prefer a small, focused
  implementation over pulling in a large library.
- **Offline & private first.** Features must work without a network connection and must not send
  user data anywhere unless the user explicitly shares it.
- **Both screens matter.** Check your change on a narrow (phone) and a wide (desktop) window, in
  light and dark mode.
- **Translations.** Every user-facing string lives in `src/i18n.ts`. Add it to both `en` and `pl`
  (TypeScript will remind you).
- **Tests.** Pure logic (parsing, sharing, state helpers) should come with a Vitest test next to it.

## Ideas

Look at the [roadmap](README.md#-roadmap) and the
[open issues](https://github.com/uNNse/listo/issues). Issues labelled `good first issue` are a
great place to start.
