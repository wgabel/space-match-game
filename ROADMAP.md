# Space Match — Development Roadmap

Design authority: [GAME_DESIGN.md](GAME_DESIGN.md). Mandatory engineering requirements: [ARCHITECTURE.md](ARCHITECTURE.md).
Status: experimental browser prototype under development. The final stack and architecture gates remain open.

Prototype branch: [playtest instructions](prototype/README.md). Includes initial line/fling controls, headless simulation, reactor, basic fuel recipe, pirate damage, repairs and cargo settlement. This is a feasibility slice across phases 0–3; do not mark full slices complete until their acceptance criteria and playtests are met.

Build small playable increments; update these documents when decisions change. Each slice must have explicit acceptance criteria. Keep checks focused and avoid infrastructure unrelated to the next milestone. All unchecked entries are planned.

## Design readiness and analysis gates

This roadmap tracks design maturity separately from implementation completion. An unchecked implementation entry is not necessarily ready to code. Existing prototype behavior is evidence, not an approved final design.

Readiness labels:
- **Analysis required**: open gameplay or technical decisions; resolve the relevant minimum scope before production implementation.
- **Prototype / playtest**: a candidate rule or experiment exists; test the uncertain behavior and document findings. Do not equate passing automated tests with gameplay validation.
- **Design ready**: required behavior, constraints, edge cases and acceptance tests are documented for the specific implementation slice; optional future extensions need not be finalized.
- **Verified**: implementation meets its acceptance criteria, including human playtest when required.

For each analysis entry, record alternatives considered, chosen rules and rationale, remaining questions, dependencies, a minimum playable experiment if needed, and measurable or observable acceptance criteria in the linked design document. The user must have a chance to evaluate material gameplay decisions before committing to a final design. Do not silently treat illustrative item lists, values or recipes as approved. Focused exploratory prototypes may precede design readiness, but label them as experiments. A gate applies only to its relevant slice; it must not block unrelated maintenance or small experiments.

### Analysis backlog

| ID | System / current maturity | Analysis and decisions required | Minimum design output / exit criteria | Implementation dependencies |
| --- | --- | --- | --- | --- |
| A01 | Core architecture and technology — analysis required | Target platforms, portable language/runtime, adapter/engine options, module boundaries, headless host, simulation clock, replay and test strategy; assess current JS prototype and migration costs; verify interchangeable rendering/host boundary and optional 2.5D presentation on the same logical plane. | Decision record comparing plausible stacks, a headless/adapter portability experiment and a small migration plan. | 0.2–0.5 |
| A02 | General item system — design drafted, pending review ([ITEM_SYSTEM.md](ITEM_SYSTEM.md)) | Item identity versus instance, categories (materials, components, equipment, consumables, premium), variable stages, dimensions and footprints, mass, launchability, permitted actions/destinations, damage and ownership; separate equipment capabilities from item appearance; universal data-defined effect/ability bindings ([EFFECT_SYSTEM.md](EFFECT_SYSTEM.md)). | Item definition contract and examples covering basic ore, mixed product, damaged target, partial merge and functional premium equipment; ownership/transition rules; no class per item. | 1.1, 5.1, 6.6–6.9, 4.6 |
| A03 | Basic ores and refinement — core directions confirmed; catalog draft pending review ([ORE_SYSTEM.md](ORE_SYSTEM.md)) | Final shared ore roster, distinct silhouettes (especially iron versus carbon), tier counts, tier visuals and names, raw/refined utility, quantities, values, weight distribution and merging costs. Decide where fictional recipes depart from metallurgy. | First complete Fe/Cu/C catalog with each stage, use, shape, inputs/output, value and candidate spawn weight; simple balance calculation and readable mobile-size samples. | A02; 1.1, 1.4, 3.3, 5.1 |
| A04 | Recipes, semi-merges and restoration — revised collision/priority direction confirmed; detail and playtest pending ([RECIPE_SYSTEM.md](RECIPE_SYSTEM.md)) | Identical refinement, mixed fabrication and target-based restoration directly on belt (no added crafting machines initially); multiset matching, partial progress, branching, highest-ranked feasible completion, pair+pair and multi-output/leftover accounting, failed-contact demerge/scatter, optional partial stability expiry, optional trauma, anchoring and output identity. | Explicit starter recipe graph, valid partial/complete collision examples, priority, scatter and conservation rules, one damaged-engine restoration walkthrough. | A02–A03; 1.4, 5.1, 6.6–6.9 |
| A05 | Interaction, physics and readability — experiment plan drafted ([PHYSICS_EXPERIMENTS.md](PHYSICS_EXPERIMENTS.md)); playtest pending | Choose line/fling/hybrid, aiming strength and gesture precedence, failed-contact demerge/scatter vs passive contacts, anti-cleanup exploit and optional trauma, polygon/compound boundaries, timed vs untimed partials and readable visual stability cues, rotation, wall bounce and movement of heavy targets, touch ergonomics. | Comparable seeded playtests; chosen initial gesture/physics contract; regression and touch acceptance cases; differentiate ore visuals. | 1.2–1.6e; A04 informs later mixed recipes |
| A06 | Intake, belt and difficulty — prototype / playtest | Arrival rates and field caps, drop zone, congestion, stalled belt, deliberate versus random shots, early onboarding, tier/sector progression versus pacing presets, guaranteed opportunities for essentials. | Training/standard/busy pacing specification, intake fairness criteria and representative playtest runs showing manageable workload. | 1.2, 1.5, 1.6a–e, 2.5 |
| A07 | Reactor, fuel, machinery and repairs — prototype / playtest | Energy sources and rates, machine demand, recipes, shutdown/recovery, fuel scarcity, repair costs, emergency reserves and trade-offs with quota/cargo; starter sector viability. | Energy/repair budget for starter expedition, machine input/output rules and failure/recovery cases, headless balance scenarios. | A03–A04 for advanced recipes; 2.1–2.5, 3.5, 5.1–5.4 |
| A08 | Company quota and chute — prototype / playtest | Quota selection and progress, aperture size/placement and fit, accidental entries, completed quota closure, wrong-item strikes, penalties, fairness under congestion, end conditions, interaction with protection effects. | First quota schedule, explicit admission/violation/closure rules and test cases; evaluate player control, mistake rate and recovery. | 1.6c, 3.8, 4.7, 6.10 |
| A09 | Cargo, recovery and run settlement — prototype / analysis required | Commercial slots vs reserve vs persistent recovery; capacity trade-offs and return routing, partial merges, retained travel materials, auto-sale, negative earnings, failure/recovery, optional early departure and finite fields. | Ownership/settlement examples and ledger covering successful/failed runs, consumed resources, retained equipment, fees and no duplicate sales. | A02, A08; 3.1–3.4, 4.1, 4.6 |
| A10 | Sector roster, loot tables and premium items — analysis required | Confirm sector sequence and active family budgets, shared basics vs specialized drops, per-sector recipes/hazards/quotas, weighted intake, rare chance per successful arrival, higher-tier/pristine equipment, minimum useful supply; no mandatory premium luck. | Starter asteroid table plus first salvage table with weighted pools, premium outcomes, attainable quota and fuel/repair paths; defer other sectors until needed. | A02–A04, A06–A09; 6.1, 6.6–6.10 |
| A11 | Equipment and ship loadouts — analysis required | Inventory/recovery acquisition, engine vs module slots, active/passive grants, ship types, rarity, item condition, power/slot budgets, duplicate stacking, installed gear persistence and failure loss. | Starter loadout and owned-item model, slot constraints, recover vs sell examples, two competing builds and validation cases. | A02, A09; 4.1–4.6, 6.4, 6.8 |
| A12 | Skills and automation — analysis required | Universal strongly typed registered attribute keys, stable opaque serialized identity and load-time binding (no string-based runtime lookups), modifiers and reusable typed effects for all item/source types; explicit activation/lifetime bindings, active vs passive, cost/duration/cooldown/charges, deterministic aggregation/stacking and triggers, intake weighting, belt speed, anchoring, quota protection and targeting UX. | [Effect-system contract draft](EFFECT_SYSTEM.md), headless typed-key registration/data-binding and stat/instant/timed effect spike, minimum effect catalog (one passive, clamp, flicker), effect lifecycle and priority rules, compact skill-bar wireframe and scenarios including rejected/stale target and correct/wrong chute deliveries. | A05, A06, A08, A11; 4.7, 6.11, 7.1–7.3 |
| A13 | Space map, station economy and progression — analysis required | Node graph, adjacency/travel costs and engine gating, resources retained for travel, unlock rules, station purchases/stock, debt/stranding recovery, upgrade pacing, fixed vs procedural map, progression goals. | Small example graph, departure validation, price/cost budget and worked multi-run progression including failed run and affordable return path. | A09–A11; 4.1–4.5, 4.8, 6.10 |
| A14 | Hazards and event system — prototype / analysis required | Pirate frequency and repair demand, additional sector hazards, warning times, resource requirements, deterministic scheduling, overlap and severity; avoid unavoidable failure and direct combat. | Event contract, one balanced pirate event and starter-sector fairness cases; later event designs gated individually. | A06–A08; 3.5, 6.5 |
| A15 | UI, art, onboarding and accessibility — prototype / analysis required | Learn-by-doing across all systems, minimal text, contextual authoritative recipe and routing previews; mobile field space, recognizable item family/stage silhouettes, semi-merge/recipe hints, reusable data-driven presentation effects and reduced-motion support, skill bar, machine targets, map/loadout/settlement layouts, touch/contrast/accessibility, feedback/audio and teaching sequence. | Readable low-fidelity screens and mobile acceptance cases for current scope; production visual/audio direction only after controls are validated. | A03, A05; 3.5a, 4.7–4.8, 8.1–8.3 |
| A16 | Balance, performance and release — analysis required / ongoing | Run duration, resource economy, profitability, viable strategies, difficulty curve, replayability, target device performance and deterministic regression budgets; save migration and release criteria. | Measured baseline and target acceptance criteria per playable slice; no invented benchmark pass or balance claim. | 3.6–3.7, 4.3–4.4, 7.3, 8.3–8.4 |

Design sources: [GAME_DESIGN.md](GAME_DESIGN.md), [ITEM_CATALOG.md](ITEM_CATALOG.md) (A02–A04, A10), [INTERACTION_DESIGN.md](INTERACTION_DESIGN.md) (A05–A06, A08, A15), [EQUIPMENT_AND_PROGRESSION.md](EQUIPMENT_AND_PROGRESSION.md) (A11–A13), [ARCHITECTURE.md](ARCHITECTURE.md) (A01 and all technical contracts). Update the source documents with decisions, not a second conflicting specification in this roadmap.

### Near-term design priority

1. A02 general item definitions, A03 shared basic ore catalog, A04 first recipe rules. Keep this to the starter asteroid field and a single representative damaged-engine target; do not design every sector or every equipment item upfront.
2. A05–A08 and A14–A15: refine the current playable prototype, particularly item readability, density, aiming, quota fairness, survival and hazards. A01 can be evaluated in parallel; the JS prototype is still an experiment.
3. A09 and A10: specify settlement/recovery and first sector pools before expanding content. Then A11–A13: loadout, abilities and navigation as dependent increments.
4. A16 is ongoing. Later content systems receive a fresh minimum-scope analysis before implementation.

## Phase 0 — Code-first foundation

- [x] 0.1 Document game design, architecture and roadmap.
- [ ] 0.2 Select target platform, portable core language/runtime, initial engine/framework, orientation and input model. Verify the core can be consumed by plausible alternative engines; record trade-offs.
- [ ] 0.3 Create minimal engine-independent domain/application packages, configuration and composition root. Implement a headless host and independent core build/test workflow.
- [ ] 0.4 Establish deterministic tick, command/result, snapshot/event and seeded randomness contracts. Acceptance: headless scripted session works without engine initialization.
- [ ] 0.5 Create minimal graphical adapter and a second simple text/debug presentation using the same core. Verify no engine references in core and identical scripted outcomes. Establish development instructions and concise CI.

## Phase 1 — Moving Merge-3

- [ ] 1.1 Model material family, tier, ID and validated definitions; implement seeded, timed mining intake.
- [ ] 1.2 Implement logical movement and expiry in the core; render moving objects through adapter. Expose spawn rate and transit time as tuning parameters.
- [ ] 1.3 Implement replaceable gesture controller, line selection and feedback, tap-to-nudge, cancellation/backtracking and expiry handling per [INTERACTION_DESIGN.md](INTERACTION_DESIGN.md).
- [ ] 1.4 Implement authoritative connection obstruction checks and exactly-three matching family/tier merge; produce one next-tier item, use two or three forms per basic family in the revised design (four tiers in legacy prototype). Test blockers, motion, mismatch, stale IDs, duplication and maximum tier.
- [ ] 1.5 Playtest moving-item readability, density and merge satisfaction; refine obstruction, nudging, gesture thresholds and commit policy before adding systems.

- [ ] 1.6 Prototype alternative select-and-fling interaction with lightweight portable physics and collision-based Merge-3 eligibility; compare with line mode using equivalent seeds and tuning. Keep the two modes independently selectable for experiments; defer final choice until both are playable with fuel and cargo pressure in the MVP.

- [ ] 1.6a Verify reduced ore density in both modes and stronger momentum-preserving compact fling clusters on touch; player feedback favored fling satisfaction. Core regression tests cover single-launch triple merges, unit conservation, routing restrictions and density. Compare the revised prototype before selecting a final interaction mode.
- [ ] 1.6b Playtest reversed aiming with shared strength preview and explicit tap routing; replace legacy destructive incompatible contacts with demerge/scatter in a focused experiment. Confirm passive contacts are safe, scattered members are conserved, deliberate failed shots cannot cheaply clear the belt, and no uncontrolled secondary chains occur. Tune shot threshold, power and ore density from feedback.
- [ ] 1.6c Playtest physical quota chute and floor accumulation in both modes. Tune opening width, delivery targets, violations, intake congestion and run-end fines; verify fair opportunities for required deliveries.
- [ ] 1.6d Playtest selectable Training, Standard and Busy profiles; validate slower arrivals, lower population, later hazards and a visible ceiling with non-overlapping in-field drops. Tune levels based on human feedback; persistent unlocks remain a progression task.
- [ ] 1.6e Playtest irregular mineral silhouettes with shared polygon collision/line obstruction geometry and compound semi-merges. Assess precision, edge contacts, visual readability and whether angular motion is warranted. Regression tests cover circle false positives and actual overlaps. Prototype shared partial outline, subtle cosmetic jiggle and optional core-timed stability with draining perimeter; test expiry conservation, nonrecursive scatter, headless/visual parity, timed vs untimed pressure and reduced-motion cues.

### A05 experiment order

- [ ] A05-P1 Failed-contact scatter, dissipative merge velocity and mass-dependent impacts (1.6b); implemented/deployed, user accepts fling feel provisionally. Residual feel and explicit anti-clearing confirmation remain open; proceed to P2 without arbitrary retuning.
- [x] A05-P2 Distinct mineral silhouettes (especially Fe vs C), reusable semi-merge/impact visuals and core-backed compatibility hints (1.6e). Automated checks passed; user accepted playtest.
- [x] A05-P3 Mass-dependent physics and accurate aim preview; automated checks passed, user accepted playtest. Rotation/depth remain separate optional experiments.
- [x] A05-P4 Optional timed partials with core expiry and visual progress; 20-second comparison deployed and user accepted playtest. Final default and duration remain provisional.
- [x] A05-P5 Starter mixed recipes, after minimum A02/A04 fixture and relevant balance review (5.1).
  - [x] P5a Headless definition/instance/body ownership and ranked recipe feasibility fixture; native Node CI passed, merged.
  - [x] P5b Review starter values, fuel/repair/quotas and minimal migration mapping; implement existing playable behavior on the new item/recipe contract with regression tests.
    - [x] P5b1 Bind legacy material forms, rewards and mass to validated catalog definitions; parity tests passed in CI, PR #12 merged.
    - [x] P5b2 Migrate actual instance/body identities, membership and storage/processor ownership; native CI passed, PR #13 merged.
    - [x] P5b3 Use shared ranked recipe resolver for live contact and line merges; native CI passed, PR #14 merged.
  - [x] P5c Enable starter mixed recipes and distinct product visuals/contextual hints; PR #15 merged, user accepted initial playtest. PR #16 report passed CI and merged. Detailed comparative balance and permanent processor removal remain A07 decisions.
- [ ] A05-P6 First target restoration experiment: optional salvage recipe mode, one guaranteed damaged engine plus two ingots, stable target body identity, no target launch or expiry, failed-hit attachment release, cargo sale. PR #17 passed CI and merged; phone playtest not separately confirmed. No random salvage intake, persistent recovery or equipment effects yet.
- [ ] A05-P7 Gravity Merge: user reports core loop is OK but fling is not sufficiently enjoyable. Keep line/fling and test separate dense-field attraction-point mode. Multiple ranked recipe completions per point, exclusive capture, atomic release and independent recharge; PR #18 passed CI and merged; user playtest prefers fling and reports static field. Retain the experiment for comparison, do not advance gravity as primary interaction.
- [ ] A05/A15-P8 Candidate depth presentation comparison (prototype): Rune Dice-inspired actual 3D fixed-camera meshes versus Rock Island-inspired oblique 2D sprites with foreshortened plane and independent visual height. Keep both options open; see [PHYSICS_EXPERIMENTS.md](PHYSICS_EXPERIMENTS.md). Separate presentation from continuous currents/chain-reaction gameplay experiments; no engine selected.
  - [ ] P8a Oblique Fling center-drop: static plane, central legal intake, visual height/bounce, overhead elliptical opacity shadows, depth sorting and projected aiming. No rotation or extra movement mechanics; native CI and phone playtest pending.
- [ ] A05/A15-P10 Pixel art and physical machine chutes: user accepted oblique presentation and pixel-art reference; implement ten cropped transparent sprites with distinct material/stage silhouettes, side apertures for reactor/repair in Oblique Fling, shared machine admission, rejection without loss. Preserve previous modes for comparison. No recipe change or new rotation. PR #23 passed CI and merged; user continued to layout/cargo redesign.
- [ ] A09/A15-P11 Compact oblique field and physical cargo: collapse setup/help controls, shrink unused HUD/field headroom, preserve reserve and skill behavior, replace cargo slots on screen with top opening and visible free-settling container. Keep original count capacity and sale/retrieval rules; no merging inside cargo. PR #24 passed CI and merged; user requests further layout refinement.
- [ ] A09/A15-P12 Landscape oblique layout and recessed cargo hatch: user corrected orientation to landscape Android. Expose only 20% of former cargo bin screen area with clipped sprite tops; preserve capacity and internal physics. Wide field, icon-only live HUD and feedback, recipe dock outside field, no processor or floating informational panels in oblique mode; retain reserve and skill rules, older comparison modes. PR #25 passed CI and merged; Firefox mobile fullscreen limitation prompted Android packaging.
- [ ] A01/A15-P13 Android immersive host: package the existing game in an offline Android app using System WebView, landscape activity, native immersive system bars and lifecycle handling. Add signed debug APK build/verification workflow and device acceptance instructions. No native renderer rewrite or game rules duplicated. PR #26 passed Android APK CI after explicit SDK setup and merged; device validation pending.
- [ ] A05/A15-P14 Oblique cosmetic tumble: velocity-driven tilt and foreshortening, short bounded impact/merge hops, dropping tumble, height-linked shadow and inverse sprite picking; keep actual planar physics, recipes and layout unchanged. Reduced-motion static equivalent. PR #27 passed web and Android CI and merged; subjective phone acceptance pending.

See [PHYSICS_EXPERIMENTS.md](PHYSICS_EXPERIMENTS.md) for controlled comparisons and acceptance. These experiments do not complete production milestones automatically.

## Phase 2 — Reactor and survival

- [ ] 2.1 Implement reactor capacity, continuous energy drain, mining/refinery power dependency and low-energy feedback.
- [ ] 2.2 Implement distinct routing-line gesture and rapid accepted-delivery feedback; route carbon to reactor, support raw and higher-tier fuel, energy limits and configurable efficiencies.
- [ ] 2.3 Implement small operational reserve and retrieval. Prevent unavoidable early starvation from random spawn droughts.
- [ ] 2.4 Implement reactor depletion, unavailable processing, optional recovery window and terminal failure when no recovery is possible.
- [ ] 2.5 Balance mining rates and fuel costs; verify that survival competes with merging rather than becoming impossible or automatic.

## Phase 3 — Cargo, random events and complete expedition (MVP)

- [ ] 3.1 Implement independent fixed commercial cargo capacity (initial 12 slots), no stacking, one slot per item, occupancy and estimated value.
- [ ] 3.2 Add storage, retrieval and replacement/discard. No direct storage merges; each item has exactly one owner/location.
- [ ] 3.3 Add price table and tier-based value; validate cargo compression and limited-capacity decisions.
- [ ] 3.4 Implement terminal run state and automatic sale of all remaining commercial cargo, including on resource exhaustion or critical damage; credit earnings exactly once, display results and allow restart. No manual trading or sale action. Optional voluntary termination remains undecided.
- [ ] 3.5 Implement seeded random event scheduling and one pirate attack event: hull damage, visible repair material requirements, mineral routing to repairs, consequences for unresolved damage and critical damage termination. No piloting or combat controls. Verify that consumed repair cargo is not sold.
- [ ] 3.5a Add readable HUD, short tutorial and essential feedback. Acceptance: refuel, fill and optimize cargo, respond to a pirate attack, end the run, receive automatic credits and restart.
- [ ] 3.6 Headless deterministic full-expedition test plus human playtest. Measure run duration, merge counts, fuel balance, cargo occupancy/value, losses, repair demand, event response and end reason. Test full cargo, insufficient reserves, expiry, damage, deterministic events and repeated settlement.
- [ ] 3.8 Validate mandatory quota/chute and penalty settlement for the MVP; depends on A08–A09. The existing prototype is not final balance.
- [ ] 3.7 Verify that removing the graphical adapter leaves core tests and the headless host working; replay the same commands through the graphical adapter and compare logical results.

MVP gate: mining, merging, processing, fueling, random-event response, company quota handling and cargo optimization are enjoyable without persistent progression or advanced machines. Run-end sales are automatic.

## Phase 4 — Between-run progression

- [ ] 4.1 Add a lightweight between-run upgrade interface and persistent credits using versioned engine-neutral saves and a storage port.
- [ ] 4.2 Introduce three meaningful upgrades (candidate: reactor efficiency, mining rate, cargo capacity); purchase between runs.
- [ ] 4.3 Balance upgrade prices and trade-offs; test that upgrades are neither mandatory nor trivially dominant.
- [ ] 4.4 Add run history/high score and improve replayability.

- [ ] 4.5 Define between-run expedition access rules and material entry costs with engine requirements; distinguish retained travel resources from commercial cargo sold automatically.
- [ ] 4.6 Implement persistent equipment recovery and inventory; distinguish recovered equipment from automatically sold cargo; add validated pre-run engine/module loadout.
- [ ] 4.7 First validate the universal data-driven attribute/effect contract with a small headless typed-key binding/stat/instant/timed effect spike (A12); prototype passive intake/conveyor modifier, targeted tractor clamp and automatic quota flicker using reusable registered handlers; verify deterministic durations, cooldowns, costs, quota interception and target replacement. Add compact skill bar, target/cancel interaction and passive loadout details.
- [ ] 4.8 Add a small fixed connected space map with starter asteroid field, salvage destination and station; validate route adjacency, engine requirements and travel costs before departure. Station purchases and loadout changes between runs only; test persistent state and exactly-once payment/settlement.

## Phase 5 — Crafting and specialized machines

- [ ] 5.1 Prototype the reviewed direct-contact recipe catalog and resolver (A04), including fuel and a fabrication example. No dedicated crafting machine in the initial loop; migrate legacy experimental processor only after validated replacement.
- [ ] 5.2 Deferred optional extension: evaluate additional machine-specific consumables and power controls only if core-loop playtesting demonstrates a need.
- [ ] 5.3 Expand materials with silicon and energetic crystals only when they have useful competing destinations.
- [ ] 5.4 Deferred optional extension: evaluate smelter, recycler, coolant and maintenance only if justified by playtest value; test for resource deadlocks and excessive micromanagement.

## Phase 6 — Expedition variety and commercial strategy

- [ ] 6.1 Add asteroid sectors with different material distributions and operating demands.
- [ ] 6.2 Add optional cargo contracts with explicit quantities, tiers and rewards.
- [ ] 6.3 Evaluate finite asteroid fields/declining yield and additional terminal conditions; any price variation is configured before the run, not traded during it.
- [ ] 6.4 Add ship types and operating-cost/capacity trade-offs; evaluate specialized cargo compartments only if useful.
- [ ] 6.5 Expand the MVP event system with a small set of readable, solvable resource-based events; reject arbitrary failure and unrelated minigames.

- [ ] 6.6 Generalize item definitions and intake sources when needed for ship salvage. Support restoration chains, item-specific prices, merge eligibility and scrap recipes without duplicating interaction logic.
- [ ] 6.7 Prototype wreck-field salvage expeditions: machinery fragments, engine parts, electrical components and furnishings; restore parts through merging or recycle them for usable resources. Validate sustainable fuel and repair inputs.
- [ ] 6.8 Introduce functional recovered equipment and between-run installation (e.g. engine efficiency or passive defense). Design limited recovery allocation versus automatic commercial cargo sale; test that recovered parts are never both sold and retained. No in-run upgrade menus or direct combat.

- [ ] 6.9 Prototype non-launchable salvage restoration targets (e.g. damaged engine). Launch compatible components into the target to advance restoration; validate rejected direct launches, target movement, impact consequences, progress, resource conservation and routing of restored equipment. Test readable target visuals and the additional aiming challenge.

- [ ] 6.10 Configure sector-specific company quota, entry resource costs, engine capability requirements and penalties; balance increased difficulty against potential earnings.
- [ ] 6.11 Expand equipment-granted active/passive abilities, sector-specific recovered modules and station stock after foundational progression and salvage recipes work. Test forcefield, drop-weight modifiers, stacking caps and alternate loadout strategies; premium equipment must remain optional for basic progression. See [EQUIPMENT_AND_PROGRESSION.md](EQUIPMENT_AND_PROGRESSION.md).

## Phase 7 — Automation

- [ ] 7.1 Add optional automatic sorting and low-tier merging at an energy cost.
- [ ] 7.2 Add reserve thresholds and routing priorities; preserve meaningful manual decisions.
- [ ] 7.3 Balance automation, manual control and energy demand across ship configurations.

## Phase 8 — Presentation and release preparation

- [ ] 8.1 Refine industrial 2D assets, readability, animation, particles and feedback without modifying core rules.
- [ ] 8.2 Add machinery audio, ambient music, state warnings and volume settings through adapters.
- [ ] 8.3 Improve accessibility, device layout, performance and onboarding; test target platforms.
- [ ] 8.4 Review save compatibility, balance, stability and release packaging.

## Next step

A02: general item contract drafted in [ITEM_SYSTEM.md](ITEM_SYSTEM.md), pending user review; not yet design-ready. A03 core directions confirmed by user; starter catalog and visual learning draft in [ORE_SYSTEM.md](ORE_SYSTEM.md), numerical tuning and UX validation remain open. A04 direct-contact recipe and restoration draft in [RECIPE_SYSTEM.md](RECIPE_SYSTEM.md) revised after user feedback: failed contacts demerge/scatter by default; successful compound contacts select highest-ranked recipe and preserve all leftovers/declared outputs. User confirmed the five revised collision/priority directions. Optional trauma, exact priorities and timed-vs-untimed semi-merge stability remain open; keep visual effects in presentation and stability/expiry in core. A05 focused experiment plan drafted in [PHYSICS_EXPERIMENTS.md](PHYSICS_EXPERIMENTS.md). A05-P1 experimental scatter and mass-dependent impacts/dissipative merges implemented using legacy same-family merges. User playtest accepts fling controls but reports excessive post-merge motion and board clearing; follow-up reduces retention and retains wrong quota bodies, with active-shot penalties only. P1 retest accepts fling feel for now, with an unidentified residual feel issue; Fe/C distinction is a P2 concern. P2 visuals deployed and accepted by user. P3 mass-dependent launching deployed and accepted by user; compare rotation/depth cues separately if needed. Keep explicit anti-clearing confirmation open and revisit if reproduced. P4 stability playtest accepted by user; final default and lifetime remain provisional. P5a headless item/recipe fixture merged after CI. P5b1 catalog-backed legacy definitions and reward/mass parity passed CI and merged in PR #12; balance review in ORE_SYSTEM.md. P5b2 instance membership passed CI and merged in PR #13. P5b3 passed CI and merged in PR #14. P5c mixed recipes passed CI in PR #15 and user accepted initial playtest. PR #16 playtest diagnostics passed CI and merged. P6 engine restoration passed CI and merged in PR #17; separate restoration acceptance remains open. P7 Gravity Merge passed CI and merged in PR #18; user found it worse than fling and wants more field movement/action. Retain all modes. P8 candidate presentation directions documented, awaiting choice of focused experiment; field currents and chain reactions remain separate possible experiments. Quantitative comparative fuel balance remains open. Preserve legacy processor comparison until direct-only viability is validated. Production typed effect bindings, actual placement validation and full ownership integration remain open. A08 reviews quota/defense implications; A01 verifies renderer substitution and A15 may explore 2.5D without changing planar rules. Resolve A02 open decisions before dependent production implementation. Continue focused playtests A05–A08 in parallel; retain Phase 0.2 as an open technical decision before production implementation. Do not start engine-specific gameplay implementation or broad speculative framework work. Later phases remain candidate scope subject to design gates and MVP playtesting.

- [ ] A15-P15 Crisp pixel viewport: fixed logical raster, explicit integer device-pixel nearest-neighbor presentation, shared physical-pixel input mapping, sprite raster snapping. PR #29 passed web/APK CI and Pages deployment; user reports browser still blurry. Keep visual acceptance open.

- [ ] A15-P16 Hard-edge sprite raster: preserve source palette and binary alpha under tilt, squash and fractional translation using explicit inverse nearest-neighbor sampling; align CSS canvas origin and dimensions to physical pixels. Local real Chromium test on original Fe sprite confirms zero partial alpha/unexpected opaque colors after transformation (previous affine drawImage produced 7 partial-alpha pixels). PR #30 passed web and APK CI and merged; browser/mobile visual acceptance pending.

- [ ] A05/A06-P17 Rough intake and particle feedback: user approved rock extraction before ordinary raw ore, with tap and strike interactions and pixel debris on collisions and merges. Oblique Fling only. Two-hit rocks, deterministic 1–2 raw outputs, atomic placement and non-destructive strikes. No scrap or new refinement recipes yet. PR #31 passed web and APK CI and merged; playtest pending.

- [ ] A03/A10/A15-P18 Fictional mineralogy: Ferron, Voltrium and Pyronite; five named ore deposit definitions with fixed composition; named refined and manufactured products; distinctive inclusions and catalog-derived optional guide. Preserve all existing mineral/recipe identities, yield distribution, rewards and gameplay parameters. PR #32 passed web/APK CI and merged; phone acceptance pending.

- [x] A03/A10/A15-DOC Item and asset reference: [ITEM_REFERENCE.md](ITEM_REFERENCE.md) records implemented IDs, names, characteristics, ore yields, values, recipes, current distribution, comparison-mode forms, future concepts and alternate-art handoff. Routed from AGENTS.md; documentation only, no balance or runtime changes.

- [ ] A06/A09/A15-P19 Finite intake trial: exact remaining scheduled-drop count and proportional bar with ready/blocked/exhausted status; 24/40/80 additional successful drops by difficulty. No auto-settlement at exhaustion; preserve original modes, pacing and ore distribution. PR #34 passed web/APK CI and merged; human playtest pending. See PHYSICS_EXPERIMENTS.md P19.

- [ ] A06/A15-P20 Center-only physical capacity: remove Oblique Fling count cap, check incoming rock placement only in visible central ring, pulse red while blocked, preserve supply and retry cadence. Whole-field fallback explicitly rejected. Core/browser regressions passed; CI and playtest pending.

- [ ] A15-P21 — Extracted concept artwork prototype: source-cropped 13-item atlas, generated fracture overlay, modular industrial frame and dynamic gauges/cargo/supply/quota. Preserve simulation, existing interaction geometry, standalone offline browser/Android build, and fallback sprites; verify CI and compare actual landscape device screenshots before acceptance. The reference is flattened; production fidelity and remaining mask corrections are still open.

- [ ] A15-P22 — Industrial frame refinement: align gauges with side chambers, place reserve in a horizontal top-right dock, add connected outer metalwork, enlarge exact intake count and segmented bar, keep quota panel inside logical canvas and close rail when quota is completed. No simulation or item definition changes. CI and real device screenshot comparison pending.

- [ ] A15-P24 — Pixel-motion comparison (independent of pending P22/P23): A continuous transforms, B fixed-scale integer-snapped rigid sprite (default diagnostic), C 2× logical raster density with unchanged viewport/physics, D cached five-degree discrete tilt frames with fixed scale. Compare on the same live expedition. Regression checks must verify invariant bitmap under integer translations, identical simulation snapshots, accurate visible picking and correct backing dimensions; actual browser/device comparison required before choosing a final style.

- [ ] A05/A15-P25 — Rugged floor movement: experimental deterministic short hops, discrete landing losses, contact friction and hard rest, rigid pixel-snapped sprites, small floor impact sparks. Old sliding remains selectable before restart. Provisional material profiles; no rotation, 3D physics, rails or sound yet. Core/browser tests and human playtest required before acceptance.

- [ ] A15-P26 — Responsive viewport: maximize aspect-preserving browser fit by default, remove outer layout gutters, offer full-viewport stretch and strict integer pixel scaling. Keep nearest-neighbor output, physical-pixel alignment and consistent pointer mapping; no changes to simulation, board dimensions or motion. Test desktop, portrait, landscape and fractional DPR; real-browser visual review pending.
