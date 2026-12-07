# Interaction design — initial playtest baseline

Read alongside [GAME_DESIGN.md](GAME_DESIGN.md) and [ARCHITECTURE.md](ARCHITECTURE.md). This replaces tap-three selection as the primary merge interaction. Gesture details are provisional and must remain easy to change after playtesting.

## Established behavior

- Merge by dragging a continuous line between three moving items of the same family and tier.
- Other items can obstruct a connection; clearing them by merging or nudging is part of the spatial puzzle.
- A quick tap on an item nudges it a small distance in a random direction.
- Dragging from an item to a reactor or other machine draws a visually distinct routing line; upon accepted delivery the item moves quickly to the destination.
- Additional controls and gesture variants are expected to evolve after playthroughs.

## Initial policies to test

Merge gesture: start on a live processing item; select matching items in order; preview a line and obstruction state. Start with straight segments between item centers, not freehand paths that trivially bypass blockers. Nonselected item footprints block segments; selected endpoints are exempt. Highlight the blocker, keep the already valid prefix, and permit retreat/backtracking or cancellation. Three distinct matching items are required; release commits the merge if all segments and items remain valid. Output appears near the last selected item's position (provisional). Moving items continue to move; attached lines follow them. Re-evaluate obstruction against authoritative logical positions when committing. Do not silently merge an invalid path. Test alternatives: immediate commit on third item, free-form tracing, temporary locking of selected items, forgiving hit areas or grace windows.

Quick tap: distinguish tap from drag with configurable movement and duration thresholds. On release of a tap, send a NudgeMaterial command. Core applies a small seeded random displacement/impulse, constrained to legal positions and without extending item lifetime. A nudge does not merge or consume the item. Test displacement, cooldown, and whether repeated taps trivialize obstacles. Initially use simple logical footprints and bounded movement; detailed physics is not necessary.

Routing gesture: draw from one material toward a valid machine, repair target or cargo slot. Preview destination acceptance, use a distinct line style from merging (e.g. blue dashed line for routing versus solid green merge, plus invalid red broken line). Release over a valid destination commits a RouteMaterial command. Rapid visual travel follows acceptance; source is no longer available for other actions and consumption/deposit happens exactly once. Initial policy: routing is not blocked by intervening ores (the obstruction mechanic applies to merging); evaluate that assumption during playtesting. Invalid/full/incompatible target leaves item in source state. Do not require carrying a material under the finger or open a modal.

Gesture ambiguity: a drag starts provisionally from an item, then switches preview mode based on compatible items/destination hit. Initial rule: a route starts from one item only; once a second merge item is selected, backtrack to one or cancel before routing. Empty-space release, OS cancel, expired source, or ended run cancels without resource loss. A single tap nudges; a drag that happens to end near the start is not a tap. Support pointer/mouse and touch using the same semantic behavior.

## Architecture

Separate raw device input, gesture interpretation, interaction rules and presentation. Use engine-neutral pointer samples (phase, pointer ID, logical position, timestamp), mapping device coordinates in the adapter. A small gesture state machine (Idle, Pressed, Dragging/Linking, Routing, canceled/completed transitions) resolves ambiguous input. The replaceable interaction controller owns only transient gesture state and uses snapshots/queries plus commands; no resource mutation.

Use Strategy at genuine variation points: gesture interpretation/commit policy and authoritative connection validation policy. Geometry and obstruction checks affecting gameplay belong in the portable simulation, not engine collision or UI hit testing. The same authoritative policy provides previews and commit validation; core validates current IDs, positions, paths, family/tier, energy and destination compatibility. If freeform paths are later supported, pass portable path samples as required by the selected rule. Configuration owns touch thresholds, line clearance, nudge amplitude and visual travel time where relevant; separate gameplay and visual parameters.

Commands: MergeMaterials (ordered IDs and required connection data), NudgeMaterial (ID), RouteMaterial (ID, destination ID). Preview queries are nonmutating. Observer/domain events notify presentation of accepted merges, nudges, routing, material expiry and rejection; visual feedback never determines success. Animation is presentation-only initially; if travel time later affects gameplay, explicitly model reserved/in-transit state in core.

Composition root chooses policies/controller implementations. Do not build a generic gesture framework or global event bus upfront. Prefer a small cohesive controller with replaceable policies and pure geometry helpers, then extract additional abstractions as new gestures warrant.

## Acceptance and playtesting

Tests cover tap versus drag, one/two/three distinct items, mismatched items, segment crossing blockers, moving/expired blockers or targets, stale commands, backtracking/cancel, seeded nudge bounds, incompatible/full destinations, routing exactly once, and deterministic outcomes without an engine. Input controller tests use synthetic pointer sequences and fake snapshots/command sink. Adapter tests check screen-to-logical mapping and feedback. Tune line clearance, drag threshold, motion speed, density, nudge strength, commit timing and route feedback in actual play. Never treat a visual animation callback as an authoritative game action.

## Alternative prototype: select and fling (undecided)

The player selects one mineral and swipes/flings it toward matching minerals. Compare this with line-based merging; neither is the final choice. For the first experiment, expose separate modes selected before an expedition (not conflicting gestures within a run). Use the same ore seeds, resource rules and cargo/fuel economy wherever possible.

Candidate collision rule: two matching minerals that collide attach into a temporary two-item cluster, preserving both original units; collision/contact with a third matching mineral consumes exactly three and produces one next-tier mineral. Clusters must have explicit lifetime, movement, ownership and breakup/expiry rules; no partial refinement or duplicated materials. Alternatively test a three-object proximity/contact merge with aim assistance; do not assume three simultaneous impacts are easy to achieve. Nonmatching objects can deflect a moving mineral; use forgiving collisions, bounded launch speed, damping and optional trajectory preview. Initial candidate: tap selects, swipe launches in swipe direction, while machine/cargo transfers use a distinct drag-to-target gesture; resolve ambiguity explicitly. Tap-to-nudge is specific to the line-mode baseline and is not required in fling mode.

Use lightweight engine-neutral 2D motion (position, velocity, radius, drift, impulses, damping, circle contacts and bounded playfield), fixed simulation ticks and stable collision ordering; prevent tunneling with bounded substeps or swept contacts. Do not rely on an engine physics solver for authoritative outcomes. Implement FlingMaterial(id, direction, strength) as a validated command. Collision-triggered merges use the same material transformation service as line merges; the eligibility/trigger policy is interchangeable. Keep motion mechanics and gesture interpretation separate. Observer events report impacts, clusters and merges for visual/audio feedback. Only add the physics necessary for the prototype, not a generic physics engine.

Compare matched-seed runs on merge success rate, time to create fuel, accidental actions, recoverability, cargo value, player workload and subjective enjoyment. Test with and without obstacles and emergency demands. Choose one mode or a deliberately designed hybrid only after playtesting. No commitment to permanent support for both modes.

## First playtest feedback and revised fling policy

Both modes felt overcrowded. Line mode works but was less satisfying than fling mode; keep both for now and prioritize fling improvements. Initial test values: 9 starting objects instead of 12, mining interval 1.5 s instead of 0.65 s, drift 11 instead of 7, soft mining cap 22 field objects. Fling launch strength 6 instead of 4, speed cap 520 instead of 300, damping 1.2 instead of 2.3; two motion substeps per fixed tick. All values are provisional.

On matching contact, two singles immediately combine into one physical body in a semi-merged state labeled 2/3 (not a refined tier). The body preserves the faster incoming object's current velocity, rather than averaging velocity or keeping two independently moving objects. Third matching contact immediately refines to the next tier with the same velocity inheritance; pair + pair yields one refined item plus one leftover single. Partial pairs cannot be routed until refined in this experiment; expiry removes both units. Matching impacts do not apply bounce before joining; nonmatching collisions still deflect. No separate tether constraint or engine physics. Test whether this maintains satisfying one-fling chains without excessive automatic merging.

Semi-merge visual: draw two overlapping outlined mineral pieces as a single object in the prototype. Both move together; the outline is not two colliders. Later replace the rendering with dedicated semi-merge artwork without changing the simulation or merge rules. Third contact produces the normal next-tier mineral.

## Third interaction experiment: aimed shots and destructive impacts (legacy prototype)

Player feedback: spamming upward flings produced random merges without skill. Replace forward swipe with snooker-style press, pull backward, and release. A preview uses the same clamped strength and reversed direction as the authoritative launch; it indicates direction and strength, not a fully simulated trajectory. In this experiment a field mineral continues drifting while aimed. A tap selects it for routing; a second tap on machinery or a cargo slot transfers it. Updated after playtest: a drag released over a machine, cargo or reserve slot attempts routing, with a blue dashed line and highlighted destination. Pulling elsewhere from a field mineral launches in the opposite direction. A rejected transfer must not fall through to a fling. Moving back out of a destination resumes the shot preview. Tap-to-route remains available. This gives destination priority over long pull-back gestures ending in the controls; test the trade-off on touch. Storage retrieval still supports dragging. Line mode remains unchanged.

Legacy implemented collision policy (superseded for future design by revised A04 below): only an active launched body can initiate a merge or destructive impact. Compatible contact creates a semi-merge or final merge using the existing rules and preserves active launch velocity. Incompatible contact (different family, tier or nonmergeable material) destroys both bodies, including all units in a semi-merge. Passive contacts neither merge nor destroy; they separate/bounce. Wall contact and speed below the threshold end shot eligibility. This safeguard prevents ordinary drifting ore from randomly vanishing. No fling cost, cooldown or fixed item lifetime is introduced yet. Evaluate destruction frequency, resource starvation and precision on touch before making these rules permanent.

## Future interaction variant: non-launchable restoration targets

Some salvage items cannot be flung but accept incoming compatible components. A damaged engine is an example of a moving or stationary target with a restoration recipe. The player aims a launchable component at the engine rather than launching the engine itself. Candidate progression: damaged engine + component → partially restored engine; another compatible component → restored engine. Show a distinct outline/icon and restoration progress on the target. Pulling on a non-launchable item must not show a valid shot or execute one; selecting/routing it remains available where permitted. Non-launchable is a capability, not a physical mass assumption. Ordinary drift, destructive incompatible active impacts and target-specific motion are independently defined rules; evaluate whether special protection is needed for expensive targets. Keep this future work outside the current ore prototype.

## Fourth interaction experiment: quota chute

The bottom is a solid floor with a narrow company delivery aperture. Items pile up outside the opening and may be moved, merged or routed normally. The opening is a physical destination rather than a UI drag target; shoot/nudge materials into it or allow them to drift through. Show the required family/tier, delivered count, violations and aperture edges. Correct deliveries are consumed and count toward quota. P1 follow-up: incorrect bodies are retained at the admission gate or rebound; only active wrong shots incur a fine, with eligibility cleared to avoid repeated passive fines. Close the aperture after completion. Wall/floor contact cancels active shot eligibility when the body stops. Test both modes, particularly congested bottom rows and whether tap nudging is sufficient in line mode.

## Fifth interaction experiment: difficulty and visible intake

Training is the default, with three starting items, one delivery every five seconds and at most eight field items. Standard and Busy increase arrival pressure. The upper 56 logical units form a visible drop zone; new ore arrives at an available position in this zone with a short shadow/fade landing effect, representing movement from above the 2D plane. The ceiling is solid at the visible top of the field and the lower edge of the drop zone has no collision wall. Incoming items do not need an exception to the ceiling. Upward flings remain inside the field and lose shot eligibility on wall impact. Blocked arrival positions delay intake. Test pacing and ceiling feel in both control modes.

### Irregular mineral outlines

Render minerals as faceted rock pieces, with different silhouettes per family. Semi-merged items show two overlapping outlined rocks; they still move as one body. Use polygon edge contacts rather than invisible circles for fling and passive collisions. Line blockers use polygon edges; exact touch hits take priority over forgiving padded hits. Keep orientation fixed during this experiment so shot planning stays predictable. The drop effect uses a shadow/fade at the actual landing footprint rather than scaling the collision outline.

## Future skill bar interaction

See [EQUIPMENT_AND_PROGRESSION.md](EQUIPMENT_AND_PROGRESSION.md). A compact bar outside the field displays equipped active skills, duration/cooldown and charges. Tap a non-targeted skill to activate; tap a targeted skill then choose a valid field item or cancel. Targeting must not also fling, nudge, merge or route. Core validates activation and owns effect lifetimes; rejected/canceled targets do not consume cost or cooldown. Passive indicators are noninteractive. Test with one targeted and one untargeted skill before expanding.

## Visual discoverability and material behavior (A03)

See [ORE_SYSTEM.md](ORE_SYSTEM.md). Teach one mechanic at a time with contextual visual cues rather than required reading. On aim/selection, communicate compatible targets/destinations and incompatible-impact danger through shape, icon and outline; show missing ingredients and candidate output for partial recipes. Preview from authoritative rule queries, not duplicated UI logic. Raw/refined physical forms are recognizable without labels; optional accessible text remains. Different physical responses use shared collision rules and data-driven mass/launch parameters; default failed contacts scatter instead of destroy, with optional trauma effects deferred. A05 validates actual touch feel and geometry.

## Direct-contact recipe preview (A04 draft)

See [RECIPE_SYSTEM.md](RECIPE_SYSTEM.md). Use one authoritative recipe query for compatible partial, highest-ranked completion with leftovers, failed/scatter and optional trauma contact previews; no UI-specific recipe table. Selected partials show ghost ingredient/output icons; avoid persistent overlays on unselected objects. Restore a non-launchable target by hitting it with each required ingot in either order. Compound contacts choose the highest explicitly ranked feasible recipe, produce declared outputs and preserve unused original items. Failed active contacts break partial bodies and scatter their members; incompatible singles bounce intact. Scattered bodies lose active shot eligibility by default to avoid uncontrolled recursive transformations. Optional fragile-item trauma remains undecided. A05 evaluates chaos, placement, chute fairness and touch readability. Existing interaction experiments are unchanged until reviewed and playtested.

## Semi-merge presentation effects and stability experiment

Use a common enclosing outline plus visible constituent silhouettes for all incomplete mobile merges, including mixed materials. Optional subtle cosmetic jiggle reinforces instability without materially changing the authoritative footprint or touch target. If a gameplay lifetime is enabled, show remaining fraction with a draining perimeter and increasingly urgent gentle pulse; no rapid flashing and provide static/reduced-motion equivalent. Distinguish partial-state outline from selection and recipe compatibility (e.g. continuous outer contour vs separate aim markers). Do not overload every item with a number or animated text. On committed demerge, animate the outline splitting and optional particles/audio while rendering real independent bodies at authoritative positions. Cosmetic motion must not imply a false trajectory or collider. UI presentation effects are data-defined reusable visual handlers, selected by semantic snapshot state or committed event, with configurable outline/pulse/jiggle/timing/color/audio. They never own gameplay clocks, positions, collision or recipe decisions. See [RECIPE_SYSTEM.md](RECIPE_SYSTEM.md) for optional core stability lifetime; compare timed and untimed partials in A05/A06. No expiry implemented yet.

## Focused A05 experiments

See [PHYSICS_EXPERIMENTS.md](PHYSICS_EXPERIMENTS.md) for the next ordered physics/UX trials. Preserve reverse pullback and route precedence, fixed orientation and separate line-mode baseline for now. Evaluate failed-contact scatter first, then visuals, mass-dependent response, optional partial lifetime and finally mixed recipes after their contract fixture. Aim preview must use the actual shared launch calculation; do not introduce full-path prediction or autoaim without playtest evidence.

### Revised P1 collision motion

Every join/refinement loses movement energy: use mass-weighted incoming velocity times a configurable retention factor. Ordinary impacts use one inverse-mass-weighted normal impulse and penetration correction, with common restitution. The same rule allows light ore to rebound from a heavy engine while hardly moving it; anchored targets later use zero inverse mass. No rotational dynamics. Failed compounds scatter passively without deletion, or bounce intact if there is no legal placement. See PHYSICS_EXPERIMENTS.md. P1 preserves launch mapping; mass-dependent launching remains P3.

### P1 retest and unresolved physical feel

User accepts fling feel provisionally, notes an unresolved subjective lack of satisfaction and suggests missing rotation or later 2.5D may contribute. Do not infer the cause or change tuning blindly. P2 addresses visually distinct Fe/C and feedback; compare cosmetic rotation/depth cues separately from true planar rotation (which affects geometry and must be modeled in core). Keep the shared logical geometry truthful and maintain existing gesture behavior. See PHYSICS_EXPERIMENTS.md and ARCHITECTURE.md.

P2 implementation candidate: steel-blue chunky iron, orange rounded copper and charcoal angular carbon, each rendered from shared core outlines. Amber enclosing contour and subtle cosmetic jiggle identify partials; mint outline identifies selection; small check/cross symbols indicate current contact compatibility during aim. Reusable Canvas presentation event effects and reduced-motion behavior are isolated in prototype/presentation.mjs. No partial timer or physical rotation added.

P3 experiment: pull distance determines launch impulse; actual field-body mass converts it to a bounded initial speed. Aim indicator and power bar show the actual relative launch speed using core shotPreview with source ID; no full path prediction. Heavy/compound objects need longer pulls, weak pulls that cannot reach the active-shot threshold do not launch. No change to gesture precedence or collision tuning.

P4 implementation candidate: choose Stable merges (default) or Timed merges · 20s before Start. An amber perimeter drains by actual path length using the core snapshot stability fraction; final fifth is orange, empty blocked expiry shows WAIT. The same progress cue works with reduced motion. A timed pair expires in core before contact resolution, releases its members through the shared scatter handler, and never resets on aim. No visual callback changes gameplay. Line mode is unaffected.

P11 oblique interaction experiment: a top-wall aperture uses the same pullback fling as the other physical chutes. A closed/full/blocked cargo bin rejects intact. No direct drag deposit; drag an item from its actual position in the visible pile back into the field for retrieval. The simulation owns cargo pose, storage capacity and legal return placement. Setup controls collapse out of gameplay; existing reserve/processor and skill rules are unchanged. Keep legacy modes available for comparison.

P12: keep recipe clues in a fixed side rail and use visual-only feedback in Oblique Fling. Use pixel sprites and small progress indicators instead of field labels and popups. Match cargo picking to exposed sprite caps, retain drag retrieval, and unproject landscape pointer coordinates including field offset and viewport letterboxing. Fullscreen/orientation is a user-initiated browser enhancement, not a prerequisite for play. No skill behavior changes.

P12 layout correction: reserve squares occupy a compact vertical stack above the repair material icon and left of the hull gauge. Keep the repair material, closed-state marker and demand pips unobstructed; reserve drawing and touch targets share the same rectangles. No change to reserve capacity or gameplay.

P17: tapping a rough rock damages it instead of selecting it. Strong active contact can also crack it; the final hit releases existing raw materials only if all output placements are legal. Pixel glints, cracks and debris convey state without gameplay text. Existing mineral drag/fling interactions are unchanged.

P18: visually distinguish named ore deposits through matrix colors and mineral inclusions that identify exact contents. Preserve two-hit interaction and existing icons; Pyronite uses a dark-red palette. Optional settings help presents actual ore and manufacturing names. No gameplay text or popups.

Use [ITEM_REFERENCE.md](ITEM_REFERENCE.md#8-graphics-agent-contract) when redesigning any item artwork, icons, states or alternate renderer. Preserve family/stage recognizability, matching collider/pivot and text-free gameplay.

P19: the top ore icon, exact pixel-number counter and proportional bar show remaining deposits outside the field, left of the cargo hatch. Arrow indicates normal intake, amber pause bars indicate temporary blockage, grey stop indicates exhausted/stopped intake. No text overlays; retain central timing arc and existing field interactions.

P20: when the central ring has no valid sampled landing position, its outline pulses red and the supply counter shows amber pause. Reduced motion uses a steady red outline. Clear the center to allow the next scheduled arrival; empty space elsewhere does not count.

P22: the three reserve slots move to a horizontal dock in the top-right header, separated from repair and hull feedback. Existing tap/drag routing and reserve retrieval still use the same zone rectangles as drawing. No gameplay or gesture policy changes; visual acceptance pending.
