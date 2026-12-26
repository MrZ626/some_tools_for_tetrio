# QP2 Lab

Open [QP2-Doc.html#lab](../QP2-Doc.html#lab) directly or serve docs as static files. The scripts are classic scripts for file URL support. Run the headless engine suite with `node --test tests/qp2.test.cjs` from the repository root.

## References and scope

Checked [ZTC 7c5d614](https://github.com/26F-Studio/ZTC/tree/7c5d614825df1dbef73d030d3d89f70606613ada) before implementation. `brikPlayer.lua` documents directional takeover, repeated horizontal movement, soft drop and timing defaults. No license file was found in that checkout. This is an independent implementation of those behaviors. No Lua, UI or assets are bundled. The 122/26/26 ms defaults round to 73/16/16 integer ticks at 600 Hz. Zero repeat interval means immediate travel. The last direction pressed wins by default and releasing it reactivates the opposite held direction.

The rule references are the QP2 document, the local static client snapshot (Zenith Update, AwardLines, AwardKill, AddPendingGarbage, FightLines, ClearLines) and the Lab specification. No client code is executed or needed at runtime.

## Reproduce a result

1. Pick modifiers first. Upright mods stack. Picking a reversed mod starts a separate run with that mod alone. New run sets the seed and initial conditions. Edit state changes an existing branch without advancing time.
2. Save a snapshot. Queue an 11-point hit and step one frame. The three Windup segments enter the red queue after 60, 90 and 120 more frames at floor 1. Open an event to inspect the arithmetic. Replay reruns the input history from an ancestor snapshot through the current tick. Load forks that history and stays paused.
3. For a negative-rank experiment use the EX 6000 preset, advance 89 frames, set Raw XP to 11 in Edit state and step one frame. Ordinary ranks have no artificial cap. Only reversed Duo enforces its rank-4 cap.

The default keys are arrows for movement, soft drop and clockwise rotation, Z for counterclockwise, A for 180°, C for hold, Space for hard drop, P for play/pause and period for the next frame. The palette can also paint individual cells while paused. Close the settings dialog before controlling the board.

## Playfield and controls

- Pieces spawn with the bottom edge of the lowest occupied cells touching the roof, just above row 20 (row 14 in reversed Volatile). A run ends only when an occupied cell blocks a new piece at spawn. Locking above the roof, incoming rows, solid rows and rAS penalties can raise the stack without ending the run. Storage and rendering expand above the roof.
- After a piece clears lines, the next piece moves up one row at a time until it fits. This also applies to Hold on that turn and to delayed rMS entry. Every physical placement updates this protection. Quick events do not change it.
- In research mode the active piece's rotation center is marked by a white square one tenth of a cell wide. It sits at a grid intersection for I and O and at a cell center for the other pieces, including I5.
- Holding instant soft drop or playing with rGV 20G checks the landing before the first horizontal move and after every cell, including zero-interval repeats. Falling into a gap can stop a sweep. Only the rule frame advances lock delay.
- The background tracks the exact altitude using the guide's tower view. Below zero the background turns black. Pausing shades the entire play area except during board painting. Editing and the transport controls remain available.
- Lab extension for negative ranks. The supplied client snapshot allows negative passive climb and stores negative sends, but only releases a positive height buffer. The Lab releases either sign at 10% per frame, capped at 10 m in magnitude, with the final 0.05 m or less released together. Altitude and the buffer accept signed values in the editor.
- Pick mods inside the playfield before starting. After playback or stepping begins, icons in the upper right show the locked selection. Reset keeps the seed and returns to the picker. Clear removes all mods.
- Hold and the main preview use the playfield cell size. The default is five previews. Research mode adds a second list of smaller previews. Predictions beyond the current bag use a copy of the random stream and can change if the cancellation penalty changes. Zero previews hides both lists. Reversed No Hold limits the entire preview to one piece.
- Research mode starts off. It also suspends automatic fall and lock delay, including under Gravity and Freefall. Manual drops and the rest of the clock still work. Snapshots and input replay preserve the switch.
- During the 70-frame rMS clear delay, press and hold Hold or a rotation key. On entry, the simulator applies Hold, the most recently pressed rotation still held, then any due movement. Releasing a key before entry cancels that input.
- Placed pieces fade over 20 frames in IN and rIN. Every five seconds IN reveals the board and fades it over one second. The brighter of the two effects wins. In rIN only the top three garbage rows remain visible. Board editing reveals hidden cells.
- Digging in rDH lights the playfield border while BLIGHTED is active. The glow stays steady when paused or when reduced motion is requested.
- Hold the B2B shortcut to increase B2B and build Surge without stepping. Use Single to release Surge on the next rule frame. This shortcut is disabled in rDH.
- Below Hold, only the latest clear and positive combo, B2B and Surge values appear. Three overlapping squares form the twelve-point Surge icon. It rotates with simulation time, stays still on pause and respects reduced motion. rAS uses its own color and opacity curve.
- The booster shows XP to two decimals and altitude to one. The inspector keeps extra precision. Pausing keeps the current music. Top out or reset returns to F0. Expert and every reversed mod enable the extra track.
- While painting with the playfield focused, use the arrow keys to move, Space to paint, Delete to erase and Escape to finish. The latest clear is independent of the All-Spin penalty history and persists through non-clearing placements.
- The red meter separates incoming packets with wide gaps. A packet stays visually intact while some of its rows are rising. The blue grace meter and each green cancel-streak column are a quarter cell wide. One point occupies one cell, including on the short board. The green meter fills up to three 20-point columns. The numeric readout retains the full streak.

## Simulated opponent and KOs

Both switches start off and work independently during a run. Parameter changes take effect when the input is committed. Reset keeps the switches and parameters and clears the running totals. Snapshots carry the accumulators, pending KOs, countdowns and random streams. Replay uses simulation time at any playback speed.

- Battle adds `RPM × weight / 3 / 3600` attack per frame. The integer accumulator retains fractional lines. Default base RPM is 60 (0–600). Setting it to zero suspends the opponent. Turning battle off clears its bank and timer. Previously issued hits still resolve.
- The Lab uses a three-second mean period. Stability (default 70%) scales uniform jitter from ±2.4 s at 0% to zero at 100%. At each wave the opponent sends whole lines in groups no larger than the batch size (default 4, range 1–16). Each group goes through the normal hit calculation with the opponent at the player's height. Grace, altitude rules, modifiers, rounding and Windup can change how many lines appear and when. The total sent counts raw lines.
- Simulated KOs use the player's Send amount after cancellation, before Duo sharing. Each frame drains `min(abs(height), 6200) / 2600 / 60` from charge, floored at zero. While charge exceeds 26, spend 26 and queue a KO after `0.62 + 1.98 × random²` seconds rounded up to a rule frame. Each KO grants the normal kill reward at maturity. The manual KO button stays independent.
- Difficulty is the chance of halving unspent charge once per active second (default 10%). Pending KOs survive a halving. Turning off simulated KOs clears pending KOs and charge. Wave timing, KO delays and halving use three independent seeded streams.

## Simulation conventions

- `controls.js` uses a bottom-up board, SRS kick offsets and a separate half-turn table. One placement per rule frame is allowed. A hard drop freezes the piece until that boundary. Key edges are ordered and held movement carries across spawns.
- `rules.js` advances one 60 Hz frame every ten input ticks. It processes due garbage, simulated waves, pending events in input order, gravity/lock, simulated KOs, the booster and timers. Adjacent manual hits represent one attacker. The shortcut PC is a double and the shortcut quad uses column index 4. Actual clears determine their geometry from the board.
- Network targeting is unknown and is not simulated. The independent bag, hole and rounding streams are local deterministic generators, not game seed or replay formats. The normal entry interval, clear bump and per-lock cap use configurable Lab defaults of 5 frames, 12 frames and 8 rows (`entryDelay`, `entryBump`, `cap`). Spawn, handling, garbage timing and unusual kick cases have not been verified against a live match.
- Duo models a mirror partner on a single board. Both contributors award XP and height while active. Backfire is modeled as the mirrored half-attack. The revive toggle bypasses tasks, including during the no-revive fatigue phase. Event mods and matchmaking are outside scope.
- `session.js` keeps inputs and snapshots in memory. Only validated preferences are persisted. `lab.js` owns the mounted controls, rendering and wall-clock budget. Music never reads or mutates a simulation random stream.
