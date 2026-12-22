# Scorpious187's Module Library

Shared base library for the Scorpious187 Foundry VTT module family. Provides:

- **Family theming** — one theme catalog (+ a custom theme editor) for the whole family, driven by one world setting. It includes a scheme for every device and look of Scorpious187's HUD UI. Consumer modules register their legacy CSS-variable prefix and the library mirrors the canonical `--s187-*` values onto it, so existing stylesheets keep working unchanged.
- **Update notifier** — a GM-facing board that checks the [scorpious187-updates](https://github.com/nscarpinatodev/scorpious187-updates) repo for newer versions of any installed Scorpious187 module (auto-discovered by author, no per-module registration) with per-user skip / disable.
- **System presets** — one catalog of per-game-system currency, XP, HP, and creature-type handling (D&D 5e, PF1/PF2e, SF2e, SW5e, WFRP4e, Fallout 2d20, Shadowrun 5e, and more), extensible at runtime via `registerSystemPreset`.
- **Item display** — system-aware item stat blocks (damage, armor, bulk, rarity...), type labels and enriched descriptions, shared by the Shop and Loot Roller item views.
- **Utilities** — logger factory, primary-GM election, socket router, DialogV2 helpers, namespaced Handlebars helpers, Token HUD button injection, token distance, version-gated migrations, and a one-call module bootstrap.

## For players / GMs

Install it because another Scorpious187 module requires it. The only user-facing pieces are:

- **Family Theme** setting + **Custom Theme Editor** (module settings) — restyles every Scorpious187 window at once.
- **Match My HUD** (module settings, shown while Scorpious187's HUD UI is active, on by default) — each player's windows take the colors of the HUD device they are wearing, with their own HUD heading color and fonts, and follow it when they change it. Turned off, that player sees the Family Theme. A merchant given its own theme in Customizable Shop keeps it.
- The **update board**, which appears for GMs when one of the modules has an update or announcement. Each notice can be skipped for a version or muted per module.

## For module development

Declare the library under `relationships.requires` (minimum `0.4.0`), then import it from its one public file, by **relative path**:

```js
// my-module/scripts/lib.js — the only file that knows where the library lives
export * from '../../scorpious187s-lib/scripts/api.js';
```

```js
// my-module/scripts/main.js
import { registerModule, makeLogger, isPrimaryGM, getSystemPreset, applyCoins, ThemeManager } from './lib.js';

const log = makeLogger('my-module');           // usable from the first line

// One-call bootstrap: settings, Handlebars helpers, templates, socket routing,
// theming and the module's public API, each at the right lifecycle stage.
registerModule({
  id: 'my-module',
  helpersPrefix: 'my',
  templates: ['app.hbs'],
  settings: registerSettings,
  socket: { gm: { txnRequest: handleTxn }, player: { txnResult: showResult } },
  theme: { prefix: '--my-', windowClass: 'my-window' },
  api: () => ({ open }),
});

// Later (ready, render hooks, event handlers):
ThemeManager.applyToElement(element, 'my-module');
await applyCoins(actor, { gp: 10 });           // coins, the way the active system stores them
if (isPrimaryGM()) { /* the one GM client that should run world writes */ }
```

- `scripts/api.js` is the only supported import. Other files under `scripts/` may move between releases; the names `api.js` exports will not.
- Use a relative path. An absolute `/modules/...` import ignores Foundry's route prefix and fails on servers that set one.
- Importing gives you the library's code. Its settings, stylesheet and update board still come from the library being an **active** module, which `relationships.requires` guarantees.
- `api.js` loads without Foundry (plain browser page, Node), so a module's own tooling and tests can import files that depend on it. Windows are opened through functions (`openThemeEditor`, `openThemePicker`, `openUpdateBoard`) that load the application code on first use.

- `ThemeManager.activeThemeId()` is the family theme: the world's choice, safe to show in a form and save. A player matching their HUD may have another theme on screen; use `ThemeManager.getActiveTheme()` for anything about how it looks (`noteStyle`, `vars`). Never save that one's id to a world setting.
- When the HUD gains a look, add its palette to `scripts/theming/hud-themes.js`. Until then its wearers see the Family Theme.

What it exports:

| Area | Names |
| --- | --- |
| Bootstrap | `registerModule`, `LIB_ID` |
| Theming | `ThemeManager`, `registerTheming`, `unregisterTheming`, `getTheme`, `getAllThemes`, `getThemeChoices`, `THEME_CATEGORIES`, `THEME_VARS`, `HOOK_THEME_CHANGED`, `openThemeEditor`, `openThemePicker` |
| Systems | `SYSTEM_PRESETS`, `getSystemPreset`, `getSystemPresetList(filter?)`, `registerSystemPreset`, `detectSystemId`, `isStarfinder2e`, `applyCoins`, `applyXP`, `resolveHP`, `resolveCreatureType`, `currency.*` (wealth, change-making, item value, bill rounding, `formatPrice` for prices in real coins) |
| Item display | `extractItemStats`, `itemTypeLabel`, `itemRarity`, `rawItemDescription`, `enrichItemDescription`, `titleCase` |
| Utilities | `makeLogger` (`log`, `warn`, `error`, `debug`, `debugWarn`, `trace`, `guarded`), `primaryGM`, `isPrimaryGM`, `runAsPrimaryGM`, `makeSocketRouter`, `dialogs.*`, `registerHelpers`, `preloadTemplates`, `addTokenHudButton`, `tokenDistance`, `runMigrations`, `compareSemver`, `isNewerVersion` |
| Notifier | `openUpdateBoard` |

The same things are on `game.modules.get('scorpious187s-lib').api` (`registerModule`, `theming`, `notifier`, `systems`, `utils`) for macros and other modules. That object is published during the library's `init` hook, so it does not exist while a module's files are being evaluated — the reason family modules import instead.

Update notices are read from `https://raw.githubusercontent.com/nscarpinatodev/scorpious187-updates/main/{moduleId}-update.json`.

## Installation

Manifest URL:

```
https://github.com/nscarpinatodev/scorpious187s-lib/releases/latest/download/module.json
```
