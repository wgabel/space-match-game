# Expedition and item catalog — design draft

Status: proposed content roster for discussion; not yet a balanced or implemented item catalog. Read alongside [GAME_DESIGN.md](GAME_DESIGN.md), [INTERACTION_DESIGN.md](INTERACTION_DESIGN.md) and [ROADMAP.md](ROADMAP.md).

See [ITEM_SYSTEM.md](ITEM_SYSTEM.md) for the A02 proposed item-definition, instance, field-body and ownership contract. Catalog examples remain provisional. See [ORE_SYSTEM.md](ORE_SYSTEM.md) for user-confirmed ore principles and proposed two-form starter catalog.

## 1. Scope and terminology

A sector determines the kinds of items and hazards available; the existing Training / Standard / Busy difficulty profiles determine pacing and density independently. A family is a distinct recognizable resource or equipment category, not an individual instance, refinement tier, semi-merge state or cosmetic variant. Count every regularly arriving family (including operational resources and damaged restoration targets) in the sector's common-family budget. Produced items, restoration outputs and tier variants expand the catalog but do not count as separate randomly arriving families unless explicitly included in that sector's intake pool. Keep common drops at three to five families per expedition; add one premium candidate per sector initially, as an uncommon exception. This is a proposed starting budget, not a hard cap for all future content. Do not equate pool size with concurrent field population. Keep early pacing gentle.

## 2. Proposed sectors and common intake pools — shared-material revision

Every expedition supplies a familiar core of three basic materials: iron (structure/repairs), copper (electrical/conductive components), and carbon (fuel and steel production). The extraction fiction can differ: mineral deposits, scrap material or debris mixed into a biological field. Use the same definitions, visuals, tiers and recipes across sectors. Each new sector adds one or two active specialist families; larger specialty catalogs can rotate between expeditions. Count restoration targets as distinct families, even if they are non-launchable. Maintain a budget of 3–5 common incoming families rather than adding the entire previous pool on top of the basics.

| Sector | Common families | Shared basics | Initial specialist families | Premium candidate |
| --- | ---: | --- | --- | --- |
| Asteroid field | 3 | Iron, copper, carbon | None | Star crystal |
| Frozen asteroid field | 5 | Iron, copper, carbon | Ice; energy crystal | Pure cryogenic crystal |
| Volcanic asteroid field | 5 | Iron, copper, carbon | Sulfur-rich rock; refractory ore | High-grade iridium nugget |
| Spaceship graveyard | 5 | Iron, copper, carbon | Engine components; damaged engines | Pristine advanced engine |
| Abandoned stations | 5 | Iron, copper, carbon | Circuit boards; damaged generators | Pristine industrial reactor |
| Alien wreckage | 5 | Iron, copper, carbon | Alien alloy; damaged alien drive | Intact alien drive |
| Alien biological field | 5 | Iron, copper, carbon | Chitin; bioenergy tissue | Intact rare energy organ |

All names, access order, drop weights and recipes remain provisional. These are first active pools, not exhaustive sector catalogs: later rotations may introduce hull scrap, fuel cells, furniture, recovered electronics, propulsion fragments, bone, glands, or other specialist items without increasing concurrent family count. The original exotic asteroid field can be an advanced asteroid variant. As an initial balance hypothesis, allocate roughly 70% of non-premium arrivals to shared basics and 30% to specialist families where applicable; balance actual individual weights against fuel, repair and quota needs. In the asteroid field all common arrivals are basics. A premium roll replaces a common arrival and does not increase population. Ensure sufficient common inputs for viable recipes; do not make quotas depend on rare drops.

### 2a. Recipe-based transformations (design proposal)

Do not force all items through identical-item Merge-3. Separate three transformation types:

- Refinement: three matching basic items at the same tier become one next-tier item (existing mechanic). Keep basic ore refinement available; exact tier requirements of mixed recipes must be explicit.
- Fabrication: a defined combination of two or three different or repeated inputs creates a new material or component. Example candidate: iron + iron + carbon -> steel. This is a simplified gameplay recipe inspired by iron-carbon steel, not a realistic chemical ratio or smelting process. Aluminum is an element obtained from aluminum-bearing minerals such as bauxite, not an iron-copper alloy. If aluminum is added, introduce a suitable ore/refining source or use explicitly fictional materials. Example component: three copper units -> refined copper, which may then be consumed by a fabrication recipe.
- Restoration: a damaged equipment item acts as a non-launchable target and accepts compatible materials or components. Example: damaged engine + iron + copper -> functional engine; damaged generator + copper + circuit board -> functional generator; damaged alien drive + alien alloy + copper -> restored alien drive. These are deliberately simplified candidate recipes; the finished item replaces its damaged target, consuming each input once. Higher-level equipment can require refined forms. A pristine premium engine is already functional and bypasses repair, not three identical engines merged.

Test mixed recipes through the existing fling/contact interaction: an active collision is valid if the combined input multiset is a complete recipe or can still become one; otherwise break incomplete compounds and scatter the original members (ordinary singles bounce intact by default). A two-iron semi-merge can therefore accept iron to refine it or carbon to create steel, if both recipes are available. Show valid remaining inputs on selection/aim; show restoration progress on the target. For a recipe requiring a specific target, the target remains the carrier and does not inherit projectile momentum; ordinary mobile partial merges use reduced mass-weighted momentum, not full incoming speed. No implicit transformations from passive contacts. When multiple full recipes match, select the highest explicit completion rank, preserve unused ingredients and produce all declared outputs. Reject unresolved ranking conflicts at catalog binding. Define how partial clusters, multiple simultaneously eligible recipes, pair-plus-pair, tier matching, recipe precedence, storage and incompatible hits interact before implementation. User-confirmed A03 direction: all initial crafting occurs directly on the belt, with no additional fabrication machines. Existing machine recipes are legacy experimental behavior until validated replacement; future machinery is optional and deferred. A04 resolves exact direct-contact recipes.

## 3. Premium drops

Start with a provisional 1% premium roll per successful scheduled intake drop, replacing (not adding to) a common drop. If successful, choose one eligible premium item from that sector's premium table (initially one candidate per sector). Use seeded simulation RNG; blocked/paused intake attempts must not roll or accumulate premium chances. At 1% independent odds, 50 successful drops have about a 39.5% chance of at least one premium item; 100 have about a 63.4% chance. Tune against actual run length and intake rate; no guaranteed premium reward yet. Premiums should be recognizable immediately via silhouette, contrast and restrained visual effects. They are valuable in their own right; a pristine engine is already functional and can be retained for between-run installation or sold automatically as commercial cargo. Do not require finding multiple rare copies, do not require premium drops for quotas, survival or mandatory progression, and do not silently make them immune to ordinary collision risk. Some may be non-launchable; routing eligibility remains separate.

## 4. Next design decisions

Agree on the shared basic pool, sector roster, family counts and mixed-recipe interaction first. Then define each family's visual identity (recognizable shape, palette, interior motif), refinement/restoration stages, launchability, collision geometry, compatibility, fuel/repair/recycling/sale uses, value, intake weights and role in quota requirements. Prefer explicit item definitions and weighted sector loot tables in portable core; avoid hardcoding rules in graphics. Use the existing item catalog and expedition progression roadmap slices (6.1, 6.6–6.10) rather than implementing a speculative generic framework now. Premium odds, economy and sector feasibility require human playtests. No gameplay changes are part of this draft.

## 5. Equipment capabilities

Functional recovered items and manufactured or purchased modules may grant active abilities or passive modifiers when installed before a run. Alien biological items such as a gland can be equipment, not merely sale commodities. See [EQUIPMENT_AND_PROGRESSION.md](EQUIPMENT_AND_PROGRESSION.md) for the proposed effect catalog, skill bar, loadout and station/space-map loop. Keep ability definitions separate from item appearance and restoration recipes; multiple equipment definitions may share parameterized effects. Premium equipment is optional, never a prerequisite for baseline survival.

## 6. Recipe resolution (A04 draft)

See [RECIPE_SYSTEM.md](RECIPE_SYSTEM.md) for the proposed starter five three-input recipes, order-independent matching, partial branches, ranked compound completion, leftovers and failed-contact scatter, and representative ingot-based engine restoration. Earlier fuel and engine examples remain illustrative; A04 proposes 2 raw carbon + raw copper for fuel and a damaged engine + iron ingot + copper ingot for restoration. Revisit engine-component intake utility during A10. No new crafting machine is required.

Revised A04: ordinary ores survive failed contacts; optional trauma-sensitive biological items or machinery are a future data-driven effect design, not a universal destruction rule. See [RECIPE_SYSTEM.md](RECIPE_SYSTEM.md).

P18 active starter catalog supersedes mundane player-facing mineral names: Ferron, Voltrium, Pyronite; named ore deposits and exact contents in [ORE_SYSTEM.md](ORE_SYSTEM.md#p18--fictional-mineralogy-and-named-deposits-approved-starter-direction). Draxite, Virellium, Nexarite and related later deposits remain future sector candidates. No extra active families or changes to probabilities in P18.

For current individual items and graphics-agent briefs, see [ITEM_REFERENCE.md](ITEM_REFERENCE.md). P18 current names and definitions there supersede historical mundane names in this sector-design draft. Future sector proposals remain provisional.
