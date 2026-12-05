# Basic ores and visual discovery — A03 design refinement

Status: user confirmed core design directions; starter catalog and numerical values proposed for review/playtesting. No implementation. See [ITEM_SYSTEM.md](ITEM_SYSTEM.md), [ITEM_CATALOG.md](ITEM_CATALOG.md), [EFFECT_SYSTEM.md](EFFECT_SYSTEM.md), [INTERACTION_DESIGN.md](INTERACTION_DESIGN.md) and [ROADMAP.md].

## 1. Confirmed design decisions

- Two or three identical-material refinement stages, then meaningful progression through mixed-material recipes rather than a universal four-tier ladder.
- Refinement visibly changes physical form (raw rock to ingot, compressed pellet, etc.), not merely size or a numerical tier label. Maintain family identity through silhouette, material/palette and motif.
- Materials have different physical behavior; use configurable physical parameters and common simulation rules. Revised A04 direction: incompatible active contacts break incomplete compounds and scatter all original materials; ordinary singles bounce intact by default, passive contacts remain harmless. Optional trauma-sensitive items are a later design question; no general ore destruction or hidden durability. A05 validates control feel.
- Raw and refined materials have different useful applications. Neither must strictly dominate the other.
- All initial refinement, mixed-material fabrication and restoration occur directly on the belt through the common interaction. Do not introduce dedicated fabrication/assembler/smelter machines in the core loop. Existing reactor, repair and cargo routes remain. Existing experimental machine fuel recipe is legacy prototype behavior, not a required production design; retain the prototype until a validated replacement is implemented. Additional machines may be considered later only if justified.
- Sale-value relationship is recipe-specific: the output may be worth more than, equal to or less than the sum of input sale values. Even a lower-value output can be desirable for slot compression or operational use. The same material family may have transitions/recipes of all three kinds; no universal tier price multiplier.
- Fundamental UX constraint: teach through behavior, affordances, icons, animation and contextual previews. Minimize memorization and extensive text. Optional labels/details/accessibility equivalents remain available; do not rely on color alone. Apply this to all future systems.

## 2. Proposed minimum ore catalog

Start with two forms per common family; a third may be added when a new gameplay use warrants it. Initial arrivals are raw forms. Exact catalog IDs are conceptual names, not runtime attribute identifiers. All values and uses below are hypotheses to validate against A04/A07/A09/A10. No new family added to the common drop pool.

| Form | Visual identity | Candidate uses | Example sale credits | Example relative mass |
| --- | --- | --- | ---: | ---: |
| Iron ore | Squat angular steel-blue rock, broad metallic facets | Emergency hull repair, raw quota, steel ingredient | 2 | 1.3 |
| Iron ingot | Flat-sided steel-blue bar with broad highlights, distinct manufactured silhouette | Machinery restoration, fabrication, advanced quota | 6 | 1.5 |
| Copper ore | Rounded orange-bronze nugget, curved veins | Fuel fabrication, raw quota, sale | 2 | 1.0 |
| Copper ingot | Warm copper bar with characteristic warm metallic highlight/seam | Electrical repair/restoration, advanced fabrication | 9 | 1.2 |
| Carbon | Dark angular shard with bright readable edges, matte cracks | Emergency reactor fuel, steel ingredient | 2 | 0.7 |
| Compressed carbon | Compact dark faceted pellet, retains carbon crack/edge motif | Higher-energy fuel, advanced fabrication | 5 | 1.0 |

Examples: 3 iron ore -> iron ingot (6 vs 6); 3 copper ore -> copper ingot (9 vs 6); 3 carbon -> compressed carbon (5 vs 6, candidate fuel return 20 vs 3*5=15). Each complete product occupies one cargo slot initially. Values demonstrate equal/increased/decreased total sale return, not final balance or restrictions on a family. Recipe inputs and uses require A04; energy figures require A07. No arbitrary effect for merely owning a material: use explicit typed effect bindings, e.g. carbon consumed by reactor restores energy once.

Candidate raw common intake weighting Fe 35, Cu 30, C 35, normalized within common pool; 1% premium roll remains separate candidate, as in item catalog. At 1% premium, unconditional weights are 34.65%, 29.7%, 34.65%, plus 1% premium. This distribution is not a fairness guarantee; A06/A07/A10 must verify fuel and quota availability and decide drought safeguards. All sectors use same definitions and visual language.

Physical behavior: test common launch impulse and mass-dependent response (iron slower under same pull, copper baseline, carbon faster), with common damping initially. Larger/heavier forms need not be bigger in every dimension; derive actual bounds from shared geometry. Relative mass above is illustrative; tuning must keep touch aiming predictable and heavy items still controllable. Show actual strength/direction and optionally a short predicted path computed from authoritative physics; do not promise a full path if not simulated. No hidden per-material hit points; optional explicitly defined trauma effects are deferred. Test weight perception, compound momentum and collision geometry in A05 before committing numerical physics.

## 3. Visual learning and progressive disclosure

Teach one mechanic at a time through a small guided first expedition, not a lengthy manual or modal tutorial. Candidate sequence: first demonstrate same-family refinement (few items, safe space); then direct routing to reactor and repair; then quota; then one mixed recipe; only later more complex targets and skills. Keep each guided scenario achievable with seeded supplies; do not force a new recipe to be guessed under survival pressure. Tutorial may use short optional hints, skip/replay, and optional accessible text; normal play should be understandable from UI.

When an item is selected or being aimed, highlight compatible targets (outline/pulse/icon, not only color), show incompatible targets with a distinct warning marker, and reveal compatible destinations with a matching material or purpose icon. Show only context-relevant recipe possibilities rather than putting every recipe on every item. For a selected partial body, display small ghost silhouettes of missing ingredients and a preview of the output; for branching outcomes, show a compact pair of ingredient->output options. Candidate preview for Fe+Fe: Fe icon -> iron ingot; C icon -> steel. Use the same queried authoritative recipe service as actual collision resolution; no UI-specific recipe table. An incompatible impact must remain dangerous but be visually distinguishable before firing; don't imply passive collisions destroy objects.

For a new recipe discovery, show a short transformation animation, ingredients visually joining into the result, and a concise unlock/discovery cue. Reuse an optional compact recipe reference/inspect view with ingredient icons and output, preferably between runs or on demand, not a required reading screen. A04 must decide availability/discovery rules; UI preview must not hide critical compatibility information merely because the player hasn't discovered a recipe. Distinguish purpose icons (energy, repair, fabrication, quota, credits, recovery) from material icons; contextual routing target previews show expected outcome (energy bar gain, hull repair, quota count, value) before committing. Do not cover the belt with persistent text or large overlays. Color, silhouette, borders, motion and sound work together; sound is optional. Accessible labels and numerical detail remain available.

Candidate UX acceptance: on a phone, a new player without a manual can identify Fe/Cu/C and distinguish raw from refined forms; predict at least one valid and one invalid collision; complete a basic refinement, route fuel, deliver required quota, and create one mixed product with contextual visual cues. Observe confusion, incorrect collisions, time to first successful action, tutorial skips and ability to repeat unaided. No numerical success threshold yet; set after first observed baseline. Verify contrast and touch targets, including grayscale distinction. No claim these tests have been run.

## 4. Next design work

A04: define minimum direct-contact recipe graph, valid partial combinations, branching hints, two-input versus three-input completion, ambiguity/priority, pair+pair conservation, output motion and target restoration; no separate fabrication machine requirement. Use two ore forms and one steel/fuel candidate and a representative engine target rather than a full production catalog. A05: compare physical behavior and visualization on current prototype with user playtest. A07/A09/A10: balance actual fuel, prices, weights and quotas. A15: apply learn-by-doing and contextual visual grammar to all UI (skills, equipment, map, etc.). A03 remains design draft pending catalog review and playtest, not implemented/verified.

A04 design draft: [RECIPE_SYSTEM.md](RECIPE_SYSTEM.md) proposes five starter direct-contact recipes (three refinements, steel and fuel cell), all with three inputs. Numerical balance remains open. See the draft for compound matching and visual previews.
