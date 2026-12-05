# Equipment, abilities and space map — design draft

Read with [GAME_DESIGN.md](GAME_DESIGN.md), [ITEM_CATALOG.md](ITEM_CATALOG.md), [ARCHITECTURE.md](ARCHITECTURE.md) and [INTERACTION_DESIGN.md](INTERACTION_DESIGN.md). Status: direction agreed in principle; examples, slot budgets, costs and timings are proposed for playtesting, not final balance.

## 1. Equipment-driven skill system

Items recovered during expeditions or purchased at stations can be equipped before subsequent expeditions. Installed equipment grants active skills, passive modifiers, or both. An alien gland is an example of a recoverable biological module with a unique ability; equipment can also be manufactured, restored or purchased. A premium pristine engine is immediately functional. No character XP/skill tree is required for the initial system. Do not equate equipment rarity with automatic power superiority: useful trade-offs and combinations are important.

Keep three distinct ownership states: field/cargo/reserve during an expedition; recovered persistent inventory between expeditions; installed loadout referencing owned equipment. An item allocated to recovery is not also sold. Commercial cargo is still sold automatically at run end. Start with a proposed dedicated engine slot and three interchangeable module slots, with at most three active buttons (one per active-granting module initially). Engine capabilities determine travel access and can also affect refinery operations. Module slots are shared by active and passive equipment so selection matters. No swapping installed modules during a refinery run; loadout is validated and frozen at departure. Recovered equipment is available after settlement, not immediately usable in the current run. Exact recovery allocation, power budget, equipment condition and failure consequences remain open. No loss of previously equipped gear by default.

## 2. Candidate equipment and skills

| Equipment | Type | Effect |
| --- | --- | --- |
| Magnetic ore selector | Passive | Increases relative intake weight of iron; substitutes for other normal drops rather than adding population. |
| Copper resonator | Passive | Increases copper weight. |
| Bioenergy gland | Active | Temporarily increases carbon/biofuel weight; alternative biological ability candidates may be evaluated. |
| Variable conveyor drive | Passive | Slows or speeds natural downward drift, without scaling shot velocity, cooldowns or the reactor clock. |
| Emergency conveyor brake | Active | Temporarily stops natural drift; incoming items, flings and other simulation clocks continue unless explicitly specified. |
| Quota flicker | Passive | Automatically kicks an incompatible body back out of the open quota chute when ready. |
| Chute forcefield | Active | Temporarily prevents incorrect deliveries while accepting correct ones; reflected items remain in the field. |
| Tractor clamp | Active, targeted | Anchors one chosen field item, including a non-launchable damaged engine, so restoration is possible at a fixed position. |
| Survey scanner | Passive | Candidate increase to premium drop odds, with a cap and no essential-resource starvation. |
| Reinforced hull module | Passive | Mitigates pirate damage. |

Illustrative tuning only: ore selector doubles its selected common weight; conveyor module changes drift by +/-25%; brake lasts 4 s with 25 s cooldown; flicker has a 12 s recharge; forcefield lasts 8 s with 30 s cooldown; clamp lasts 12 s with 35 s cooldown. Active and automatic effects can consume reactor energy, e.g. 3–5 energy per activation, but exact costs need balance. Show costs, durations and cooldown before departure. Passive drop weighting preserves a minimum viable supply of fuel and repair inputs, normalizes remaining weights and leaves premium probability separate except for an explicit premium modifier. No equipment can create a guaranteed premium farming loop.

## 3. Anchoring and chute protection

Clamp: tap skill then choose a valid field item, or cancel. Only a successful activation consumes cost/cooldown. While anchored, the target cannot be flung or moved by conveyor or collision impulse. Compatible incoming inputs still advance its restoration recipe; the anchor transfers to its replacement output for the remaining duration. An anchored body retains normal collision geometry and is not invulnerable. Incompatible destructive impacts still apply unless a separate protection effect explicitly changes them. Remove the anchor when routed, destroyed, consumed or run ended; do not attach it to unrelated output or stale IDs. Evaluate whether routing an anchored target is allowed (initial proposal yes). One target per clamp.

Chute effects use the authoritative quota acceptance predicate before item consumption. A correct item passes normally. An incorrect one is reflected/returned inside valid field bounds without quota count, fine, sale or duplication. Automatic flicker triggers only if ready and affordable; otherwise the base violation applies. Forcefield only applies while active. If both are available, active forcefield takes priority so flicker charge is not wasted. Ensure a reflected item cannot immediately re-enter and charge multiple times; a temporary outward impulse/clearance and explicit contact handling prevent loops. Completed quota already closes the chute, so protection does not activate on it. Chute defense should reward timing/slot investment rather than eliminate the quota puzzle.

## 4. In-run skill bar

Use one compact horizontal bar outside the processing field near machine controls. Show only equipped active skills; passive modules are summarized on the loadout screen and may show small noninteractive status indicators. Buttons contain distinct icon, ready/cooldown/active state, remaining seconds and available charges where relevant. Targeted skills enter a visible targeting mode with valid target outlines and cancel action. Non-targeted skills activate on tap. Targeting does not also perform a fling, merge or transfer; no existing gestures should conflict. No full-screen menus or modal pauses during a run. Keep buttons readable and reachable on a phone; do not shrink field unnecessarily. Prototype with one targeted and one non-targeted skill before expanding.

## 5. Space map and station loop

Between expeditions use a schematic connected-node space map inspired by FTL's sector navigation, not a continuous piloting or combat simulation. Nodes represent mining areas, salvage fields, biological fields and stations. Routes have explicit material/credit travel costs and engine capability requirements. Destination detail previews sector item pools (including possible premium category), quota, hazard/difficulty, travel cost and engine requirement. Stations sell equipment, engines and upgrades using persistent credits and optionally retained resources. Station interactions occur between runs only; no manual sale of commercial cargo during runs or after settlement. No mandatory pursuit fleet or combat system.

Candidate loop: settle previous expedition automatically -> inspect map -> select reachable destination or station -> buy/repair/equip at station if applicable -> select owned loadout -> validate and pay travel cost once -> start refinery expedition -> settle -> return to map. A station node is not a refinery run. Map selection alone does not deduct resources. Validate affordability, adjacency and engine capability together at departure; prevent duplicate payment on retry, stale loadout, or failed departure. Keep a reachable basic mining/station option so players cannot permanently strand themselves because of negative profits; exact recovery economy remains undecided. Map generation may be fixed first, then seeded branching/procedural layouts later. Persistent progress/unlocks and travel costs are separate from in-run company quotas.

## 6. Portable architecture

Use explicit equipment definitions, owned instances, slot/loadout constraints and typed ability/effect definitions with parameters. Passive effects compile into a validated session modifier set at start; do not mutate global configuration. Use deterministic strategies or small typed effect handlers at actual rule boundaries: intake weights, belt drift, quota admission, damage, target anchoring. Active commands validate ownership/equipped source, run status, target, costs and cooldown using simulation ticks; failed activation has no side effects. Core owns durations, charges, ordering and expiration. Observer/domain events report activation, rejection, cooldown, anchored target and chute rejection for presentation. Snapshots expose skill state and effective modifiers. Avoid generic scripting engines or class-per-item inheritance. A data-driven definition can reuse the same effect with different parameters. Map graph, station economy and loadout validation belong to portable between-run application state with versioned persistence. The UI only renders and sends commands. Separate tests for deterministic replay, modifiers/stacking caps, effect lifecycles, stale targets, correct/wrong quota protection, recovery vs sale, loadout legality and idempotent departure/settlement.

## 7. Implementation order

First build persistent recovery/inventory and a small loadout. Then test one passive (conveyor modifier or ore selector), one targeted active (clamp), and one automatic chute protection; add the compact skill bar. Test interaction and balance before adding more equipment. Implement a small fixed connected map with starter asteroid field, wreckage field and station, validated routes and purchases; expand to additional sectors and premium biological equipment only when their recipes and salvage systems exist. All examples here are candidates, not promises of final content. No current prototype code changes.
