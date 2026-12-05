# Space Match — Game Design

Working title: Asteroid Refinery. Repository: space-match-game.
Status: initial design baseline, 2026-12-05.
See [ROADMAP.md](ROADMAP.md) for implementation order.

## 1. Vision

A 2D real-time Merge-3 game combining industrial resource management, survival, cargo optimization and expedition-based progression. The player is the refinery operator aboard an asteroid-mining spaceship, not its pilot. Asteroid mining happens automatically off-screen. No combat is required.

Four competing priorities define the game: survival (fuel and machine supplies), profit (valuable sale minerals), growth (investment in equipment), and cargo efficiency (value per limited slot). The same materials can serve multiple priorities. Merging everything into the highest possible tier should not always be the best decision.

The core loop is mine → select and merge → distribute → maintain machinery → fill/optimize cargo → extract or run out of resources → settle expedition → improve equipment → repeat.

## 2. Expedition and screen

Use a 2D industrial control-panel view. Raw materials arrive from an off-screen mining intake and slowly move across the processing area, preferably top to bottom initially. Avoid a conventional static square matching grid. Display reactor energy, warnings, commercial cargo occupancy and value, operational storage, and machine inputs. Credits belong to the station economy; cargo value is only an estimate until settlement.

The processing area creates natural time pressure: resources eventually reach its end and are lost or recovered inefficiently. The player can select materials to merge, route them to machines, store them, recover them from storage, or discard/recycle them. Later options include controlling conveyor and mining speeds, with operating costs.

Prototype touch interaction: tap three matching moving items; commit when the third valid item is selected. Provide clear highlights and deselection; expired items invalidate their selection safely. Drag materials to destinations or use an accessible tap-and-route alternative. Exact gesture, orientation, belt geometry and layout remain subject to playtesting. Prioritize readable shapes, large touch targets and low input friction.

## 3. Materials and transformation

Merge exactly three items of the same family and tier into one item of the next tier. The output remains available in the processing area. Merging increases sale value and compresses three cargo-equivalent units into one. No direct merging inside storage. Highest-tier items cannot be merged further until new tiers are introduced.

Suggested progression: raw ore → concentrate → refined mineral → high-grade material. Each family retains recognizable color, shape and tier indicators. Mixed-material crafting is separate from identical-material merging; dedicated machines turn recipes into functional fuel or equipment.

Initial families: iron (structure, repairs), copper (electrical components), carbon (fuel, composites). Later: silicon (electronics, automation), energetic crystals (advanced fuel and technology). Aim for at least two meaningful uses for every family. Metals, crystals and manufactured items should be visually distinct. Fictional refining and fuel recipes are gameplay abstractions, not chemistry.

Illustrative sale prices per item: T1 2, T2 9, T3 40, T4 180, T5 800 credits. T3 represents nine raw items; T5 represents 81. Use four tiers in the prototype; a fifth is optional. These values are not balanced commitments.

## 4. Energy and machinery

The main reactor powers mining and the refinery. It drains energy over time; additional active machines consume more. Fuel must come from collected, merged or crafted resources. Machines may also require their own consumable inputs (e.g. maintenance components, coolant or processing reagents). Credits must not trivially replace operational supplies.

Starting design: mining laser supplies raw materials; refinery enables merging; reactor consumes carbon-based fuel; storage and cargo handle routing. Carbon can be consumed in an emergency at low efficiency; refined fuel provides better return per raw input, balanced against time and processing energy. Example energy values: raw carbon 5, refined carbon 20, fuel pellet 80, crystal energy cell 300, advanced reactor cell 1200. Tier mapping, recipe counts and actual costs are provisional.

Later machines: smelter, assembler, recycler, cooling system, auto-sorter, auto-merger. Allow selective shutdown to prioritize critical systems. Example recipes to test: carbon + copper → fuel pellet; copper + silicon → circuit board; iron + circuit board → repair kit; crystal + circuit board → energy cell. Define exact input tiers and counts before implementation.

A depleted reactor stops mining and processing. If the player has no usable fuel or recovery path, the expedition ends. An emergency battery/recovery window is a proposed fairness mechanism, not a way to continue indefinitely. Individual machine starvation should disable that machine rather than necessarily end the run. Critical resource scarcity must be visible and understandable; prevent unavoidable early failures caused solely by random spawn droughts.

## 5. Storage and commercial cargo

Separate three systems:
- Processing area: moving resources with limited residence time.
- Operational storage: small fixed reserve for fuel and crafting ingredients.
- Commercial cargo: fixed number of sale slots per expedition. All items occupy one slot initially, regardless of type/tier. No stacking.

Commercial cargo is settled on return, not sold instantly during the run. Start with a proposed 12 slots (test smaller capacities). Players decide whether to secure low-value cargo now or reserve space for more valuable refined items. Cargo becoming full is NOT a game-over condition. Players can remove an item, discard it or return it to the processing area, and replace it with a better item. A cargo item may be sacrificed to keep machinery operational. Do not merge in cargo. Returning items must not create free duplication or unlimited time-pressure bypass; test retrieval restrictions/costs if cycling storage becomes dominant.

Merging compresses inventory: nine T1 items worth 18 credits occupy nine slots; three T2 items worth 27 occupy three; one T3 worth 40 occupies one. Higher value per slot is a central reward.

Cargo upgrades and ships are primarily purchased between expeditions, so capacity is fixed during a run. Larger ships can cost more to operate. Illustrative ship sizes: 6, 9, 12, 18, 24 slots. Optional later alternatives: special shielded/refrigerated compartments, weight or size differences. Do not introduce inventory packing puzzles in the prototype.

## 6. Run structure and economy

Station phase: sell prior cargo, buy/upgrade equipment, select asteroid field and eventually accept optional contracts.
Expedition phase: continuous mining, manual processing, fuel management and cargo optimization. After filling cargo, seek to improve its value rather than end automatically.
Settlement phase: tally cargo value, expenses, rewards and failure penalties; carry earned credits and equipment progression forward. Cargo and operating supplies are expedition state, separate from persistent progression.

Provide voluntary extraction to secure earnings (initial proposal: available at any time; later objectives may gate bonus rewards). If no recovery is possible after loss of essential supplies, terminate the run. Exact shutdown penalty remains open; prototype candidate: emergency recovery with reduced cargo payout, rather than automatically losing everything. Clearly distinguish safe extraction and emergency termination. Finite asteroid fields or declining yield may be needed to avoid indefinite farming; not a mandatory timer for the first prototype.

Credits purchase machinery, upgrades and ships. Physical materials feed operations. Energy powers machinery. Research data is an optional future unlock currency. Cargo sale prices reward higher tiers, but recipes and contracts keep lower tiers valuable. Show actual/estimated settlement separately to avoid confusion.

Optional contracts specify quantities, family and tier; rewards justify carrying diverse or moderately refined items. Example: four T3 iron, two T2 copper and one T3 crystal, occupying seven slots. Future market variation must be readable before launch.

## 7. Progression and content

Early game: manual selection, simple fuel and small cargo. Mid game: basic crafting, machine improvements, sorting and automatic low-tier merges. Late game: specialized production chains, advanced power, selective automation and larger ships. Automation removes repetitive work, not decisions: reserve thresholds and routing priorities should preserve meaningful trade-offs.

Candidate sectors: common asteroid belt (iron, carbon, copper); frozen belt (crystals and temperature); volcanic belt (valuable ores and heat); exotic field (rare materials and advanced recipes). Each changes spawn distribution and/or operating conditions. Optional events: rich asteroid, mining malfunction, reactor instability, solar storm, trader, unknown mineral, conveyor jam. Events must present solvable problems rather than arbitrary failure.

## 8. Presentation

Industrial science-fiction 2D aesthetic: dark machinery, clear ore silhouettes, readable tier markers, distinct cargo and operational zones, glowing reactor, moving belts, pistons, sparks and restrained merge particles. Use motion and color plus symbols to communicate selection and warnings; avoid effects obscuring input. Pixel art or clean illustrated sprites are both candidates. Sound: machinery hum, merge impacts, cargo transfers, reactor warnings and ambient electronic music. Healthy and struggling machinery should sound different. Include sound/music controls. Final style and target platform are not yet selected.

## 9. Prototype scope and validation

One continuous processing area, three resource families, four merge tiers, manual merge and routing, reactor drain, carbon fueling, separate limited commercial cargo and small operational reserve, estimated cargo value, extraction/failure, payout and restart. Add station upgrades only after this complete loop is playable. No combat, complex research, random events, advanced automation or multiple ships in the initial loop.

Observe whether players understand why a run ends; whether fuel competes with cargo; whether capacity creates genuine replacement decisions; whether merging moving items feels satisfying rather than frustrating; whether higher tiers justify time and fuel; whether players have meaningful reasons to extract. Track run duration, raw supply/merge counts, fuel input and consumption, losses, cargo occupancy/value and end reason. Use controlled spawn seeds for repeatable balance tests, but evaluate human play as well.

## 10. Design decisions and open questions

Established direction: 2D, off-screen mining, moving ores, Merge-3, mixed recipes and machinery supplies, resource exhaustion ends a run, limited sale cargo per run, expedition settlement and progression. The additional mechanics above are baseline proposals to refine through testing, not all mandatory launch features.

Open decisions: platform/engine, portrait versus landscape, selection radius and movement model, exact energy/spawn balance, capacity, storage retrieval constraints, extraction availability, emergency penalty, persistent upgrades and visual style. The roadmap deliberately starts small and postpones speculative systems. Update this document when a design decision changes.
