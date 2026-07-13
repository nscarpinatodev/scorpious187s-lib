# Scorpious187's Module Library

Shared base library for the Scorpious187 Foundry VTT module family. Provides:

- **Family theming** — the 24-theme catalog (+ a custom theme editor) previously duplicated in Quest Tracker and Customizable Shop, now driven by one world setting. Consumer modules register their legacy CSS-variable prefix and the library mirrors the canonical `--s187-*` values onto it, so existing stylesheets keep working unchanged.
- **Update notifier** — a GM-facing board that checks the [scorpious187-updates](https://github.com/nscarpinatodev/scorpious187-updates) repo for newer versions of any installed Scorpious187 module (auto-discovered by author, no per-module registration) with per-user skip / disable.
- **System presets** — one catalog of per-game-system currency, XP, HP, and creature-type handling (D&D 5e, PF1/PF2e, SF2e, SW5e, WFRP4e, Fallout 2d20, Shadowrun 5e, and more), extensible at runtime via `registerSystemPreset`.
- **Utilities** — logger factory, primary-GM election, socket router, DialogV2 helpers with legacy fallback, namespaced Handlebars helpers, Token HUD button injection, version-gated migrations, and a one-call module bootstrap.

## For players / GMs

Install it because another Scorpious187 module requires it. The only user-facing pieces are:

- **Family Theme** setting + **Custom Theme Editor** (module settings) — restyles every Scorpious187 window at once.
- The **update board**, which appears for GMs when one of the modules has an update or announcement. Each notice can be skipped for a version or muted per module.

## For module development

```js
const lib = game.modules.get('scorpious187s-lib').api;

// One-call bootstrap
const mod = lib.registerModule({
  id: 'my-module',
  helpersPrefix: 'my',
  templates: ['app.hbs'],
  settings: registerSettings,
  socket: { gm: { txnRequest: handleTxn }, player: { txnResult: showResult } },
  theme: { prefix: '--my-', windowClass: 'my-window' },
  api: () => ({ open }),
});

// Theming
lib.theming.ThemeManager.applyToElement(element, 'my-module');

// Systems
const preset = lib.systems.getSystemPreset();
await lib.systems.applyCoins(actor, { gp: 10 });
```

Update notices are read from `https://raw.githubusercontent.com/nscarpinatodev/scorpious187-updates/main/{moduleId}-update.json`.

## Installation

Manifest URL:

```
https://github.com/nscarpinatodev/scorpious187s-lib/releases/latest/download/module.json
```
