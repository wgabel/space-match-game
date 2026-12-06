# General item system — A02 design

Status: proposed minimum contract for user review. Not a completed implementation. Read with [ITEM_CATALOG.md](ITEM_CATALOG.md), [GAME_DESIGN.md](GAME_DESIGN.md), [EQUIPMENT_AND_PROGRESSION.md](EQUIPMENT_AND_PROGRESSION.md), [INTERACTION_DESIGN.md](INTERACTION_DESIGN.md) and [ARCHITECTURE.md](ARCHITECTURE.md).

## 1. Decision: one item system, independent capabilities

Considered (1) universal ore family/tier records, (2) separate classes for every resource or machine, (3) shared item definitions with typed capabilities and external recipes. The first cannot naturally represent a damaged engine or an alien gland; the second duplicates ownership, movement and routing rules. Choose the third, with only the fields needed by a playable slice. Category is descriptive, not a rigid inheritance hierarchy: a biological organ can be both a material and installable equipment. Rarity, tier, condition, size and value are independent concepts.

A family groups recognizable related items, for example iron or engine model A. A definition identifies a concrete usable form, for example iron.raw, iron.refined, engine.a.damaged, engine.a.functional. Refinement stage is optional family metadata, not a mandatory integer on every item. The engine's damaged and functional forms can share a family while differing in behavior. Premium is a property of loot eligibility/rarity and potentially a particular definition; a pristine premium engine is functional without additional copies. Do not equate rarity, condition and quality. Exact catalog and tier counts belong to A03/A10. No procedural affixes or continuous durability until a gameplay need is established.

## 2. Minimal logical contract

| Record | Required scope |
| --- | --- |
| Item definition | Stable definition ID, family ID, category/tags, display name/key, optional stage, base sale value, shape/footprint ID, movement and launch policy, allowed destination capabilities, optional equipment definition reference and data-defined effect/ability bindings. |
| Item instance | Unique instance ID, definition reference and exactly one authoritative owner/location. Optional instance-specific data only when required (e.g. actual condition later). Two identical items have different IDs. |
| Field body | Stable body ID, references to constituent item instances, logical position, velocity, collision footprint and transient shot/effect state. Single items, temporary clusters and restoration targets share the field-body abstraction. Only field bodies need motion state. |
| Recipe | Stable ID, input definition IDs with counts, optional designated target role, required interaction/channel, output definition(s), explicit costs/conditions. Rules in recipe catalog, not on graphics or hardcoded by family. A04 owns matching and edge-case decisions. |
| Loot table | Sector-specific weighted entries referencing definitions; rarity odds separate from physical behavior, prices and recipes. A10 owns odds/fairness. |
| Equipment definition | Slot eligibility and typed effect references; owned instance referenced by loadout. Equipment effects activate according to explicit bindings (e.g. while equipped); items may also have non-equipment effects, such as on-consumption actions. A11/A12 own details. |
| Presentation catalog | Asset/symbol, palette, display text and cosmetic effects keyed by definition/state. Shared logical collision outline can be rendered by any adapter. |

Definitions are immutable for a session, validated at catalog load; instances never copy mutable definitions or own domain callbacks. Stable IDs are not display names. Use explicit typed value objects and ordinary composition; introduce a factory for validated item/body creation and a recipe service when needed. No arbitrary property dictionary, class per item, generic scripting engine or inheritance tree. No commitment to a specific implementation language; names above are conceptual contracts.

### Physical behavior and routing

- Logical footprint uses convex polygons or compound pieces. Size scales geometry; mass or launch response may be introduced separately from size. Start with current deterministic translation-only physics; no compulsory angular dynamics. A heavy engine may drift while rejecting launch commands. Anchoring is a temporary field-body effect, not a permanent mutation of its definition. Premium status does not inherently change failed-contact behavior or confer trauma immunity.
- Destinations have predicates and capacity, not just a list of item types that bypasses validation: reactor/fuel, repair, processor/recycler, commercial cargo, operational reserve, recovery allocation, quota chute and return to field. A definition declares relevant capabilities; destination and session validate actual recipe, state, tier and available slot. Quota admission is physical; do not make it an ordinary drag-to-target destination.
- All cargo items initially consume one slot regardless of physical footprint; packing, mass limits and partial-cluster storage are not required now. Keep field size separate from cargo slot cost.
- Sale price belongs to the concrete definition; do not assume all item prices derive from four ore tiers. Contextual price policies are a later economy decision. A damaged item may have scrap value even if not installable.

## 3. Lifecycle and identity

An individual item is created by a successful drop or a completed transformation. Transfers preserve instance identity; manufacturing/refinement consumes defined inputs and creates defined outputs. During a semi-merge, original instances still exist, owned exclusively by their compound body; no refined output exists yet. The body records constituent IDs/definitions, allowing mixed materials, rather than a family plus a units count. Body ID and item ID have different meanings. Snapshot contains sufficient members/progress to render the compound and display eligible remaining ingredients. A04 defines branching, ranked completion, preservation of leftovers and failed-contact breakup of original members; optional trauma loss requires an explicit effect. Initial proposal: partial clusters cannot be sold, routed to reserve, or installed; they remain on the field until resolved.

Restoration: the target body holds its original target instance plus attached input instances until recipe completion. Use a new output instance and retire all consumed inputs, including the damaged target. Preserve the target's body ID/position when replacing it in the field, so an active anchor can remain attached to that body; revalidate footprint/bounds and any retained effects. Target body never inherits incoming projectile velocity by default. If a body is removed, its effects are cleared; stale instance/body references are rejected. This is a proposed identity rule; A04/A12 should review exact transitions. No item is represented both as a separate field body and a constituent of a cluster.

Ownership path:
- Successful intake -> field body membership -> field cluster membership or completed transformation -> field output.
- Field single -> commercial cargo / reserve / recovery allocation, with explicit return to field where allowed. A machine may own a pending ingredient until its recipe completes.
- Fuel, repairs, accepted quota delivery, failed delivery, recipe consumption or destruction retire the relevant instances exactly once. Effects or animation cannot own a second copy.
- Run end: commercial cargo automatically sells, designated recovered equipment transfers to persistent inventory, and uncollected/operational items settle under A09 rules. Recovery shares capacity or uses defined allocation, still undecided. Installed loadout references persistent owned items; it does not duplicate them. No acquisition of an equipment-granted ability until next run's validated loadout; non-equipment effects execute only at their declared lifecycle/trigger.

Invariants: each live instance has exactly one owner; each field body has nonempty unique members; each member belongs to only one body; all references valid; no item can be sold, retained or consumed twice; rejected commands leave state unchanged; atomic validated transformations and transfers; deterministic results for seed/config/command sequence. Domain events record successful transitions after state changes. Presentation uses snapshots and IDs, not mutable model references.

## 4. Representative examples (illustrative, not final recipes/balance)

| Example definition/body | Category/family | Physical/action behavior | Recipe or use |
| --- | --- | --- | --- |
| iron.raw | Material / iron | Chunky launchable rock, one cargo slot | Refine, repair, quota, sale, mixed recipe |
| copper.raw | Material / copper | Rounded warm nugget, launchable | Electrical fabrication, sale |
| carbon.raw | Material / carbon | Dark jagged shard, launchable | Fuel, steel, sale |
| steel.basic | Material / steel | Finished ingot, launchable by definition | Candidate Fe + Fe + C output; sale or later fabrication |
| fuel.cell | Consumable / fuel | Distinct manufactured shape, no identical merge unless recipe defined | Reactor, sale if permitted |
| [iron.raw #1, carbon.raw #2] | Temporary field body, no standalone definition | Two visible component outlines, neither constituent individually available | Candidate incomplete steel recipe; another iron may finish |
| engine.a.damaged | Equipment target / engine A | Larger drifting body, not launchable | Candidate accepts Fe and Cu, can scrap/sell as permitted |
| engine.a.functional | Equipment / engine A | Heavy non-launchable body, routable | Completed repair; recovery or commercial sale |
| engine.advanced.pristine | Equipment / advanced engine | Complete premium drop, heavy | Recovery/install before a future run or automatic sale |
| gland.bioenergy | Biological equipment / gland | Organic silhouette; behavior explicitly configured | Recovery, active/passive effect references |

Example IDs are placeholders. A03 decides mineral forms and values, A04 recipes, A10 loot, A11–A12 equipment behavior. No numerical mass, tier counts, price changes or new gameplay assumed here.

## 5. Acceptance and smallest experiment

Before a production item-model slice, demonstrate the model in a small engine-independent fixture with current basic ores, a mixed-product definition, one damaged target and one pristine equipment definition. Add one item by data/configuration without changing the ownership code or renderer selection rules. Test invalid definitions/references, distinct IDs, legal/illegal transfers, partial membership exclusivity, consumed IDs, no duplicate sale/recovery, deterministic snapshot/replay, and anchor behavior when a target is replaced or removed. Validate shape and destination queries without loading graphical assets. Retain the current playable prototype until a focused migration is justified; no wholesale rewrite or engine choice in A02.

Open for user review: category/tag vocabulary, whether partial clusters may ever be manually separated or stored (failed-contact breakup is now confirmed), target identity replacement semantics, equipment damage/fragility, future cargo size costs. Exact recipe collisions, values, tiers, weights and rarity odds remain dependent design tasks. The proposed baseline intentionally preserves current cargo and collision behavior where it does not conflict with future mixed recipes. A02 design draft complete, not approved/verified; proceed with A03 draft using these assumptions without treating them as permanent requirements.

## 6. Universal data-driven effects

See [EFFECT_SYSTEM.md](EFFECT_SYSTEM.md). All item definitions may reference typed effects or abilities and explicit activation/lifetime bindings, not only equipment. E.g. an installed engine contributes a continuous ship travel-speed modifier; iron consumed in a repair contributes an instant resource restoration. Gameplay systems query registered attributes or use explicit rule hooks, not item-specific code. An unknown attribute/effect is rejected at catalog validation until its consumer or handler exists. No automatic effect from mere ownership. This architectural direction supplements A02; detailed stacking/activation rules remain A12 work.

Attribute/effect bindings must resolve to strongly typed registered contracts at catalog load, using stable opaque serialized references rather than attribute name strings. See [EFFECT_SYSTEM.md](EFFECT_SYSTEM.md) section 3a. Item definitions remain data-driven and do not hold concrete consuming system references.

## 7. Recipe integration (A04 draft)

See [RECIPE_SYSTEM.md](RECIPE_SYSTEM.md) for counted exact definition references, designated target roles, atomic transformation, mixed partial bodies and compound completion with explicit best-recipe priority, declared outputs and preserved leftovers, plus failed-contact demerge and scatter of original instances. This uses the existing instance/body distinction and preserves item ownership. A04 rules are proposed, pending review; do not treat them as implemented.

A partial field body may optionally carry authoritative stability creation/expiry ticks as transient core state (A04/A05 experiment), not an item property or UI timer. Expiry releases original constituent instances via the common demerge operation; completed items do not inherit partial expiry. Presentation maps partial state and breakup events to reusable cosmetic effects; no gameplay dependency on animation. See [RECIPE_SYSTEM.md](RECIPE_SYSTEM.md).

## 8. P5a feasibility fixture

The isolated headless JS fixture in prototype/item-contract.mjs separates bound definitions, original item instances, and field body identities. It binds explicitly assigned numeric catalog IDs, validates basic references and physical/action metadata, uses immutable item records and private exclusive membership/storage, and emits detached snapshots/plans. A small starter catalog includes ore forms, mixed products, damaged/functional/pristine engine definitions. Contact is an explicit headless command; no physics solver or live simulation integration. Storage/recovery transfers preserve item IDs, settlement is idempotent and mutually exclusive, and target replacement retains body identity and existing anchor metadata. The anchor value is only fixture metadata, not a skill or timer implementation. A placement predicate simulates rejection; actual geometry and authoritative routing/consumption predicates, fuel/repair/quota accounting, events, typed effect binding and persistent recovery integration remain to be implemented/verified. No final language choice or production-ready A02 claim. Tests cover identity, stale commands, transfers, catalog validation, ranked completion, failure conservation and replay. User accepted P4 before beginning this work.

## 9. P5b migration sequence

P5b1 uses prototype/legacy-catalog.mjs to bind stable definition IDs for all 13 current forms; raw and first refined IDs match the future starter catalog, with reserved IDs for legacy tiers 3/4. It derives existing mass/value/fuel/repair settings from the session configuration at construction and registers the legacy three-identical-input recipes in the shared catalog. The current Session queries bound definitions for body mass, sale value and reactor/repair/processor eligibility/rewards. This is intentionally a transitional step: family/tier/units remain the authoritative live representation until P5b2, and the bound recipe plans are tested but not yet used for live matching. No fake constituent IDs are introduced into gameplay. P5b2 should create distinct original immutable instance IDs and field-body IDs, preserve members on partial/failed/expired contacts, preserve instance IDs on storage transfers and pending processor input, retire consumed IDs, and derive transitional rendering fields from members rather than maintaining independent mutable counts. Replace direct fixture mutations of family/tier/units with legal fixture creation helpers. P5b3 wires the same resolver for preview/commit and line selections, tests actual geometry placement and leftover identity before retiring legacy matching. Only then enable new products/recipes. Do not retain duplicate long-term implementations. No runtime engine selection or final attribute/effect contract implied.

Use [ITEM_REFERENCE.md](ITEM_REFERENCE.md) for per-definition identities, acquisition, effects, and asset contracts. Runtime catalog definitions and validation remain authoritative for implemented behavior.
