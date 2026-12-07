# Architecture and engineering principles

Status: required baseline. Read alongside [GAME_DESIGN.md](GAME_DESIGN.md) and [ROADMAP.md](ROADMAP.md) before implementation.

## 1. Code-first and portability

The game is a headless, deterministic simulation first. A UI or game engine is an adapter to that simulation, not the owner of the game. A complete expedition must be executable without rendering, engine initialization, a window or device input.

Switching UI or game engine must not require rewriting rules, entities, economy, progression, recipes, commands, persistence format or simulation tests. The replacement will still need its own rendering, input, audio and platform integration; portability does not imply zero adapter work. Prefer a core language/runtime supported by likely target engines. Select the stack only after verifying that shared core code can be consumed by them.

## 2. Dependency direction

- Domain: material identities, recipes, inventory/location rules, reactor and machine rules, random-event effects, hull damage and repairs, economy, run state, invariants. No dependencies on engine/UI/application/infrastructure.
- Application / simulation: commands, game session orchestration, deterministic ticking, lifecycle and query/snapshot contracts. Depends on domain; no engine dependency.
- Ports: narrow interfaces at boundaries for persistence, platform services, presentation and any external infrastructure; define contracts at the layer that needs them.
- Infrastructure: persistence and configuration loading, platform integration; implements ports.
- Presentation / engine adapters: render snapshots, map input to commands, animate domain events and play audio. Own screen layout, visual assets and presentation state only. Depend on application contracts.
- Composition root: configure dependencies, construct sessions, select adapters. This is the only layer that knows concrete implementations across boundaries.
- Headless host: CLI or test harness that uses the same application API without rendering.

No engine-specific types, scene references, engine clocks, physics callbacks, UI components or asset objects may cross into the domain or simulation. If a replacement engine requires a language boundary, use a small documented bridge/serialization contract rather than duplicating gameplay. Logical positions and gameplay collision/expiry use portable representations; pixels and cosmetic animations belong to adapters.

## 3. Simulation contract

Use an explicit simulation clock and fixed logical tick or deterministic step API. Rendering frame rate, input polling and visual interpolation must not change rules. Supply a seeded random source for mining and events; define event ordering and rounding where needed. Process commands at a documented tick boundary. A run started with identical config, seed and command sequence must reproduce the same logical outcome.

Example commands: StartExpedition, MergeMaterials, NudgeMaterial, RouteMaterial, RetrieveCargo, ToggleMachine, RouteRepairMaterial, Restart. Any optional voluntary end command is subject to game design. Commands validate authoritative state, return a documented result and do not let the UI mutate state. Selection can be presentation-local unless it affects authoritative rules; the merge command always validates IDs, matching family/tier, availability and required power.

Expose read-only snapshots and stable IDs for presentation and queries, and domain/application events (e.g. MaterialMerged, ReactorLow, CargoChanged, HazardStarted, HullDamaged, RepairCompleted, RunEnded, CargoSold) for feedback. Events are outputs, not UI callbacks that control gameplay. A visual animation may be skipped or replaced without affecting outcomes.

## 3a. Replaceable interaction policies

See [INTERACTION_DESIGN.md](INTERACTION_DESIGN.md). Separate raw pointer adaptation, gesture state machine, replaceable interaction policy, authoritative connection/obstruction geometry and command validation. Core handles nudging deterministically. Observer/domain events drive feedback; Strategy and State patterns enable behavior replacement. Presentation must never authorize a merge, route or nudge. Test gestures with synthetic pointer samples and core rules headlessly.

Fling-mode experiment: keep authoritative motion, contact detection and collision-triggered merge eligibility engine-neutral and deterministic. Share the material transformation service across line and collision-triggered policies. The adapter renders movement and sends fling commands; it never decides collision outcomes. Use the composition root to select experimental policies, avoiding duplicate game cores or a generic physics framework.

## 4. Data and persistence

Represent material families, tiers, prices, recipes, fuel values, capacities, ship parameters and machine costs as validated, engine-neutral configuration. Start with simple formats and versioned save DTOs separate from live objects. Never serialize scene graphs as authoritative game state. Keep stable IDs, config version, run seed and simulation state as needed for reproducibility. Put save/load I/O behind a port. Use explicit ownership/location transitions: each material exists in one place, merge consumes exactly three and creates one, terminal transition automatically sells remaining commercial cargo and credits the result exactly once, without a UI command. Event damage and repair consumption are authoritative core state changes.

### Future extensibility: item catalog and expedition sources

When salvage content is introduced, generalize material definitions into an engine-neutral item catalog (stable definition ID, category/family, refinement or restoration stage, compatible merge output, value, logical footprint, permitted destinations, scrap recipe and optional equipment capability). Do not assume every item is an ore, has four tiers, can be merged, or shares a universal price table. A semi-merge retains its underlying units regardless of item category; presentation chooses artwork from definition and merge state. Use existing transformation and ownership rules for both minerals and salvage. Extend only as concrete content requires.

Item capabilities must distinguish launch eligibility from movement, collision eligibility and routing. A non-launchable target can receive compatible impacts and be routed without accepting FlingMaterial commands. Keep merge/restoration recipes explicit about source and target roles, required inputs, progress and output; do not infer them from size or artwork. The target's movement policy determines how a restored body moves, rather than blindly inheriting the incoming projectile velocity. Validate all commands in the portable core; expose capabilities and restoration progress through snapshots and events so adapters can indicate valid actions without owning rules. Introduce these extensions when the salvage prototype needs them, not in advance.

Use replaceable intake/source policies and seeded loot tables for asteroid mining versus wreck salvage. Reuse the same simulation and gesture controllers; adding an item or source should primarily add definitions and artwork rather than new UI-specific game logic. Future persistent equipment recovery must distinguish commercial sale from retained equipment with exclusive ownership and exactly-once settlement. Installation occurs between runs; no direct combat system is implied by recovered defense modules.

## 5. Code practices and patterns

Follow SOLID, separation of concerns, encapsulation, dependency inversion, composition over inheritance, DRY where behavior is genuinely shared, KISS and YAGNI. Prefer small cohesive modules, meaningful names, explicit contracts, immutable value types where suitable, and pure functions for calculations. Avoid global mutable state, service locators and hidden dependencies. Use constructor injection or explicit dependency passing; a DI container is optional.

Use established patterns when they solve a real problem:
- Factory: create sessions, materials and machines with validated definitions and dependencies; centralize creation rules, not every trivial allocation.
- Strategy: interchangeable spawn, pricing, fuel, hazard scheduling or machine policies when multiple implementations are needed.
- State machine: expedition lifecycle (ready, running, recovery, ended, automatically settled), enforce legal transitions.
- Adapter / ports: replace UI, engine, audio, input and persistence without domain changes.
- Command: validated player actions; deterministic replay and headless control.
- Observer / domain events: decouple feedback and metrics from core rules; avoid unbounded global event buses.
- Repository or storage port: only if actual persistence/query needs justify it.
- Composition root: explicit wiring and lifetime management.

Do not add abstract factories, inheritance hierarchies, generic managers, interfaces or pattern layers solely for theoretical future requirements. Introduce extension points at genuine change boundaries. Comments explain contracts, invariants and reasons rather than restating code. Handle invalid commands and failures explicitly. Keep public API surface small and documented.

## 6. Verification and portability gate

- Unit tests cover merges, resource ownership, capacity, reactor/fuel, expiry, seeded hazard scheduling, hull damage/repair, run lifecycle and automatic settlement.
- Deterministic integration test runs a full expedition using a fixed seed and scripted commands without an engine.
- Test invalid commands and reproducibility. UI tests cover adapters and interaction, not duplicated domain rules.
- A minimal headless host and first graphical adapter must share the same simulation package. Demonstrate a second simple presentation (e.g. console/text or debug renderer) before investing in elaborate graphics.
- CI builds/tests the portable core independently; graphical build is a separate step. Keep checks focused and documentation-only changes inexpensive.
- Acceptance: removing the graphical adapter does not break headless builds/tests; identical scripted commands through adapters yield equivalent logical state; replacing presentation code requires no changes to domain rules.

Exact package names, engine, language, dependency injection library, rendering API and platform are intentionally undecided. Select and document them in Phase 0. Do not select an engine that forces gameplay rules into scenes or engine callbacks.

### Quota and floor boundaries

Quota acceptance, aperture geometry, floor retention, wrong-delivery counting, closure and run termination are deterministic simulation rules, not UI drop targets. Only accepted chute deliveries remove a body; rejected bodies remain on the field. Active wrong shots incur at most one violation, with eligibility cleared on rejection; passive drift is not fined in the P1 follow-up. Quota items never enter commercial cargo. Keep requirements and fines in session configuration, expose progress and geometry in snapshots, publish delivery events, and calculate net settlement from gross cargo sale minus fines exactly once. Future sector eligibility and entry costs should be separate from in-run quota settlement and validated before departure. Keep these rules independent of rendering and interaction mode.

### Expedition pacing and intake boundary

Difficulty profiles configure the same portable session (initial count, arrival interval, field capacity, reactor drain and event timing); the UI selects a profile, not separate gameplay rules. Scheduled drops choose a seeded unoccupied position in the in-field intake area, never create overlapping items, and skip delivery if all positions or field capacity are occupied. Logical items exist at valid positions at delivery; arrival animation is cosmetic. Snapshot exposes intake geometry, timing and drop timestamps. Align visible boundaries with core radius-aware wall constraints, including after collision separation; the intake area's inner edge is only a visual guide. No UI-dependent spawn or bounce rules.

### Outline-based contacts

Keep normalized convex rock shapes and compound semi-merge geometry in the portable simulation, independent of graphical assets. Use a cheap axis-aligned bounding check followed by separating-axis polygon contact tests and edge-based separation/impulses. Rendering consumes the same local vertices, including both pieces of a semi-merge. The line obstruction query uses polygon edges and a small clearance; touch hit testing checks actual polygon interiors first with a forgiving fallback. The prototype uses fixed orientation, bounded substeps and no angular dynamics; its current wall and aperture extents correspond to the normalized shapes' extremal vertices. Future rotation or non-convex geometry requires actual transformed bounds and a suitable contact strategy. Do not duplicate collider shapes inside the adapter. Test actual overlap versus circle false positives, semi-merge geometry, wall contact and deterministic behavior.

### Equipment effects and between-run application state

See [EQUIPMENT_AND_PROGRESSION.md](EQUIPMENT_AND_PROGRESSION.md). Equipment instances and loadouts belong to persistent progression; each run receives a validated immutable loadout and its own effect state. Use typed parameterized effect handlers at actual rule boundaries (intake, drift, target anchoring, quota admission, damage) rather than UI flags or global config mutation. Activation commands validate target/cost/cooldown and resolve deterministic lifetimes using simulation time. Events and snapshots describe ability state; adapters own input targeting and animation only. Map adjacency, engine gating, purchases and idempotent departure payment belong to portable between-run application services. Preserve exclusive recovery vs sale and versioned persistence.

### General item contract (A02 proposal)

See [ITEM_SYSTEM.md](ITEM_SYSTEM.md) for the proposed definition/instance/body separation, typed capabilities, exclusive ownership, external recipes and equipment references. Review this contract before generalizing the prototype's family/tier records. No class per catalog item, renderer-owned rules or speculative generic scripting system. This draft is not an implemented or approved contract yet.

### Universal data-driven effects and attributes

See [EFFECT_SYSTEM.md](EFFECT_SYSTEM.md). Item definitions (including ordinary ores), equipment, hazards and other explicit sources bind reusable typed effects/abilities as data. Gameplay systems consume registered attribute queries and explicit deterministic rule hooks, rather than coupling to source-specific classes or fields. A continuous equipped modifier is scoped to its source lifetime, not a permanent mutation of base values; timed effects and instant state changes are distinct. Use composition, typed strategies/conditions, validated command execution and controlled trigger dispatch; do not build arbitrary scripts, reflection-based property mutation or an unbounded event bus. Unknown registered IDs/operations must fail validation. New combinations of supported effects need data only; genuinely new behavior needs a tested handler/consumer. A12 owns detailed rules and acceptance, A02 the shared definition contract.

#### Typed attribute identity

Runtime attribute identity must use strongly typed registered keys/contracts, not strings, name hashes, reflection paths or a central mutable list of names. Subsystems contribute descriptors through explicit composition; configuration uses stable opaque serialized identifiers resolved and validated once into typed handles. Shared semantic contracts are intentional dependencies; concrete items and consuming systems remain independent. Validate uniqueness, target scope, value type, unit and operation compatibility; reject unsupported references before gameplay. See [EFFECT_SYSTEM.md](EFFECT_SYSTEM.md) section 3a. Exact C# API and GUID versus numeric encoding are proposals until A01/A12 validation.

### Shared recipe resolver (A04 draft)

See [RECIPE_SYSTEM.md](RECIPE_SYSTEM.md). A single pure preview/matching service resolves counted typed definition references and explicit target roles; authoritative transformation commits revalidate instance ownership, geometry and availability atomically. Data-defined recipes do not require new item classes or per-recipe handlers. Reject unranked conflicting exact inputs and unresolved prefix conflicts at catalog binding; select highest explicit completion priority with deterministic tie/instance ordering. Effects, motion and presentation remain separate; no implicit recursive output transformation. All declared outputs and unused original constituents must be accounted for. Failed contacts release original constituent instances and scatter them without default destruction; optional trauma uses registered typed handlers. Atomic placement, nonrecursive contact resolution and deterministic motion remain A05 validation requirements.

### Separate data-driven presentation effects

Keep gameplay effects (typed contracts, simulation state, duration/expiry, demerge, motion) distinct from presentation-only effects (outline, pulse, jiggle, particles, audio). A presentation effect catalog binds semantic snapshot states and committed events to reusable renderer effect handlers with typed/config-validated parameters; no class per item or recipe. Visual effect IDs/configuration are presentation-local, never required by headless core. Persistent visual state reconstructs from snapshots; transient effects use events with stable IDs/deduplication where needed. Simulation exposes optional partial-body creation/expiry ticks and reason for demerge if timed stability is enabled. Rendering can interpolate countdown appearance but never decide expiry or call a gameplay mutation from animation completion. Cosmetic offsets must preserve truthful hit/obstruction geometry; keep outlines anchored to actual logical footprint. Disabling animations or switching adapters must not change replay outcomes. Reduced motion/static progress indication should remain readable. See RECIPE_SYSTEM.md and INTERACTION_DESIGN.md; avoid generic visual scripting until a concrete need.

### A05 controlled physics experiments

See [PHYSICS_EXPERIMENTS.md](PHYSICS_EXPERIMENTS.md). Make one meaningful experimental change at a time, keeping independent prototype rules stable. P1 may conserve represented units in the legacy model as a feasibility trial, not claim production instance identity. Use shared geometry, typed physical definitions, authoritative preview queries and bounded deterministic contact resolution. No engine-specific migration or speculative full physics framework in these slices.

P1 experiment: shared simple mass-weighted normal impulse and dissipative merge velocity in portable simulation; no full physics engine, no concrete engine-item branches. Legacy configured family/tier mass represents each body, multiplied by compound count. Later production definitions supply typed mass and capability contracts. Keep conveyor drift separate from collision/shot velocity; anchored target inverse mass is zero when implemented. See PHYSICS_EXPERIMENTS.md.

### Renderer portability and optional 2.5D

User wants the option to change graphical representation later. The present core.mjs has no browser/engine imports; web.mjs consumes snapshots, commands, events and shared logical polygon geometry. This is a genuine engine-neutral simulation boundary, but the prototype's renderer, pointer controller and browser loop are still in one adapter and access the concrete session/config. Do not claim drop-in renderer interchangeability yet. A01 should verify a second minimal renderer/host on the same core, using a narrow read-only snapshot/query/event and command API, with the host supplying fixed simulation ticks and an input adapter converting screen coordinates to the logical board plane. Split adapter responsibilities when needed, not via a speculative engine abstraction. A15 may later compare 2D Canvas, 2.5D (3D meshes, orthographic/perspective camera, lighting, shadows, depth-only cosmetic motion on the same planar rules) and other presentations. A renderer may map logical x/y to a 3D plane and independently own cosmetic height, camera and meshes; it must not use mesh overlap, visual roll or scene physics as authoritative collision/selection rules. Gameplay-relevant planar orientation/angular velocity would instead belong in portable core, with transformed polygon bounds, contact and obstruction, deterministic tests and unchanged rule ownership. Genuine depth movement changes gameplay and needs separate review. Acceptance: identical seeded command/tick stream produces identical authoritative state and events across headless and graphical hosts, including with visuals disabled; pointer projection maps to correct logical hit targets. No engine selection or 3D implementation in this decision.

### P5a item/recipe feasibility boundary

The isolated prototype/item-contract.mjs fixture is engine independent and does not import the current Session or presentation. It is an executable design test, not a parallel production game core. It verifies immutable bound definitions, private ownership, distinct instance/body IDs, deterministic recipe plans and transactional rejection through a placement seam. The live core remains authoritative until a focused migration; do not keep both runtime rule implementations after migration. Actual physics geometry, event contracts, authoritative destination predicates, typed attribute/effect binding and runtime portability remain separate acceptance work. Preserve existing physics and user-approved presentation during P5b migration.

P5b1 moves existing mass, sale value and fuel/repair route metadata into bound per-session material definitions via prototype/legacy-catalog.mjs. The same catalog binder validates legacy recipes, without changing actual recipe matching yet. This isolates catalog migration from body/member identity changes and mixed-recipe balance. Keep configuration overrides bound at session construction; do not mutate definition values during a run. Actual effect handlers, full ownership and renderer-independent event contracts remain later acceptance work.

Two candidate depth presentations are documented in [PHYSICS_EXPERIMENTS.md#p8-candidate-presentation-directions--physical-depth-and-motion](PHYSICS_EXPERIMENTS.md#p8-candidate-presentation-directions--physical-depth-and-motion): actual 3D meshes with fixed camera (Rune Dice reference), and 2D upright sprites with foreshortened ground projection and cosmetic height (Rock Island reference). Both must share the logical plane, item identity, authoritative commands and fixed-tick outcomes. Input projection, sprite depth order and cosmetic height belong to the adapter; do not introduce renderer-dependent physics or choose an engine based on these notes alone.

### P13 — native Android host for the existing prototype

The user wants an Android app because Firefox on Android does not offer a satisfactory fullscreen path. For this focused experiment, use a small native Activity with a hardware-accelerated System WebView and the existing generated standalone HTML packaged into APK assets. The game is offline: no Internet permission, no native JavaScript bridge, no remote navigation, file/content access disabled. Android supplies landscape orientation, immersive system bars, cutout/caption safety, screen-awake and lifecycle handling. The browser fullscreen control is hidden in the native host. The game core, rendering, input mapping, sprite data and fixed-step rules are reused without a fork; only the platform host is native. Do not equate this with a native renderer or final production engine selection. A01 renderer substitution remains open. Gradle builds the game directly from the shared source; CI verifies the debug signature and byte equality of the bundled asset with the web build. Physical Android acceptance still required; modern WebView support is necessary. Stable production signing and install/update policy are later decisions. See android/README.md.

P15 pixel-art rendering correction: render at the existing logical canvas dimensions, then present the entire raster into a device-pixel-sized visible canvas using nearest-neighbor filtering and the largest fitting whole-number scale (fractional nearest-neighbor fallback only when the screen is smaller than the logical frame). Use the same centered output rectangle for pointer mapping; never change core geometry, simulation clock or recipes in response to DPR. CSS pixelated sampling guards compositor scaling. Snap sprite destination rectangles to logical pixels; retain cosmetic tilt, foreshortening and shadow effects. Integer scale may leave small unused margins; rotated sprites remain a raster approximation rather than exact integer replication of individual original sprite texels. Verify fractional DPR, orientation, tiny viewports, and existing gesture regression tests; actual device visual/performance acceptance remains required.

P16 browser blur follow-up: the user clarified they play in a browser. P15 deployment passed but blur persisted. Canvas imageSmoothingEnabled=false does not guarantee no antialiasing at a transformed image boundary. Inverse-map logical destination pixel centers to original sprite texels, with binary alpha, then copy the small raster at integer logical coordinates using identity transform, preserving clipping and the existing motion pose. Cache decoded sources, reuse a small scratch canvas; never read back the field. The visible canvas's CSS origin and dimensions align inward to device pixels using the stage rectangle; use the identical bounds for drawing and touch mapping. Keep actual field geometry, sprite assets, effects and integer magnification unchanged. Shadows, outlines and other non-sprite vectors can retain intentional antialiasing. A real Chromium isolated Fe sprite test measured 7 partial-alpha pixels using the former rotated drawImage, zero using the new raster, and no new opaque colors. This is not a full Firefox/phone visual validation or a guarantee of sharper source artwork. Renderer P16 identifier is in settings help for checking deployment.

P19: the session owns finite scheduled-arrival accounting, snapshot intake state and diagnostics; the renderer never decrements supply. Unlimited supply is represented by null budget/remaining count. Initial setup is not counted, failed placement preserves the budget, and exhaustion prevents further scheduled attempts without changing settlement. The renderer consumes the same snapshot to draw its counter and status.

P20: physicalCapacity is the center-drop policy with no count limit (snapshot capacity null). Core owns central radius, deterministic candidate placement and blocked status; presentation consumes that radius/status to draw the warning. No whole-field search or renderer-driven gameplay.

P21 presentation-only concept extraction: two embedded PNG atlases (sprites and industrial UI) are decoded once offline and inlined into the standalone HTML by the existing build. The current hard-pixel sprite rasterizer consumes the extracted source when available; the older pixel graphics remain as fallback. Modular UI panels preserve cap proportions with horizontal three-slice rendering; rails tile at existing boundaries and dynamic gauges/cargo/quota/intake retain live snapshot values. The floor is decorative only. Preserve the existing logical canvas, pointer projection, reserve hit regions, chute geometry and headless simulation. UI crops are palette-reduced and cleaned from a flattened screenshot; exact source layers do not exist. Physical Android/browser comparison and visual acceptance remain required.

P22: presentation-only layout refinement. Derive machine chamber and gauge rectangles from the same projected side-chute bounds; reserve slots use one shared header layout for rendering and pointer picking. The decorative outer rails and corners remain outside the authoritative field; the quota panel uses available bottom-strip height. The logical canvas, physical aperture bounds, cargo cap geometry, hard-pixel sprite rasterizer and standalone build remain unchanged. Browser mock regression checks layout and hit-target separation; device screenshot fidelity remains unverified.

P23: replace only the embedded item texture atlas with a higher-resolution resampling of the original isolated concept crops. Source-cell dimensions increase from 24px maximum to 32px maximum, palette from 48 to 64 colors. Preserve binary alpha, ID mapping, cached source decode and hard-pixel nearest-neighbor rasterization. The logical rendering resolution remains unchanged; do not infer that a larger source atlas alone raises physical display resolution. A higher-density presentation surface requires separate performance and pointer-projection verification.
