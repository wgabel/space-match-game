# Space Match — Game Design

Working title: Asteroid Refinery. Repository: space-match-game.
Status: initial design baseline, 2026-12-05.
See [ROADMAP.md](ROADMAP.md) for implementation order.

## 1. Vision

A 2D real-time Merge-3 game combining industrial resource management, survival, cargo optimization and expedition-based progression. The player is the refinery operator aboard an asteroid-mining spaceship, not its pilot. Asteroid mining happens automatically off-screen. Pirate attacks and other external hazards occur as random events; the player responds through refinery operations and repairs, not piloting or combat.

Four competing priorities define the game: survival (fuel and machine supplies), profit (valuable sale minerals), growth (investment in equipment), and cargo efficiency (value per limited slot). The same materials can serve multiple priorities. Merging everything into the highest possible tier should not always be the best decision.

The core loop is mine → merge → process → fuel machinery → respond to random events → optimize cargo → run ends → automatically sell remaining commercial cargo → repeat. Only refinery operations, equipment-granted refinery skills and event responses are playable activities during a run. Equipment purchases and other progression, if introduced, occur strictly between runs.

## 2. Expedition and screen

Use a 2D industrial control-panel view. Raw materials arrive from an off-screen mining intake and slowly move across the processing area, preferably top to bottom initially. Avoid a conventional static square matching grid. Display reactor energy, warnings, commercial cargo occupancy and value, operational storage, and machine inputs. Credits belong to the between-run economy; cargo value is only an estimate until automatic settlement. Show active event warnings, repair demands and their consequences.

The processing area creates natural time pressure: resources accumulate at its solid bottom floor except where they enter a narrow company quota chute. A crowded field throttles intake. The player can select materials to merge, route them to machines, store them, recover them from storage, or discard/recycle them. Later options include controlling conveyor and mining speeds, with operating costs.

Primary interaction: draw a line connecting three matching moving items; other items can obstruct connections. Clear blockers by merging them or quickly tapping to nudge them a small distance in a seeded random direction. Draw a distinct routing line from an item to a machine or cargo destination; accepted items rapidly travel there. See [INTERACTION_DESIGN.md](INTERACTION_DESIGN.md) for initial gesture policies and replaceable interaction architecture. Exact gesture thresholds, orientation, belt geometry and layout remain subject to playtesting.

Alternative under evaluation: select and fling minerals toward matching minerals using lightweight 2D physics. Line and fling interaction prototypes will be compared before choosing a final control scheme; see [INTERACTION_DESIGN.md](INTERACTION_DESIGN.md).

## 3. Materials and transformation

Merge exactly three items of the same family and tier into one item of the next tier. The output remains available in the processing area. Merging compresses three cargo-equivalent units into one; sale value may increase, stay equal or decrease relative to the combined ingredients, depending on the recipe and operational benefit. No direct merging inside storage. Highest-tier items cannot be merged further until new tiers are introduced.

Refined direction: two or three ore forms per family, then further progression through mixed-material recipes. Forms visibly transform (rock to ingot or pellet) while retaining family identity. Refinement, mixed fabrication and restoration occur directly on the belt using the common interaction. Do not require dedicated crafting machines initially. See [ORE_SYSTEM.md](ORE_SYSTEM.md).

Initial families: iron (structure, repairs), copper (electrical components), carbon (fuel, composites). Later: silicon (electronics, automation), energetic crystals (advanced fuel and technology). Aim for at least two meaningful uses for every family. Metals, crystals and manufactured items should be visually distinct. Fictional refining and fuel recipes are gameplay abstractions, not chemistry.

Illustrative sale prices per item: T1 2, T2 9, T3 40, T4 180, T5 800 credits. T3 represents nine raw items; T5 represents 81. The existing experimental prototype uses four tiers; the revised ore design uses two or three. These legacy example values are not balanced commitments; use recipe-specific prices rather than a universal multiplier.

## 4. Energy and machinery

The main reactor powers mining and the refinery. It drains energy over time; additional active machines consume more. Fuel must come from collected, merged or crafted resources. Machines may also require their own consumable inputs (e.g. maintenance components, coolant or processing reagents). Credits must not trivially replace operational supplies.

Starting design: mining laser supplies raw materials; refinery enables merging; reactor consumes carbon-based fuel; storage and cargo handle routing. Carbon can be consumed in an emergency at low efficiency; refined fuel provides better return per raw input, balanced against time and processing energy. Example energy values: raw carbon 5, refined carbon 20, fuel pellet 80, crystal energy cell 300, advanced reactor cell 1200. Tier mapping, recipe counts and actual costs are provisional.

Potential later extensions only if playtesting justifies added complexity: smelter, assembler, recycler, cooling system, auto-sorter, auto-merger. No new dedicated crafting machines in the initial loop; existing reactor, repair and cargo routes remain. Existing processor is an experimental baseline, to be replaced by validated direct-contact crafting later. Selective shutdown is deferred with additional machinery. Example recipes to test: carbon + copper → fuel pellet; copper + silicon → circuit board; iron + circuit board → repair kit; crystal + circuit board → energy cell. Define exact input tiers and counts before implementation.

A depleted reactor stops mining and processing. If the player has no usable fuel or recovery path, the expedition ends. An emergency battery/recovery window is a proposed fairness mechanism, not a way to continue indefinitely. Individual machine starvation should disable that machine rather than necessarily end the run. Critical resource scarcity must be visible and understandable; prevent unavoidable early failures caused solely by random spawn droughts.

## 5. Storage and commercial cargo

Separate three systems:
- Processing area: moving resources with limited residence time.
- Operational storage: small fixed reserve for fuel and crafting ingredients.
- Commercial cargo: fixed number of sale slots per expedition. All items occupy one slot initially, regardless of type/tier. No stacking.

All remaining commercial cargo is sold automatically when the run ends, including after resource exhaustion. No selling, trading, market interaction or manual cargo sale occurs during a run or is required afterward. Start with a proposed 12 slots (test smaller capacities). Players decide whether to secure low-value cargo now or reserve space for more valuable refined items. Cargo becoming full is NOT a game-over condition. Players can remove an item, discard it or return it to the processing area, and replace it with a better item. A cargo item may be sacrificed to keep machinery operational or repair event damage. Do not merge in cargo. Returning items must not create free duplication or unlimited time-pressure bypass; test retrieval restrictions/costs if cycling storage becomes dominant.

Merging compresses inventory: nine T1 items worth 18 credits occupy nine slots; three T2 items worth 27 occupy three; one T3 worth 40 occupies one. Higher value per slot is a central reward.

Cargo upgrades and ships are primarily purchased between expeditions, so capacity is fixed during a run. Larger ships can cost more to operate. Illustrative ship sizes: 6, 9, 12, 18, 24 slots. Optional later alternatives: special shielded/refrigerated compartments, weight or size differences. Do not introduce inventory packing puzzles in the prototype.

## 6. Run structure and economy

During a run the player only mines (automatic off-screen intake), merges, processes, fuels machinery, handles random events, uses equipped refinery skills and optimizes cargo. Repairing damage is a resource-processing/routing action, not a separate minigame. No ship piloting, combat controls, manual sales, shopping, upgrade menus or station activities interrupt the run.

When essential resources are exhausted and recovery is impossible, or another defined terminal condition occurs, stop the simulation and automatically sell every remaining item in commercial cargo at its configured sale price. Credit the earnings exactly once, then show a results screen with the end reason, cargo sold and credits earned. Operational reserves and uncollected materials are not commercial cargo. No manual sale or claim button is necessary. A failure is not grounds for forfeiting the remaining cargo by default. Voluntary early termination and additional end conditions remain open design questions, not required gameplay mechanics. Finite fields or declining yield may be evaluated later if runs become indefinite.

Between runs only, credits may purchase machinery, upgrades and ships; no separate station simulation is required. Physical materials feed operations, energy powers machinery. Optional progression and expedition requirements remain between-run configuration; quotas are fulfilled through normal in-run resource handling. Cargo sale prices reward higher tiers, but recipes and emergency demands preserve lower-tier utility.

## 7. Progression and content

Early game: manual selection, simple fuel and small cargo. Mid game: basic crafting, machine improvements, sorting and automatic low-tier merges. Late game: specialized production chains, advanced power, selective automation and larger ships. Automation removes repetitive work, not decisions: reserve thresholds and routing priorities should preserve meaningful trade-offs.

Candidate sectors: common asteroid belt (iron, carbon, copper); frozen belt (crystals and temperature); volcanic belt (valuable ores and heat); exotic field (rare materials and advanced recipes). Each changes spawn distribution and/or operating conditions. Random events are a core run mechanic, not optional late-game content. See the event section below.

## 7a. Future expedition type: ship salvage

Asteroid mining is the first source of items, not the limit of the game. Later expeditions may recover debris from derelict spacecraft, wreck fields and abandoned stations. The salvage operation happens off-screen and feeds the same moving processing area. Players remain refinery/salvage operators, not pilots.

Salvaged items include mechanical fragments, damaged machinery, engine parts, weapon modules, electrical systems, hull sections and ordinary furnishings such as seats. Matching items can be semi-merged and then restored through the same Merge-3 interaction used for minerals. A restoration chain can have its own meaningful names and artwork instead of simply producing larger versions of the same fragment. Illustrative chains: engine fragments → damaged engine assembly → refurbished engine → advanced engine; seat fragments → damaged seat → restored seat; circuit fragments → recovered circuit board → functional control module. Exact chain lengths, values and recipes are provisional.

Each item may have several destinations: merge to restore/refine it, scrap it in a recycling machine for useful raw materials, route compatible components to emergency repairs or machinery, or store it for automatic sale. Functional equipment can also be recovered for permanent ship upgrades between runs. Even mundane debris should have value as recyclable input or sale cargo. Engines could improve extraction efficiency or reduce energy consumption; recovered weapon/defense modules could mitigate pirate damage automatically (no direct combat controls). Furnishings might simply be valuable salvage or yield useful materials.

Preserve fixed cargo pressure and automatic run-end sales. Future candidate: a limited recovery allocation sharing the cargo budget, designated during the run via the normal cargo-routing interaction. Commercial cargo sells automatically at run end; designated equipment is automatically transferred to persistent inventory for installation between runs instead of being sold. No manual sale phase or in-run upgrade menu. The same item must never be sold and retained/installed. The exact reservation UX and capacity rules remain open.

Some items are non-launchable merge targets: for example, a damaged ship engine is too bulky to fling but can be restored by accurately launching compatible engine components into it. Such objects may drift through the processing area as normal, or have a separately defined movement policy; non-launchable does not automatically mean stationary. Compatible impacts advance restoration at the target rather than launching the heavy assembly across the field. The initial candidate is two compatible component hits to restore an engine (target plus two inputs); exact recipes, progress states and whether particular heavy objects tolerate incompatible impacts remain playtest decisions. The legacy prototype destroys both bodies on incompatible active impacts. Revised A04 design replaces this with failed-contact demerge/scatter; ordinary items remain intact. Optional explicit trauma effects on machinery or biological items remain undecided. Completed equipment may be routed to cargo, recovery or recycling as permitted, regardless of launchability.

Salvage sources require a viable operational resource supply, e.g. recovered fuel, energy cells, recyclable metals or emergency reserves. Balance each expedition independently so players are not forced into unavoidable resource starvation. Salvage must reuse the established simulation, gestures, merging, processing, event and cargo systems. It is future content after the base mining loop is validated, not part of the current prototype.

## 8. Random events and emergency repair

Events are generated by the simulation from configurable, seeded probabilities. They should vary the demand for minerals and create decisions using the same processing interface. Each event exposes the affected system, required resources, urgency and consequences. Do not introduce unrelated minigames or direct combat.

Pirate attack example: pirates fire on the ship off-screen, damaging its hull. Show one or more breaches and a repair requirement (e.g. refined iron or crafted repair material). Route suitable minerals from processing or cargo to the damaged hull. Unrepaired breaches can degrade ship integrity over time; critical unrecoverable damage ends the run. Exact damage rate, repair recipe, timing and integrity thresholds are provisional. A repair consumes its input exactly once; cargo used for repairs cannot also be sold. The player cannot control weapons or fly the ship to escape.

Other candidates: rich asteroid (temporary increased yield), mining malfunction (repair restores intake), reactor instability (higher fuel demand), solar storm (temporary disruption), conveyor jam (repair restores throughput), unknown mineral (new processing opportunity). Favor readable, solvable events and warning windows. Balance event frequency, severity and resource availability so unavoidable early failures are exceptional. Implement one pirate/hull-repair event in the MVP; expand only after playtesting.

## 9. Presentation

Industrial science-fiction 2D aesthetic: dark machinery, clear ore silhouettes, readable tier markers, distinct cargo and operational zones, glowing reactor, moving belts, pistons, sparks and restrained merge particles. Use motion and color plus symbols to communicate selection and warnings; avoid effects obscuring input. Pixel art or clean illustrated sprites are both candidates. Sound: machinery hum, merge impacts, cargo transfers, reactor warnings and ambient electronic music. Healthy and struggling machinery should sound different. Include sound/music controls. Final style and target platform are not yet selected.

## 10. Prototype scope and validation

One continuous processing area, three resource families, four merge tiers, manual merge and routing, reactor drain, carbon fueling, separate limited commercial cargo and small operational reserve, estimated cargo value, a seeded pirate attack requiring mineral-based hull repairs, resource exhaustion or critical damage ending the run, automatic cargo sale, payout and restart. Add between-run upgrades only after this complete loop is playable. No combat controls, manual selling, complex research, advanced automation or multiple ships in the initial loop.

Observe whether players understand why a run ends; whether fuel competes with cargo; whether capacity creates genuine replacement decisions; whether merging moving items feels satisfying rather than frustrating; whether higher tiers justify time and fuel; whether players can understand and respond to events, and whether sacrificing cargo for emergency repairs creates meaningful choices. Track run duration, raw supply/merge counts, fuel input and consumption, losses, cargo occupancy/value and end reason. Use controlled spawn seeds for repeatable balance tests, but evaluate human play as well.

## 11. Design decisions and open questions

Established direction: 2D, off-screen mining, moving ores, Merge-3, mixed recipes and machinery supplies, resource exhaustion ends a run, limited sale cargo per run, random events resolved through resources, automatic sale of remaining commercial cargo at run end, and optional between-run progression. The additional mechanics above are baseline proposals to refine through testing, not all mandatory launch features.

Open decisions: platform/engine, portrait versus landscape, selection radius and movement model, exact energy/spawn balance, capacity, storage retrieval constraints, event rates and repair recipes, optional voluntary termination, persistent upgrades and visual style. The roadmap deliberately starts small and postpones speculative systems. Update this document when a design decision changes.

## Company quota and expedition access

A run has a company-imposed delivery quota, separate from commercial cargo. A small physical opening in the bottom floor receives falling items; the remaining floor retains items, creating congestion and aiming decisions. Delivery requires the whole logical body to fit in the opening. Correct family and exact tier, complete single bodies count toward the requirement and are consumed. P1 follow-up: incompatible bodies are retained and rejected by the gate; active wrong shots incur violations, passive drift/contacts do not. This prevents using the chute to clear unwanted items. No drag-to-chute shortcut: move items into the opening through the existing physical interaction. Initial test configuration for both modes: a centered 64-unit opening in a 360-unit-wide field, three raw iron items required, three wrong deliveries terminate the run, three credits per wrong delivery and five credits per missing quota item at settlement. The chute closes when the quota is met; play continues and commercial cargo remains separate. These are tuning defaults, not final balance. Net earnings may be negative; persistent debt or account deductions are not yet implemented. Cargo still sells automatically exactly once, including failed expeditions. Show gross sale, penalties, quota progress and net result.

Future expeditions can require different types, tiers and quantities of materials. Higher-value and more remote sectors may require material entry costs (paid before departure), capable engines, and a more demanding company quota. Entry costs and in-run quotas are separate requirements; engine upgrades are between-run progression. Define exact costs, retention of resources for entry payments, engine eligibility and unlock rules during progression implementation. Do not introduce manual selling or in-run shopping. Prototype first; tune congestion, aperture width, quota feasibility and penalty fairness through playtests.

## Beginner pacing and intake

Playtest feedback: the player becomes overwhelmed too quickly. Introduce selectable expedition difficulty profiles before starting, initially Training (3 starting objects, 5 s between drops, cap 8, reduced reactor drain, later pirate attacks), Standard (6, 3 s, cap 14), Busy (9, 1.5 s, cap 22). Training is the default. These are tuning profiles, not persistent progression or final sector unlocks. A blocked or full intake waits until the next scheduled delivery. The visible upper drop zone receives minerals from above the plane of the 2D screen, so newly arriving items do not travel through the top wall. The ceiling is a real solid boundary aligned with the visible playing field; upward shots rebound inside it. The drop zone is not a second collision boundary. Quota, routing and cargo rules are unchanged. Test whether initial levels allow deliberate aiming and learning before increasing difficulty.

### Rock shapes and collision rules

Raw and refined minerals use irregular faceted rock silhouettes, not squares. Shapes vary by family; tiers retain clear labels. Physics uses the same convex polygon outlines as the visual representation. A semi-merge is one moving compound body containing two overlapping rock polygons; actual contact with either piece can merge or destroy it under the existing rules. Line obstruction also follows rock edges. Fixed orientation is intentional for the first prototype; evaluate angular motion and rotation separately if they improve aiming rather than adding unpredictable difficulty. Manufactured items may retain more regular silhouettes.

## Expedition item roster (design draft)

See [ITEM_CATALOG.md](ITEM_CATALOG.md) for proposed sector family counts, common intake pools, premium item candidates and rarity rules. This draft is for discussion and does not change current prototype behavior. Sector variety and difficulty pacing are independent.

## Equipment-driven abilities and navigation

See [EQUIPMENT_AND_PROGRESSION.md](EQUIPMENT_AND_PROGRESSION.md) for active/passive abilities, persistent recovered equipment, pre-run loadouts, the in-run skill bar, station purchases and a connected sector map. Equipped abilities modify existing refinery systems, not introduce direct combat or piloting. Equipment recovery is distinct from automatic commercial sales. Map travel, station commerce and loadout changes occur strictly between expeditions. Specific slot budgets, effect parameters and route costs are provisional.

## Visual learning and intuitive interaction

See [ORE_SYSTEM.md](ORE_SYSTEM.md) for user-confirmed A03 principles and proposed starter catalog. All systems should teach through consistent visual affordances, contextual ingredient/output previews and immediate feedback; avoid required extensive text or memorization. Different physical behavior uses shared rules and configurable parameters, not hidden durability or hardcoded material-specific damage resistance; optional typed trauma effects remain open. Existing prototype remains playable until validated replacement.

## Direct-contact recipe system (A04 draft)

See [RECIPE_SYSTEM.md](RECIPE_SYSTEM.md) for proposed starter recipes, exact unordered inputs, branching semi-merges, highest-ranked compound completion, preserved leftovers and failed-contact demerge/scatter and target restoration. No dedicated crafting machine or separate crafting mode is required. Earlier illustrative fuel/engine recipes are not commitments. Legacy prototype behavior remains unchanged until replacement is validated.

### P11 experimental commercial cargo presentation

For the oblique prototype only, commercial cargo is a visible physical bin entered via a top-wall fling aperture instead of a slot grid. Count-based capacity and automatic sale are unchanged; contents occupy free continuous positions and settle under gravity, cannot merge, and can be retrieved. This is a layout/interaction experiment, not approval of volume-based capacity or removal of operational reserve. See PHYSICS_EXPERIMENTS.md P11. Compact settings and unchanged skill behavior are requirements.

P12 direction: landscape Android is the primary oblique prototype layout. Use a small recessed cargo hatch with only upper sprite caps exposed, not a fully displayed inventory or grid. All active gameplay information should use visual cues rather than text or modal/floating informational overlays. Keep explicit setup/help and reports outside the field and preserve existing skills. Remove the processor square from oblique gameplay and default to direct crafting; legacy comparison modes remain available. See PHYSICS_EXPERIMENTS.md P12 for provisional geometry and validation.

P18 direction: the universe uses its own fictional minerals (Ferron, Voltrium, Pyronite), named ore deposits that extract into minerals, and named manufactured products. See ORE_SYSTEM.md P18. No in-field text is added; optional help and reports can name objects. Future sectors can introduce additional minerals and deposit compositions without inflating the initial three-family loop.

The dedicated [ITEM_REFERENCE.md](ITEM_REFERENCE.md) is the lookup for fictional material characteristics, ore compositions, manufactured products, sector distribution concepts and alternate-graphics briefs. Keep the visual grammar consistent across renderers.

P19 introduces a provisional finite ore supply for Oblique Fling with a visible remaining count and separate temporary blockage indication. Only successful scheduled arrivals consume supply; existing initial setup, intervals, probabilities and field cap remain unchanged. Exhaustion stops intake without automatically ending the expedition. See PHYSICS_EXPERIMENTS.md P19 for the trial parameters.

P20 supersedes the Oblique Fling field-count cap and broad landing search: check only the visible central intake ring for legal rock placement. The ring flashes red when blocked, and arrivals retry without spending supply. Other modes keep their old rules. See PHYSICS_EXPERIMENTS.md P20.
