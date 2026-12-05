# Data-driven attributes, effects and skills — A02/A12 design proposal

Status: architecture direction requested by user; detailed contract is a proposal pending review. Read [ITEM_SYSTEM.md](ITEM_SYSTEM.md), [EQUIPMENT_AND_PROGRESSION.md](EQUIPMENT_AND_PROGRESSION.md), [ARCHITECTURE.md](ARCHITECTURE.md) and [ROADMAP.md](ROADMAP.md).

## 1. Decision and alternatives

All item-specific skills and effects are data-driven. An engine, iron ore, biological organ, ship module, hazard or sector rule can contribute effects. Equipment is not the exclusive source. A source must declare when it applies; mere ownership or appearance on the belt does not implicitly grant a ship bonus. Equipment can grant continuous effects while installed, automatic triggered skills or manually activated skills. The item system does not know which gameplay systems consume those effects.

Use composition over inheritance, a registered attribute/modifier resolver, reusable typed effect strategies, declarative conditions (Specification), validated activation commands and scoped deterministic event dispatch for triggered effects. Considered direct engine.speed properties (too coupled), class per item (duplicated code), unrestricted scripting or arbitrary property reflection (unsafe, difficult to validate/replay), and a full ECS (optional later, not necessary for this design). Choose a small compositional system in the portable core, not a generic universal game engine.

Data-driven means a new item, skill, modifier combination or parameter set can reuse registered behavior without code changes. A genuinely new behavior, target scope, trigger or consuming subsystem still needs implementation and tests. Do not silently accept unknown stat IDs, arbitrary field paths, executable expressions or unsupported actions. New systems publish their own attribute and hook contracts; any existing item definition can reference those once registered without changes to the item model.

## 2. Separate definitions, activation and execution

| Record | Responsibility |
| --- | --- |
| Attribute definition | Stable opaque AttributeId, strongly typed attribute key, scope/target type, value type and unit, base value source, bounds, allowed operations, aggregation policy. |
| Effect definition | Stable ID, registered handler kind and typed parameters, target selector, duration/lifetime, stacking/group policy, optional declarative conditions. |
| Ability definition | Stable ID, activation mode (manual, automatic event), trigger, target selection, costs, cooldown/charges, conditions and effect references. |
| Effect binding | Source definition reference plus activation/lifetime policy (while equipped, while on field, on consumed, on accepted delivery etc.); may reference effects or abilities. |
| Applied effect | Unique instance/application ID, source identity, target identity, effect definition reference, start/expiry ticks if timed and lifetime owner; enough state for deterministic removal/replay. |
| Ability state | Per granted ability instance: source, ready/cooldown time, charges, active state where needed. |

A passive continuous modifier does not require an ability, cooldown or ticking timer. A permanent engine modifier means unlimited duration while installed, not an irreversible increase to the ship base stat. Removing/unequipping the source removes its contribution exactly once. An instant effect is not a permanent modifier: consuming carbon may add reactor energy once, capped by capacity. Timed effects expire using simulation time. Automatic abilities may have cooldown/cost/charges just like manual abilities; continuous passives do not. Source and target lifetimes are independent and explicit; consumed-source instant actions may complete atomically, timed effects after consumption require explicit allowed survival policy.

Initial binding scopes: while equipped (ship or expedition), on accepted consumption/routing (instant action), manual skill (targeted or untargeted), automatic rule trigger (e.g. quota interception), and optionally while field body present after a concrete example justifies it. Do not activate effects for a stored item by default. Equipped effects may apply in map/loadout preview as well as a run; use the same validated loadout/effect resolver for departure and runtime, with explicit context. Run-only skills cannot alter travel state.

## 3. Attributes and modifiers

Systems depend on a narrow read-only typed attribute query, e.g. attributes.Get(shipId, travelSpeedKey), not on concrete equipment definitions or string identifiers. The typed key binding contract below takes precedence over earlier conceptual names. Navigation reads effective travel speed; movement reads effective conveyor drift; intake reads registered weight modifiers for a given eligible family. Current reactor energy is mutable resource state, not a recalculated modifier total; reactor capacity or drain are attributes. Quota admission and pinning are behavior rules, not arbitrary numerical stats.

First registry candidates: ship.travel_speed (distance units/time unit), refinery.belt_drift (logical distance/sec), reactor.capacity (energy), reactor.drain_rate (energy/sec), hull.damage_multiplier (dimensionless), intake.drop_interval (seconds), intake.family_weight (parameterized registered family key), intake.premium_chance (bounded probability). Values/units and which attributes are included initially belong to the relevant system designs. Ship travel speed is distinct from route engine capability/level and cost; A13 decides how they influence travel. Define base values by ship/sector/config as appropriate. For indexed attributes validate the family key against the catalog and sector eligibility; changing a weight cannot summon an unavailable family.

Proposed simple numeric aggregation: effective = clamp((base + sum(flat adds)) * (1 + sum(additive percentage modifiers)) * product(multiplicative factors), min, max). Use one documented deterministic order, stable source ordering and explicit rounding per attribute. No implicit order based on event subscription; avoid generic overrides until a concrete need. Stacking defaults and exceptions must be explicit, e.g. independent sources stack subject to caps; same application cannot register twice; timed reapplications select refresh/replace/stack policy in definition. Preserve fuel/repair minimum supply during loot normalization; premium roll remains separate. Derived attribute dependencies, if needed, form an explicit acyclic graph (validate cycles); avoid general formula language. Cache resolved values only after measurement, invalidate on source/state change, and expose breakdowns for UI and debugging.

Example: base ship.travel_speed 100, installed engine +50 flat, installed biological module +20% additive, damage factor 0.75 => (100 + 50) * 1.20 * 0.75 = 135. Unequip engine => 90. No item or navigation code changes to add another existing-kind modifier.

### 3a. Strongly typed attribute contracts and binding (required direction)

Do not use string names, string constants, dynamic property paths or reflection-based field mutation as runtime attribute identity. A shared interface alone is not sufficient: attributes with the same value type must still have distinct stable identities. Considered per-attribute marker interfaces with generic lookup (compile-time typing, but repetitive declarations), a central enum (simple but forces edits to a shared closed list for new modules), and extensible typed attribute keys. Prefer the third: a small shared contract such as IAttributeKey<TValue> with an opaque AttributeId value type, plus IAttributeReader.Get<TValue>(EntityId, IAttributeKey<TValue>) and typed modifier definitions. Each owning module publishes its keys/metadata through a registration contract and receives typed keys and query dependencies from explicit composition. No dependency on concrete source items or other system implementations; dependency on the shared semantic attribute contract is intentional. Key creation and registration must be controlled so a caller cannot forge a conflicting value type for an existing ID. Different attributes sharing a numeric type remain distinct.

Use stable explicitly assigned opaque identifiers (candidate: UUID backed AttributeId or permanently assigned numeric ID) for serialized references, not type names, localized labels, auto-incremented registry positions, hashes of names, or enum ordinals. Text formats may encode a UUID as text; this is serialization of an opaque ID, not lookup by an attribute name. Authoring tools should offer a catalog picker with readable names, units and allowed operations. Names are metadata only; renaming them must not break references. Optional generated strongly typed bindings may improve authoring, but no requirement for source generators or a particular language before A01. Avoid a giant global attribute interface or service locator.

At composition/catalog load: register subsystem attribute descriptors, validate unique IDs and declared type/scope/unit/operator constraints, resolve all data references to registered descriptors, bind typed modifier/effect handlers, reject unknown/duplicate/incompatible registrations or references before starting a run. Runtime consumes bound typed handles, not repeated parsing or string comparisons. Validate data-driven values because external data cannot receive compile-time type guarantees. Scope keys by target entity/context; use separate typed resource and hook contracts for state mutations and rule interception where appropriate. A new subsystem registers new attributes without modifying the generic item system or existing consumers. An existing item can reference that registered attribute by data alone; existing effects cannot influence a nonexistent consumer until it is implemented. No full ECS required.

Example conceptual C# API (not a final language decision):
- IAttributeKey<TValue> exposes AttributeId; descriptors additionally carry type, scope and unit metadata.
- IAttributeReader.Get<TValue>(EntityId target, IAttributeKey<TValue> key) returns the resolved typed value.
- AttributeModifier<TValue> references a typed key, a supported operation, typed operand and source/lifetime.
- IAttributeRegistrar registers descriptors at composition; IAttributeModule contributes its definitions. A definition registry is immutable after catalog binding, while session-specific applied effects remain mutable through validated commands.
- Register, bind and validate once at startup; schedule simulation systems explicitly, update effects at source/target lifecycle or condition changes and expire timed effects by simulation ticks. Avoid scanning every item for every system every tick. Use straightforward recalculation first; introduce dirty flags only when justified.

Acceptance for spike: two distinct float attributes cannot be confused by name or type; wrong operand/target/unit fails validation; unknown and duplicate IDs fail binding; rename display name without changing existing data; add a new module descriptor and a data-only item modifier without editing existing item/consumer code; save/load stable IDs across registration-order changes; same seed/commands produce identical results. Typed keys prevent value-type mistakes in code but not every semantic mistake (e.g. choosing the wrong float-valued key); tests and metadata validation remain necessary.

## 4. Data examples (illustrative, not final schema or tuning)

```json
{
  "id": "engine.industrial",
  "effectBindings": [
    {
      "lifetime": "while_equipped",
      "effect": {
        "kind": "modify_attribute",
        "target": "owning_ship",
        "attributeId": "c0f8ab93-0b29-4c7d-9e2f-635bbda6e620",
        "operation": "add",
        "value": 50
      }
    }
  ]
}
```

```json
{
  "id": "iron.raw",
  "effectBindings": [
    {
      "trigger": "accepted_repair_delivery",
      "effect": {
        "kind": "restore_resource",
        "target": "owning_ship",
        "resourceId": "d765fa9b-1e1e-49ab-a620-a7e25d9ce814",
        "amount": 10
      }
    }
  ]
}
```

The UUIDs above are illustrative stable serialized IDs for travel speed and hull integrity, respectively; names are authoring/display metadata. The loader binds them to typed contracts before runtime. Iron example is intentionally an on-consumption effect, not a passive from keeping an ore in cargo. The accepted repair route must validate and consume its input and execute restoration once as an atomic rule. If a separate existing repair rule already applies the same restoration, replace it rather than double-counting. Actual repair amount/eligibility remains A07.

```json
{
  "id": "ability.tractor_clamp",
  "activation": "manual",
  "target": "field_body",
  "cooldownSeconds": 35,
  "energyCost": 4,
  "effects": [
    { "kind": "anchor_body", "durationSeconds": 12 }
  ]
}
```

A biological gland could reference this same ability or another definition with different parameters; a machine, event or other eligible source could invoke the same registered effect handler. Cooldown belongs to ability activation, duration to applied effect. Examples use inline effects for readability; canonical format may use validated definition references.

## 5. Effect types and gameplay hooks

Reusable handlers initially: ModifyAttribute, RestoreResource, AnchorBody, RejectQuotaEntry. Extend with concrete needs, not speculative hundreds of handlers. Conditions are typed predicates (target exists, source equipped, resource available, item family/tier, quota mismatch, sector eligible etc.) composed only as needed. For automatic behavior requiring a pre-action decision (quota shield/flicker), provide an explicit deterministic pre-commit hook in the owning system. The hook evaluates applicable effects and returns a validated decision/command; do not emit an after-the-fact event then undo consumption. Active forcefield precedes automatic flicker as in existing proposal. Actual reflection, energy charge and item ownership remain owned by simulation transaction.

Use domain events for committed notifications and, where needed, a controlled queue of declared triggers with documented order, priority and recursion guard. No unbounded global event bus or hidden side effects from arbitrary observers. Active/manual command, automatic trigger, effect application and passive binding share handlers but differ in activation policy. Reject stale target or insufficient resource without charges/cooldown. Apply/remove source effects at explicit lifecycle boundaries; preserve anchor on legitimate target-body replacement and clear on destruction/removal. Persist definitions by version/stable IDs and state only as necessary. UI displays skills and contributions from snapshots; does not execute effects.

## 6. Implementation and acceptance

A02 defines the extension point for all items. A12 owns detailed skill rules, lifetimes, targets, stacking and skill UI. A01 determines runtime/implementation language; A03/A07/A13 own numerical content and consumer semantics. First headless spike: typed key registration and data binding for travel speed and belt drift, including invalid data and renamed display labels; an engine and another data-defined item modify the same stat; removal returns expected value; one timed effect expires and one instant resource action applies exactly once. Demonstrate a third modifier by data alone. Then implement real clamp and quota flicker in small playable slices. No code change in this proposal.

Acceptance: validate malformed IDs/units/operations, references, bounds and targets; deterministic ordered aggregation, duplicate prevention, stacking/refresh/expiry, base immutability, equipped vs owned behavior, travel preview consistency, source removal, consumed item no double effect, failure atomicity, invalid target/cost/cooldown, correct vs wrong quota interception, no effect leakage across runs, replay and explanation breakdown. Do not mark A12 verified until implementation and human UX playtests meet its gate.
