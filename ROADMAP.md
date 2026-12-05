# Space Match — Development Roadmap

Design authority: [GAME_DESIGN.md](GAME_DESIGN.md). Mandatory engineering requirements: [ARCHITECTURE.md](ARCHITECTURE.md).
Status: experimental browser prototype under development. The final stack and architecture gates remain open.

Prototype branch: [playtest instructions](prototype/README.md). Includes initial line/fling controls, headless simulation, reactor, basic fuel recipe, pirate damage, repairs and cargo settlement. This is a feasibility slice across phases 0–3; do not mark full slices complete until their acceptance criteria and playtests are met.

Build small playable increments; update these documents when decisions change. Each slice must have explicit acceptance criteria. Keep checks focused and avoid infrastructure unrelated to the next milestone. All unchecked entries are planned.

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
- [ ] 1.4 Implement authoritative connection obstruction checks and exactly-three matching family/tier merge; produce one next-tier item, cap at four tiers. Test blockers, motion, mismatch, stale IDs, duplication and maximum tier.
- [ ] 1.5 Playtest moving-item readability, density and merge satisfaction; refine obstruction, nudging, gesture thresholds and commit policy before adding systems.

- [ ] 1.6 Prototype alternative select-and-fling interaction with lightweight portable physics and collision-based Merge-3 eligibility; compare with line mode using equivalent seeds and tuning. Keep the two modes independently selectable for experiments; defer final choice until both are playable with fuel and cargo pressure in the MVP.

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
- [ ] 3.7 Verify that removing the graphical adapter leaves core tests and the headless host working; replay the same commands through the graphical adapter and compare logical results.

MVP gate: mining, merging, processing, fueling, random-event response and cargo optimization are enjoyable without progression, contracts or advanced machines. Run-end sales are automatic.

## Phase 4 — Between-run progression

- [ ] 4.1 Add a lightweight between-run upgrade interface and persistent credits using versioned engine-neutral saves and a storage port.
- [ ] 4.2 Introduce three meaningful upgrades (candidate: reactor efficiency, mining rate, cargo capacity); purchase between runs.
- [ ] 4.3 Balance upgrade prices and trade-offs; test that upgrades are neither mandatory nor trivially dominant.
- [ ] 4.4 Add run history/high score and improve replayability.

- [ ] 4.6 Implement persistent equipment recovery and inventory; distinguish recovered equipment from automatically sold cargo; add validated pre-run engine/module loadout.
- [ ] 4.7 Prototype passive intake/conveyor modifier, targeted tractor clamp and automatic quota flicker using portable effect handlers; verify deterministic durations, cooldowns, costs, quota interception and target replacement. Add compact skill bar, target/cancel interaction and passive loadout details.
- [ ] 4.8 Add a small fixed connected space map with starter asteroid field, salvage destination and station; validate route adjacency, engine requirements and travel costs before departure. Station purchases and loadout changes between runs only; test persistent state and exactly-once payment/settlement.

## Phase 5 — Crafting and specialized machines

- [ ] 5.1 Define exact mixed-material recipes and machine costs; implement one assembler/fuel recipe.
- [ ] 5.2 Add machine-specific consumables, power controls, shortage feedback and selective shutdown.
- [ ] 5.3 Expand materials with silicon and energetic crystals only when they have useful competing destinations.
- [ ] 5.4 Add selected smelter, recycler, coolant and maintenance systems based on playtest value; test for resource deadlocks and excessive micromanagement.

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

Phase 0.2: select an engine-independent stack and first target adapter. Do not start engine-specific gameplay implementation. Treat later phases as candidate scope, subject to MVP playtesting.

### Interaction playtest follow-up

- [ ] 1.6a Verify reduced ore density in both modes and stronger momentum-preserving compact fling clusters on touch; player feedback favored fling satisfaction. Core regression tests cover single-launch triple merges, unit conservation, routing restrictions and density. Compare the revised prototype before selecting a final interaction mode.

- [ ] 1.6b Playtest reversed aiming with shared strength preview, explicit tap routing and destructive incompatible active collisions; confirm passive contacts are safe and random fling spam no longer dominates. Tune shot threshold, power and ore density from feedback.

- [ ] 1.6c Playtest physical quota chute and floor accumulation in both modes. Tune opening width, delivery targets, violations, intake congestion and run-end fines; verify fair opportunities for required deliveries.
- [ ] 4.5 Define between-run expedition access rules and material entry costs with engine requirements; distinguish retained travel resources from commercial cargo sold automatically.
- [ ] 6.10 Configure sector-specific company quota, entry resource costs, engine capability requirements and penalties; balance increased difficulty against potential earnings.

- [ ] 1.6d Playtest selectable Training, Standard and Busy profiles; validate slower arrivals, lower population, later hazards and a visible ceiling with non-overlapping in-field drops. Tune levels based on human feedback; persistent unlocks remain a progression task.

- [ ] 1.6e Playtest irregular mineral silhouettes with shared polygon collision/line obstruction geometry and compound semi-merges. Assess precision, edge contacts, visual readability and whether angular motion is warranted. Regression tests cover circle false positives and actual overlaps.

- [ ] 6.11 Expand equipment-granted active/passive abilities, sector-specific recovered modules and station stock after foundational progression and salvage recipes work. Test forcefield, drop-weight modifiers, stacking caps and alternate loadout strategies; premium equipment must remain optional for basic progression. See [EQUIPMENT_AND_PROGRESSION.md](EQUIPMENT_AND_PROGRESSION.md).
