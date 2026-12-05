# Expedition and item catalog — design draft

Status: proposed content roster for discussion; not yet a balanced or implemented item catalog. Read alongside [GAME_DESIGN.md](GAME_DESIGN.md), [INTERACTION_DESIGN.md](INTERACTION_DESIGN.md) and [ROADMAP.md](ROADMAP.md).

## 1. Scope and terminology

A sector determines the kinds of items and hazards available; the existing Training / Standard / Busy difficulty profiles determine pacing and density independently. A family is a distinct recognizable resource or equipment category, not an individual instance, refinement tier, semi-merge state or cosmetic variant. Count every regularly arriving family (including operational resources and damaged restoration targets) in the sector's common-family budget. Produced items, restoration outputs and tier variants expand the catalog but do not count as separate randomly arriving families unless explicitly included in that sector's intake pool. Keep common drops at three to five families per expedition; add one premium candidate per sector initially, as an uncommon exception. This is a proposed starting budget, not a hard cap for all future content. Do not equate pool size with concurrent field population. Keep early pacing gentle.

## 2. Proposed sectors and common intake pools

| Sector | Common families | Initial common pool | First premium candidate |
| --- | ---: | --- | --- |
| Asteroid field | 3 | Iron ore; copper ore; carbon | Pristine rare mineral (star crystal) |
| Frozen asteroid field | 4 | Iron ore; carbon; ice; energy crystal | Pure cryogenic crystal |
| Volcanic asteroid field | 4 | Iron ore; carbon; sulfur-rich rock; refractory ore | High-grade iridium nugget |
| Spaceship graveyard | 5 | Hull scrap; mechanical/engine parts; electronics; recovered fuel cells; damaged engines | Pristine advanced engine |
| Abandoned stations | 5 | Structural scrap; circuit boards; power cells; furnishings; damaged generators | Pristine industrial reactor |
| Alien wreckage | 5 | Alien alloy; exotic circuitry; energy cells; propulsion fragments; damaged alien drive | Intact alien drive |
| Alien biological field (new candidate) | 5 | Bone fragments; chitin shells; tissue; gland fragments; bioenergy sacs | Intact rare energy organ |

All names, order, access costs, drop weights and recipes are provisional. The original exotic asteroid field can be an advanced asteroid variant rather than another launch sector; decide after playtesting. Reuse shared families where appropriate. Fuel and repair routes must be available in every sector, directly or via accessible processing; new sector-specific energy sources and repair recipes require explicit balance before implementation. Heavy restoration targets count toward the common pool even if assigned lower weights. For example, fling two compatible engine parts into a damaged engine, rather than trying to fling the engine itself. Furnishings may restore into saleable items or be recycled; salvage recipes need not have identical inputs or four tiers.

## 3. Premium drops

Start with a provisional 1% premium roll per successful scheduled intake drop, replacing (not adding to) a common drop. If successful, choose one eligible premium item from that sector's premium table (initially one candidate per sector). Use seeded simulation RNG; blocked/paused intake attempts must not roll or accumulate premium chances. At 1% independent odds, 50 successful drops have about a 39.5% chance of at least one premium item; 100 have about a 63.4% chance. Tune against actual run length and intake rate; no guaranteed premium reward yet. Premiums should be recognizable immediately via silhouette, contrast and restrained visual effects. They are valuable in their own right; a pristine engine is already functional and can be retained for between-run installation or sold automatically as commercial cargo. Do not require finding multiple rare copies, do not require premium drops for quotas, survival or mandatory progression, and do not silently make them immune to ordinary collision risk. Some may be non-launchable; routing eligibility remains separate.

## 4. Next design decisions

Agree on sector roster and family counts first. Then define each family's visual identity (recognizable shape, palette, interior motif), refinement/restoration stages, launchability, collision geometry, compatibility, fuel/repair/recycling/sale uses, value, intake weights and role in quota requirements. Prefer explicit item definitions and weighted sector loot tables in portable core; avoid hardcoding rules in graphics. Use the existing item catalog and expedition progression roadmap slices (6.1, 6.6–6.10) rather than implementing a speculative generic framework now. Premium odds, economy and sector feasibility require human playtests. No gameplay changes are part of this draft.
