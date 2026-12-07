# Space Match interaction prototype

Run from the repository root with `python -m http.server 8000`, then open http://localhost:8000/prototype/. Alternatively any static server works. No dependencies or build step. Test with `node prototype/core.test.mjs`.

Select Line or Fling before pressing Start/restart; both use seed 42. Line: drag through three matching items, tap to nudge. Fling: press a mineral, pull backward and release; matching contacts form one compact 2/3 object retaining the faster incoming velocity; the third contact completes refinement. Partial pairs must be refined before routing. In line mode drag a single item onto machine or cargo; in fling mode tap a mineral then tap its destination. drag stored items back to field or machine. Cargo slots may be replaced (old cargo returns to field). Carbon powers reactor, raw carbon + copper crafts fuel, iron repairs pirate damage. At energy/hull exhaustion cargo is sold automatically. No persistent progression yet.

Core is plain ECMAScript with explicit simulation steps and seeded RNG, independent of Canvas/DOM. Browser adapter uses Canvas and pointer events; alternate host can import core.mjs. This is a throwaway visual/interaction experiment, not final technology selection. Collision and balance tuning, gesture polish, second presentation adapter, automated browser tests and full architecture gates remain open. No dedicated engine physics, no production assets. Cargo size 8 for prototype.

Run `node prototype/build.mjs` to generate `dist/space-match.html`, a self-contained HTML file. The Prototype checks and Pages workflow also uploads this file as an Actions artifact when successful. Browser/phone interaction has not yet been manually verified.

## Hosted playtest

After GitHub Pages is enabled, the public prototype is served at https://wgabel.github.io/space-match-game/. In repository Settings → Pages → Build and deployment, select GitHub Actions as the publishing source. The workflow tests and packages changes on pull requests, then publishes only successful main-branch builds; documentation-only changes do not trigger deployment. Manual runs from main are also supported. No generated site files are committed. If Pages was enabled after the first main build, run the workflow manually from main.

Playtest iteration 2: lower starting and sustained ore density, stronger and longer flings, momentum-preserving compact pair collisions. Line mode retains its original merge interaction.

Playtest iteration 3: snooker-style reverse aiming with a direction and power preview. Only active player-launched impacts can merge or destroy items. Incompatible active impacts destroy both bodies, passive contacts bounce harmlessly. Matching collisions preserve shot velocity and eligibility until speed drops below the threshold or a wall is hit. Drag a mineral onto machinery, cargo or reserve to route in fling mode; a blue dashed line highlights the target. Alternatively tap a mineral then its destination. Pull back away from drop zones to aim. Line mode is unchanged.

Playtest iteration 4: a narrow company quota chute replaces the open bottom edge; minerals accumulate outside it. Feed 3 Fe tier 1 items through the physical aperture. Wrong items (including partial merges) add a strike and 3-credit fine; three strikes end the run. Missing quota items cost 5 credits each at settlement. Chute closes on completion. Cargo sells automatically; the results show gross sale, total fines, and net earnings (possibly negative). The prototype does not persist credits or enforce sector/engine access yet.

Playtest iteration 5: select Level 1 (Training, 3 initial ores, 5 s drops, cap 8), Level 2 (Standard, 6, 3 s, cap 14) or Level 3 (Busy, 9, 1.5 s, cap 22) before starting. Lower levels also reduce energy drain and delay pirate attacks. Drops arrive inside a marked intake zone without overlap, with a brief cosmetic landing animation; the visible top boundary reflects upward shots. No persistent level unlocks yet.

Playtest iteration 5 also replaces square minerals with faceted rock polygons. The same convex vertices drive drawing, actual edge collision, line obstruction and hit tests. Semi-merges have two overlapping polygon pieces. No rotational rigid-body physics yet. The single-file build also syntax-checks the actual inlined game script.

### P1 collision experiment

Wrong active shots now bounce singles intact or scatter incomplete pairs into their represented original quantities. Scatter is passive and does not create secondary merges; blocked placement falls back to intact bounce. Merge impacts use mass-weighted velocities with energy loss; contacts use mass-dependent impulses. Existing recipes, pullback launch speeds and run rules remain. This is a legacy quantity-model experiment, not yet full instance-level recipe migration. Actual heavy salvage items are not implemented; a headless heavy-mass fixture verifies the response. See ../PHYSICS_EXPERIMENTS.md.

P1 playtest follow-up: wrong quota bodies are retained; only active wrong shots count strikes. Completed merges become passive with capped residual speed, and semi-merges retain less velocity. This leaves correct quota deliveries and explicit routing consumption intact. Fragility is not implemented.

### P5c mixed crafting and comparative playtest

Choose Fling, Level 1, Stable merges and either Mixed recipes + processor or Mixed recipes · direct only before starting. Both use the same seed. Direct-only disables the processor; create fuel on the board with C+C+Cu. Fe+Fe+C makes steel. Three identical raw ores refine into an ingot or compressed carbon. Select or aim a partial to see missing ingredient and output options. Compare two runs using the same settings except recipe mode. Try direct fuel, repair, quota and cargo; note intuitive versus confusing collisions and whether congestion or fuel limits the run. Original recipes remains a four-tier comparison. Do not treat experimental values as final.

Press **Show playtest report** below the field before restarting (during or after a run). Copy the selected JSON and share it with feedback. It contains simulation duration, recipe mode, seed, completed recipes, processor fuel, successful/blocked scheduled intake, peak field bodies sampled at motion substeps, actual restored/wasted reactor energy, quota, repairs, cargo and settlement. Recipe IDs 1001/1002/1003 are Fe/Cu/C refinement, 1004 steel, 1005 fuel. A report is an on-demand local snapshot, not an upload or replay; no telemetry is transmitted. Restart clears the report. Automated checks do not replace phone playtesting.

### P6 engine restoration

Choose **Salvage · engine restoration** and Start. This selects fling mode and disables the processor. A damaged engine (ENG ×), an iron ingot (Fe 2) and a copper ingot (Cu 2) start below the normal ore rows. Fling either ingot into the engine, then the other; tap the engine for hints. A wrong active hit breaks attachment progress without deleting parts. The engine is heavy and cannot be flung. Once restored (ENG ✓), drag it to commercial cargo for a trial value of 18 credits. The scenario does not implement persistent recovered equipment or random salvage drops. Compare with the original mixed modes, and report clarity, aiming difficulty and breakup behavior.

### P7 Gravity Merge experiment

Choose **Gravity Merge · experiment**, then Start. The mode uses direct starter recipes automatically, with small minerals, 54 starting pieces and up to 60 on the field. Tap anywhere on the field to create an attraction point. Each point gathers up to nine nearby pieces for 0.8 seconds and processes as many disjoint valid recipes as possible in priority order. Unmatched pieces are released intact. Two points are available, each recharges 1.5 seconds after release; the former processor area shows charge state. Drag individual pieces/products to cargo, reactor or repair as before. Gravity report fields track placed points, batches, captured items, recipes, best batch and blocked releases. No persistent upgrades or chain processing yet. Compare the satisfaction and workload against fling/line before changing the core loop.

### P8 oblique center-drop experiment

Choose **Oblique Fling · center drop** and Start. The logical plane is unchanged but projected at 65% vertical depth; no idle drift. Ore appears at the center or nearest free radial landing spot, falls visually from above, bounces three times with diminishing height and subtle contact squash, then rests. Shadows are fixed overhead ellipses with opacity increasing as height decreases. Height is cosmetic, not an airborne collision exemption. Existing fling and routing remain; aim is unprojected. Reduced-motion mode skips vertical animation. Rotation, actual tumbling, currents, shockwaves and chain reactions are deferred. Try a drop, watch it settle, aim at a nearby ore, and route the product. Original modes remain selectable.

### P10 pixel art and side chutes

All modes use the approved cropped pixel sprites. In **Oblique Fling · center drop**, pull back and release to shoot carbon/fuel into the left reactor opening; shoot iron into the right repair opening when damaged. The right opening is closed when no repair is needed. Wrong items and incomplete compounds bounce back intact. The bottom quota chute, cargo, reserve and optional processor remain. The older flat modes retain their original reactor/repair drop zones. This experiment does not yet change the recipes or add new guidance beyond the existing hints.

### P11 compact oblique view and cargo

The game defaults to **Oblique Fling**. Open **Game settings & help** to change the setup or view the report, and press Start / restart to collapse settings. Fling a finished item upward through the top cargo opening. Stored objects fall and settle into the visible shared bin; no grid. The eight-item capacity remains, and a full bin rejects deliveries intact. Drag a stored item from the bin back onto the field to retrieve it. Reserve and optional processor remain below the field. Other modes keep their old cargo slots. The physics and screen layout remain experimental.

### P12 landscape and recessed cargo

Rotate your Android phone to landscape. Press ↻ to start/restart; ⛶ requests fullscreen and landscape orientation when supported. ⚙ opens setup/help/report. The default Oblique Fling uses direct recipes, a wider field, visual gauges and aperture cues, a small top cargo hatch exposing only the tops of stored items, and a side recipe dock. Processor square removed; reserve remains at the right. Fling into the same physical chutes; drag visible cargo caps back to retrieve. Capacity remains eight. Original modes retain their comparison UI. Browser orientation lock is optional; manually rotate if unsupported.

### P14 cosmetic motion

In Oblique Fling, pieces tilt and change apparent perspective as they fall or move, hop briefly after impacts/merges and settle at rest. The actual field physics and fling commands are unchanged. Reduced-motion settings disable the extra animation. Available in both the web build and packaged Android app.

### P17 rock extraction

In Oblique Fling the center intake drops large rough rocks. Tap twice or hit them twice with strong deliberate flings; extract raw Fe/Cu/C, then merge and route as before. Colored inclusions indicate likely contents; cracks indicate one hit remaining. A crowded field can block extraction, but the rock stays intact until there is room. Small pixel particles appear on impacts, cracking and merging. Older modes retain their direct-ore intake.

### P18 fictional mineralogy

Oblique Fling now extracts Ferron (blue-grey, repair), Voltrium (orange, conductive), and Pyronite (dark red, reactor energy) from Gravelspar, Voltraspar, Cindervex, Ferravex and Keldros. Refined and manufactured products: Ferron plate, Conductor, Pyronite core, Duranox alloy and Flux cell. Open ⚙ after starting for the catalog-derived deposit and recipe guide. Existing probabilities, mechanics, recipes and rewards remain unchanged; the playfield has no text labels.

See the [item reference and graphics-agent contract](../ITEM_REFERENCE.md) for names, definition IDs, mechanics, visuals and distributions.

### P19 — remaining ore supply

Oblique Fling shows an exact remaining-deposit counter and bar at top left. Arrow: normal intake; amber pause: field full or placement blocked; grey stop and zero: no more deposits. Training/Standard/Busy have 24/40/80 scheduled deposits in addition to starting rocks. Failed attempts never reduce the counter. Exhaustion does not immediately end the run. Comparison modes remain unlimited.

### P20 — center intake capacity

The Oblique Fling count cap is removed. New deposits land only within the marked center ring when their collider fits. A blocked center pulses red; clear space there and the intake retries at the normal interval. Supply is not spent on failed drops. Starting counts may be limited by central placement; scheduled budgets are unchanged.
