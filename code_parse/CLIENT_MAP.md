# Client Functionality Guide

This guide records approximate responsibilities, relative ordering, and searchable code anchors. It is not tied to particular snapshots, line numbers, build IDs, or historical offsets. Modules may overlap, split, or move; the ordering below is for navigation, not the result of a complete semantic audit.

## Locating Code

Search for stable method names, configuration keys, or text first, then read a few dozen surrounding lines. Do not depend on short obfuscated class names or assume that a heavily changed region is unrelated to gameplay.

```sh
# Replace FILE with the path to the raw client snapshot.
python3 client_slice.py --list
python3 client_slice.py FILE --section zenith --before 1 --after 40
python3 client_slice.py FILE --find 'GetSpeedModifier() {' --before 2 --after 18
python3 client_slice.py FILE --section garbage --after 35
```

- The tool searches afresh each time; it does not use historical line numbers or offsets.
- `--section` reads around the anchor, not the entire module. The anchor may be inside the module rather than at its start.
- `--find` is a case-sensitive literal string, not a regular expression. Method names may appear in both definitions and calls, so inspect the matching locations.
- A missing anchor produces an error. Multiple matches are listed without silently selecting one. After checking them, use `--occurrence N` to select explicitly.
- Defaults: 3 lines before, 20 lines after, and 400 characters per line. Limits: 200 lines and 2000 characters per line. Scanning is read-only; it neither runs JS nor accesses the network.
- `client_sections.json` stores only functional IDs, descriptions, and anchors. Anchors may change between versions; replace outdated ones after inspecting the context.

## Approximate Functional Sections

The following is a rough ordering from libraries and the rules engine to UI and rendering components. The purpose of obfuscated regions is not fully established; some can only be approached through adjacent code.

| ID | Approximate responsibility | Search anchor | Navigation notes |
| --- | --- | --- | --- |
| `libraries` | Bundled core and third-party libraries, including rendering infrastructure; individual libraries have not been mapped. | `"_owner"` | Entry point within the section; verify the context. |
| `library-adapters` | Easing, drawing adapters, QR code libraries, and supporting wrappers. | `"bezier x values must be in [0, 1] range"` | Entry point within the section; verify the context. |
| `config` | Build information, global switches, environment configuration, and copyright notice strings. | `supporter_specialthanks_goal:` | Entry point within the section; verify the context. |
| `particles` | Particles, beams, rendering helpers, base objects, and random number utilities. | `.ParticleManager = class` | Entry point within the section; verify the context. |
| `game-shell` | Game instance assembly, subsystem wiring, and shared base classes. | `createGameHolder:` | Entry point within the section; verify the context. |
| `constants` | Game constant tables: pieces, rotation, attacks, Zenith tasks and fatigue, modes, and display text; not merely UI data. | `minocolors:` | Entry point within the section; verify the context. |
| `replay-actors` | Replay and event-stream infrastructure, board actors, and timers. | `static SLOWEST_PROVISION_SPEED =` | Entry point within the section; verify the context. |
| `garbage` | Attack and garbage management: sending, receiving, cancellation, hole selection, Windup, and garbage entry. | `AddPendingGarbage: function` | Entry point within the section; verify the context. |
| `bags` | Random bags and piece sequence generation, including Zenith cancellation-penalty bags. | `static BagList =` | Entry point within the section; verify the context. |
| `board` | Board operations, cell and garbage counting, spawning, and legality checks. | `CountGarbageLinesNoPerma: function` | Entry point within the section; verify the context. |
| `game-helpers` | Mixed helpers for game constants, counters, falling pieces, input, effects, and interaction events. | `UpdateCounter:` | Entry point within the section; verify the context. |
| `game-state` | Game state initialization, start/end handling, and drawing-related management. | `lastpiece:` | Entry point within the section; verify the context. |
| `input` | Input, controls, and synchronization modules. | `_KeyDown(` | Entry point within the section; verify the context. |
| `clears` | Line clears, Spin/B2B/combo attack calculation, frame updates, danger warnings, and evaluation helpers. | `ClearLines: function()` | Entry point within the section; verify the context. |
| `engine-helpers` | Audio, statistics, scheduled tasks, single-player/survival helpers, and related managers; locate specific methods as needed. | `static tetrominoes =` | Entry point within the section; verify the context. |
| `targeting` | Target selection management. | `static ELIMINATION =` | Entry point within the section; verify the context. |
| `tutorial` | Tutorial state updates. | `TutorialMoveLeft() {` | Entry point within the section; verify the context. |
| `undo` | Undo helpers and board effect code; not an exhaustive gameplay classification. | `Enable:` | Entry point within the section; verify the context. |
| `zenith` | Core Zenith rules: rank, XP, altitude, protection, fatigue, revivals, r2P, and related mechanics. | `static FloorDistance =` | Entry point within the section; verify the context. |
| `options` | Option definitions, game initialization, and mode-specific behavior, including starting garbage for reversed mods. | `static OptionsList =` | Entry point within the section; verify the context. |
| `obfuscated` | Heavily obfuscated logic, string decoders, and classes; purpose not fully established, so do not assume it is unrelated to gameplay. | `SpectateGame() {` | Anchor in an adjacent method preceding the obfuscated block, not in the block itself; inspect context to determine boundaries. |
| `ribbon` | Network connections, message batching, and Ribbon close codes. | `static _CACHE_MAXSIZE =` | Entry point within the section; verify the context. |
| `settings` | User setting defaults, key bindings, and settings helpers. | `controls:` | Entry point within the section; verify the context. |
| `dom` | General UI utilities for DOM access, time/text formatting, notifications, and dialogs. | `"&apos;"` | Entry point within the section; verify the context. |
| `identity` | Device identity handling, heavily obfuscated modules, and account/XP helpers; internal boundaries require further investigation. | `"NumpadEnter" ===` | Anchor in an internal event handler, not at the start of the device module or decoder. |
| `loading` | Resource loading state, startup preparation, and UI helpers. | `"chargingchange"` | Entry point within the section; verify the context. |
| `room-options` | Rank/country data, statistic slots, room presets, and settings form generation. | `"Andorra"` | Entry point within the section; verify the context. |
| `boot` | Page sizing/scaling, startup and login, account data loading, desktop integration, and error reporting. | `"contain"` | Entry point within the section; verify the context. |
| `controls` | Volume/settings interactions, input devices, and menu navigation. | `keybind_request").classList.remove("hidden")` | Entry point within the section; verify the context. |
| `menus` | Main menu routing, supporter/store UI, settings and ranked entry points, and matchmaking restriction notices. | `"zen_count"` | Entry point within the section; verify the context. |
| `achievements` | Achievement/leaderboard page helpers, notifications, and other menu interactions; a rough grouping requiring specific DOM IDs for navigation. | `"Supporter Gift"` | Entry point within the section; verify the context. |
| `audio` | Music metadata, WebAudio playback, sound effects, BGM, and playlist logic. | `"INTERFACE"` | Entry point within the section; verify the context. |
| `profile` | Player profile panels and related UI utilities. | `"tetra_modal"` | Entry point within the section; verify the context. |
| `network` | Network services and data handling for room/player lists. | `"/ribbon"` | Entry point within the section; verify the context. |
| `background` | Zenith background tiles, image paths/layouts, floor backgrounds, and extensive presentation configuration data. | `["Arena_A1-A2", 0, 4096]` | Entry point within the section; verify the context. |
| `presentation` | Game presentation and spectator layouts, Zenith altitude display prediction, and Hyperspeed animations. | `inactiveGames =` | Entry point within the section; verify the context. |
| `multiplex` | Multiple game instance coordination, KO/elimination events, Duo presentation, and ready states. | `static HOLDERWIDTH =` | Entry point within the section; verify the context. |
| `rooms` | Online rooms, matchmaking/league, game sessions, room configuration, and chat. | `MMONLY:` | Entry point within the section; verify the context. |
| `scoreboard` | Zenith scoreboard layout/rendering, including disputed-player handling. | `focused:` | Entry point within the section; verify the context. |
| `notifications` | Social notification templates and presentation, including forfeit penalties and nullified matches. | `test: e => ({` | Entry point within the section; verify the context. |
| `social` | Social presence, friends, direct messages, online lists, and related interactions. | `social_tray").addEventListener("click"` | Entry point within the section; verify the context. |
| `mounts` | Page mounting, ad placements, and related helpers. | `"zen-try-sidebar"` | Entry point within the section; verify the context. |
| `effects` | Effect registration and implementation, color utilities, and particle/animation effects. | `utils:` | Entry point within the section; verify the context. |
| `render-utils` | Beams, animation, fonts, coordinate conversion, textures, and resource loading helpers. | `directionspeed:` | Entry point within the section; verify the context. |
| `minoskins` | Piece skin assets, connected-edge textures, and skin/actor base classes. | `CN_TLF:` | Entry point within the section; verify the context. |
| `boardskin` | Generic board skins, garbage queues, text, actors, tutorials, and related display components. | `"generic testing boardskin"` | Entry point within the section; verify the context. |
| `zenithskin` | Zenith-specific board skins, rank bars, mods, revival displays, and related components. | `.zenith.ns.Board = class extends` | Entry point within the section; verify the context. |

## Gameplay Navigation Details

These are search hints, not guaranteed unique matches. When checking a rule, examine its definition tables, initialization/overrides, and consuming logic together.

| Search hints | Approximate responsibility |
| --- | --- |
| `tetrominoes` | Piece shapes and color mappings. |
| `spinbonuses_rules`, `kicksets`, `cornerTable` | Spin rules, kick tables, and corner checks. |
| `scoring`, `garbage`, `finesse` | Scoring, attack constants, and finesse tables. |
| `zenithRevivePrompts` | Duo task pool: difficulty, IDs, targets, text, and restrictions. |
| `zenithReviveDecks` | Revival task combinations/decks. |
| `zenithFatigue` | Standard fatigue sequence data. |
| `zenithFatigueRevEx` | rEX fatigue sequence data. |
| `zenithFatigueRevDuo` and subsequent data | r2P fatigue and related data; narrow the search using configuration keys. |
| `garbagefavor`, `messiness_nosame` | Hole selection, diggability bias, and center-column restrictions. |
| `AwardLines(n, !0)`, `roundmode` | Rewards for sending attacks, server-side attack halving/slicing, and stochastic rounding. |
| `windupwaituntil` | Windup segment capacities, queuing, and delivery timing. |
| `AddPendingGarbage` | Altitude/cancellation penalties, protection, receive multipliers, and incoming queues. |
| `FightLines` | Cancellation, extra cancellation multipliers, attack task progress, and XP. |
| `TakeAllDamage` | Garbage rise, messiness protection, hole changes, and cancellation-penalty reduction when taking garbage. |
| `case "zenith"` | Penalty-bag thresholds, VL scaling, and the one-time i5 piece. |
| `CountGarbageLinesNoPerma` | Counting rows containing gb cells. |
| `stalepieces` | The penalty triggered when the piece counter reaches 75. |
| `stats.zenith`, `zenith` | Initial Zenith state; not necessarily the final configuration for every mode. |
| `ClearLines`, `lastclearwasdupe`, `cancelstreak` | Line-clear calculation, AS repetition penalties, B2B, and cancellation-streak adjustments. |
| `ProcessHesitatedAttacks` | Frame-loop scheduling; an important entry point for tracing attack-processing order. |
| `WarningSiren` | Red warnings and garbage danger icons; not necessarily equivalent to targeting-weight protection. |
| `FloorDistance`, `SpeedrunReq`, `TargetingGraceRevEx` | Static tables and setup for floors, gravity, Hyperspeed, protection, and revivals. |
| `climb_pts`, `promotion_fatigue` | Rank, XP, rank skipping, protection, passive altitude gain, and smoothed release of altitude bonuses. |
| `targetinggrace`, `gracestillmessy`, `garbagephase` | Floor changes, protection decay, messiness, delays, danger, fatigue, and event processing; inspect specific branches. |
| `AwardKill`, `AwardLines`, `GiveClimbPts`, `GiveBonus`, `GetSpeedModifier` | Altitude rewards for attacks/kills, XP, protection gains, and the r2P altitude modifier. |
| `TINT_GRADIENT` and related helpers | Altitude colors and background helpers embedded within the gameplay class. |
| `IncapacitateSelf/Other`, `GetPromptsList`, `IncrementPrompt`, `Revive*` | Incapacitation, task selection/progress, and revivals. |
| `AfterLineClear`, `AttackAlly`, `ReceiveAttack` | Mode-specific post-clear behavior and attacks involving an ally. |
| `OptionsList`, `zenith_mods` | Option defaults, initialization, and mode overrides. |

## Interpretation Limits

- Replay/state handling, core rules, mode initialization, and visual effects may be adjacent. Do not skip an entire area as noise.
- Revival tasks and fatigue sequences in constant tables are part of gameplay logic, not merely display text.
- Display-side altitude prediction and XP-bar animation are not the actual gameplay calculation. Server-provided values may also override defaults.
- Heavily obfuscated blocks have not been fully reconstructed. This guide does not establish their precise purpose or whether they affect gameplay.
