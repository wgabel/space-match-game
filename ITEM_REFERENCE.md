# Item reference — Space Match

Status: P18 implemented catalog reference and provisional art direction. This document is the first lookup for humans and AI agents creating, interpreting or redesigning items. It records **what an item is**, what distinguishes it visually, how it is obtained and what it does. It is not a second runtime catalog.

## 1. How to use this reference

- Use the stable numeric definition ID to identify a specific item form. Display names, art asset names, internal family/shape keys and physical body IDs are not interchangeable. Do not reuse IDs for another item.
- The implemented rules and tuning are authoritative in [prototype/legacy-catalog.mjs](prototype/legacy-catalog.mjs), [prototype/core.mjs](prototype/core.mjs) and the validated [item contract](prototype/item-contract.mjs). Inspect those sources when implementing gameplay. The reference describes the P18 default Oblique Fling/direct-recipe configuration unless stated otherwise.
- **Implemented** means present in the P18 code, not necessarily balanced or visually accepted. **Comparison only** means present in a different experimental mode. **Proposed** means unimplemented: no drop probability, recipe, effect, value or ID is authorized by the proposal.
- The art briefs below define a consistent visual vocabulary and fictional material characteristics. Fine art details (facets, surface finish, lighting, texture, ornamentation) are guidance, not new gameplay properties. Where a future brief is proposed, do not treat it as approved production art.
- Read [ORE_SYSTEM.md](ORE_SYSTEM.md), [ITEM_CATALOG.md](ITEM_CATALOG.md), [ITEM_SYSTEM.md](ITEM_SYSTEM.md), [RECIPE_SYSTEM.md](RECIPE_SYSTEM.md) and [INTERACTION_DESIGN.md](INTERACTION_DESIGN.md) for broader rules. Older references to iron/copper/carbon/steel/fuel in those documents are historical aliases, not separate current materials.
- A graphics-only agent must not change recipe definitions, collision geometry, masses, durability, loot weights, routing, skills or rewards merely to fit an illustration. A gameplay agent changing definitions must update this reference and relevant tests/documents in the same change.

## 2. Taxonomy and lookup keys

The current loop is **unprocessed ore deposit → extracted mineral → refined form or manufactured product**. A deposit is a container of fixed resources, not a mineral's refinement tier. A partial merge is an intermediate body holding original members, not a new material. Industrial scrap/restoration are separate concepts.

| Family ID | Internal family | Player-facing family | Semantic role |
| ---: | --- | --- | --- |
| 1 | Fe | Ferron | Structure and hull repair |
| 2 | Cu | Voltrium | Electrical conductivity and fabrication |
| 3 | C | Pyronite | Stored energy and fabrication |
| 4 | Steel | Duranox alloy | Manufactured structural alloy |
| 5 | Fuel | Flux cell | Manufactured energy cell |
| 7 | Engine | Engine | Restoration target/product (comparison only) |
| 8 | Rock | Ore deposits | Unprocessed resource containers |

IDs not listed are not invitations to allocate a new definition arbitrarily.

## 3. Starter mineral and product definitions — implemented

Mass is the prototype's relative single-item mass in direct/mixed mode. Value is credits on sale, not a current market quotation. Energy and hull rewards are nominal increments, clamped by the actual game state. A dash means no such current effect.

| ID | Name | Family / tier | Shape key | Mass | Sale value | Reactor energy | Breach / hull repair |
| ---: | --- | --- | --- | ---: | ---: | ---: | --- |
| 101 | Ferron | Fe / 1 | Fe | 1.3 | 2 | — | 1 / 10 |
| 111 | Ferron plate | Fe / 2 | Fe2 | 1.5 | 6 | — | 2 / 20 |
| 102 | Voltrium | Cu / 1 | Cu | 1.0 | 2 | — | — |
| 112 | Conductor | Cu / 2 | Cu2 | 1.2 | 9 | — | — |
| 103 | Pyronite | C / 1 | C | 0.7 | 2 | 5 | — |
| 113 | Pyronite core | C / 2 | C2 | 1.0 | 5 | 20 | — |
| 201 | Duranox alloy | Steel / 1 | Steel | 1.6 | 7 | — | — |
| 202 | Flux cell | Fuel / 1 | Fuel | 1.0 | 6 | 45 | — |

All eight are launchable and their complete single bodies may enter cargo or reserve and are nominally quota-routable. Actual quota accepts only the configured family and tier (default: three unrefined Ferron). Repair requires an open/damaged hull; only Ferron forms enter that chute. Only Pyronite forms and Flux cells enter the reactor. Duranox currently has no repair effect. Conductor currently has no reactor or repair effect. Cargo acceptance still requires physical aperture/space checks in Oblique Fling. Reserve/cargo transfers preserve identity. Current repair and fuel destinations are physical side chutes. Manufactured goods do not randomly drop in the default sector.

### 101 — Ferron

- **Definition:** extracted dense structural mineral, metallic rather than a finished metal ingot. Fictional role: a strong, pressure-resistant material for ship structures.
- **Visual identity:** squat, compact angular blue-grey nugget; broad chunky facets and flat, cold metallic reflections. Cool steel-blue middle tones, pale silver-blue highlights, navy/slate edges. Avoid ordinary rusty iron, orange veins or red crystals. Shape should read as heavier and blockier than Voltrium and Pyronite.
- **Obtain:** Gravelspar or Ferravex. **Current uses:** raw hull repair, default quota, cargo sale, recipe 1001 and 1004. **Potential:** hull plates, frames, armor, structural components; not additional currently enabled effects.
- **Art variants:** chipped, differently oriented metallic faces are fine if the cold metal identity and compact silhouette remain readable.

### 111 — Ferron plate

- **Definition:** three Ferron pieces consolidated into a refined structural form. Denser, more uniform and obviously manufactured, not merely an enlarged nugget.
- **Visual identity:** low rectangular plate/ingot with squared shoulders, bevels, broad blue-grey brushed faces and subtle seams. Silver-blue edge highlight. Retain the Ferron color family; distinguish through geometry and finish. Current Fe2 sprite is a compact plate/ingot-like form.
- **Obtain:** recipe 1001. **Current uses:** stronger hull repair, cargo, reserve, configured quota; restoration ingredient in salvage comparison mode (1006). **Potential:** hull panels, machine chassis.
- **Avoid:** I-beam silhouette (reserved for Duranox), copper coloring, decorative text or numbers.

### 102 — Voltrium

- **Definition:** extracted conductive mineral with metallic orange/brassy veins, fictional precursor for electrical equipment.
- **Visual identity:** rounded asymmetric orange-bronze nugget, curved/branching veins and yellow-orange reflections; dark brown edges. More rounded than Ferron; brighter amber/orange than dark red Pyronite.
- **Obtain:** Voltraspar or Keldros. **Current uses:** recipes 1002 and 1005, cargo, reserve, configured quota. **Potential:** wiring, contacts and electrical assemblies. Conductivity is lore/role, not a passive field effect.
- **Avoid:** pure red/black jagged crystal, blue structural plate, finished circuit board.

### 112 — Conductor

- **Definition:** refined Voltrium conductive stock.
- **Visual identity:** compact manufactured copper-orange conductor/ingot, regular rectangular or stepped form, polished broad faces and brighter gold contacts. Same palette family as Voltrium, smoother surface and clean edges. The present Cu2 silhouette is an ingot, not an intricate PCB.
- **Obtain:** recipe 1002. **Current uses:** cargo, reserve, configured quota; restoration ingredient in comparison mode (1006). **Potential:** coils, electrical buses, electronic assemblies.
- **Avoid:** introducing battery terminals or a cyan glowing center that make it resemble a Flux cell.

### 103 — Pyronite

- **Definition:** extracted energy-bearing crystal. Fictional role: releases useful energy when processed by a reactor. It is not coal, fire, or an explosive gameplay item.
- **Visual identity:** jagged wedge/shard with dark maroon-red body, warm red-orange facets and near-black burgundy shadow. Angular asymmetric silhouette, unlike rounded Voltrium. The current sprite preserves the old C geometry but recolors its source luminance into warm red. Do not draw it as a featureless black lump or as an orange metallic nugget.
- **Obtain:** Cindervex, Ferravex or Keldros. **Current uses:** reactor fuel, recipes 1003/1004/1005, cargo, reserve, configured quota. **Potential:** energy storage, high-temperature fabrication, power components. No spontaneous ignition or explosion.
- **Art variants:** different internal crystal planes and warm highlights; small-scale contrast must remain sufficient.

### 113 — Pyronite core

- **Definition:** refined, concentrated Pyronite energy material.
- **Visual identity:** compact regular compressed crystal/block, faceted near-square or octagonal outline, deep red body with warmer internal seams. More organized than raw shards. The present C2 sprite is a compact cube-like form recolored red.
- **Obtain:** recipe 1003. **Current uses:** reactor +20, cargo, reserve, configured quota. **Potential:** concentrated energy packs and industrial power sources.
- **Avoid:** cyan metal casing or standardized battery silhouette, which belongs to Flux cell.

### 201 — Duranox alloy

- **Definition:** manufactured structural alloy formed by combining Ferron and Pyronite; Pyronite contributes to the fictional fabrication process.
- **Visual identity:** engineered steel-blue/silver I-beam or ribbed structural profile; broad flanges, dark central web, clean metallic edge highlights. More architectural than a Ferron plate, no exposed raw ore.
- **Obtain:** recipe 1004. **Current uses:** cargo sale, reserve, configured quota; no direct reactor or repair reward in the current rules. **Potential:** advanced structures, durable machinery, ship construction.
- **Avoid:** ordinary steel naming, assuming repair behavior based on structural lore, or adding unexplained glow.

### 202 — Flux cell

- **Definition:** finished manufactured energy cell combining Pyronite energy material and Voltrium conductive material.
- **Visual identity:** upright compact cyan/teal energy cylinder with dark metal caps, housing and bright contained energy chamber. Distinct from red Pyronite core by casing, cyan palette and cylindrical manufactured silhouette. Current Fuel sprite is a cyan cylinder, not a loose crystal.
- **Obtain:** recipe 1005 in direct mode; comparison processor mode has a separate legacy two-input production path. **Current uses:** reactor +45, cargo, reserve, configured quota. **Potential:** machinery power, equipment charging; do not imply a presently implemented ability/charge system.
- **Avoid:** text, battery percentage, explosive warning symbol or large glow obscuring the body.

## 4. Unprocessed ore deposits — implemented

All five have family ID 8, internal family Rock, tier 1, shape Rock, mass 3, value 0, and a 1.5× base radius (21 at default base radius 14). They cannot be launched, merged, sold, reserved, delivered to a quota or consumed by the machinery. They can physically bounce and be pushed; non-launchable does not mean anchored. They require two hits: a tap or deliberate active strike with normal closing speed at least 75 logical units/s counts once. Passive collisions do not damage them. The second hit extracts all contents transactionally or leaves the cracked deposit if placement is blocked. Output minerals have fresh instances and passive outward impulse; they are not automatically merged. No additional drops or random reroll at fracture.

| ID | Ore | Fixed contents (IDs) | Random arrival probability | Matrix / inclusions |
| ---: | --- | --- | ---: | --- |
| 401 | Gravelspar | 1 Ferron (101) | 17.5% | Cool grey slate, silver-blue inclusions |
| 402 | Voltraspar | 1 Voltrium (102) | 17.5% | Brown ochre matrix, amber-orange inclusions |
| 403 | Cindervex | 1 Pyronite (103) | 50% | Dark reddish volcanic matrix, warm red inclusions |
| 404 | Ferravex | 1 Ferron (101) + 1 Pyronite (103) | 7.5% | Gravelspar-like matrix, silver-blue AND warm-red inclusions |
| 405 | Keldros | 1 Voltrium (102) + 1 Pyronite (103) | 7.5% | Voltraspar-like matrix, amber-orange AND warm-red inclusions |

### Individual ore art briefs

- **Gravelspar (401):** a coarse, uneven slate-grey asteroid fragment with compact metallic blue-grey veins/inclusions. It looks unprocessed, dirtier and larger than a loose Ferron nugget. Do not show Pyronite red.
- **Voltraspar (402):** coarse ochre/brown stone with metallic orange-gold inclusions. Distinguish dull surrounding rock from the bright Voltrium within. Do not depict a finished conductor.
- **Cindervex (403):** rough dark wine-red/brown volcanic-looking matrix with angular warm-red crystal inclusions. Distinguish it from a loose Pyronite shard by the surrounding rock mass. No flames.
- **Ferravex (404):** cool grey rock with two clearly different inclusion families: cold silver-blue metal and red crystal. Must be recognizable as mixed rather than a brighter version of Gravelspar.
- **Keldros (405):** warm brown rock with amber metallic inclusion and a separate deep-red crystal inclusion. Use contrasting hue, lightness and/or shape to prevent confusion with single-mineral Voltraspar.

The present ore artwork shares a 16×16 pixel base silhouette and uses palette/inclusion differences. New asset variants may add visual texture and differentiate silhouettes within the shared logical collider, but must not silently change hit geometry. Single-mineral deposits may contain multiple visible flecks of the same color: these are identity cues, not a count of individual output items. Mixed deposits require both visual signatures. For every ore, create intact and cracked versions with the same pivot, outer bounds and identifying inclusions. A visible dark fracture with brighter exposed mineral along the seam represents one hit remaining. Never add a permanently broken/depleted item to gameplay; the rock disappears when extraction commits.

### Distribution and pacing

These are nominal probabilities conditional on successful **random** arrivals, not a per-run guarantee. Initial arrivals cycle through primary Ferron, Voltrium and Pyronite (with the normal optional Pyronite bonus for the metallic primaries). Random primary selection weights are 25%, 25%, 50%; metallic primaries have a 30% chance of the additional Pyronite, yielding the five exact deposit probabilities above. The existing seed and successful placement determine actual sequence. Do not roll the bonus again at extraction. The first three primary families are the guaranteed initial sequence, not guaranteed single-mineral deposits.

| Resource | Expected units per successful random deposit | Share of extracted units (long-run expectation) |
| --- | ---: | ---: |
| Ferron | 0.25 | 21.74% |
| Voltrium | 0.25 | 21.74% |
| Pyronite | 0.65 | 56.52% |
| Total | 1.15 | 100% |

These are derived expectations, assuming every deposited rock is successfully broken. They do not measure actual player throughput, placement jams or survivor bias. No manufactured product is in this intake pool. Keep current supply, energy and quota feasibility under review.

| Difficulty | Initial arrivals | Field intake cap | Nominal interval | Theoretical unblocked random arrivals/min |
| --- | ---: | ---: | ---: | ---: |
| Training | 3 | 8 | 5 s | 12 |
| Standard | 6 | 14 | 3 s | 20 |
| Busy | 9 | 22 | 1.5 s | 40 |

P19 provisional finite supply in default Oblique Fling: Training 24, Standard 40 and Busy 80 successful scheduled deposits **after** the initial arrivals (total potential arrivals 27, 46 and 89 respectively if setup succeeds). Blocked attempts do not consume supply. The probability table above remains unchanged; finite supply does not guarantee every mineral appears. Other comparison modes retain unlimited supply. Exhaustion does not automatically settle the run.

P20 removes the field count cap in Oblique Fling: the incoming rock must fit at a sampled position within the central intake ring, regardless of item count elsewhere. The former 8/14/22 count caps in the table are historical comparison-mode limits, not current Oblique Fling limits. The starting counts are targets; central congestion may prevent some initial placements. Transactional extraction never deletes already-owned resources. The current prototype is a starter asteroid field; no real sector map or distribution selector is implemented.

## 5. Manufacturing and restoration

| Recipe ID | Exact input IDs / counts | Output ID / count | Priority | Availability |
| ---: | --- | --- | ---: | --- |
| 1001 | 101 × 3 | 111 × 1 | 10 | All recipe modes |
| 1002 | 102 × 3 | 112 × 1 | 10 | All recipe modes |
| 1003 | 103 × 3 | 113 × 1 | 10 | All recipe modes |
| 1004 | 101 × 2 + 103 × 1 | 201 × 1 | 20 | Mixed/direct/salvage |
| 1005 | 103 × 2 + 102 × 1 | 202 × 1 | 30 | Mixed/direct/salvage |
| 1006 | 301 × 1 + 111 × 1 + 112 × 1 | 302 × 1 | 10 | Salvage comparison only |

Inputs are unordered within the valid recipe group; the existing resolver ranks competing feasible completions. A two-Ferron partial can become a Ferron plate or Duranox alloy. A two-Pyronite partial can become a Pyronite core or Flux cell. Do not permanently transform partial art into one possible product or imply a recipe is committed before the final ingredient is resolved. Preserve original constituent identities, show shared amber outline/progress markers, and distinguish completion from partial state without text. Incompatible active contacts can scatter partials; ordinary singles survive. Visual effects must follow committed events, not cause them.

## 6. Comparison-mode items — implemented outside the default loop

The following additional definitions exist for legacy higher tiers or salvage comparison. Proposed art guidance below is not newly implemented artwork. Current legacy higher tiers use existing base-family sprites and tier indicators rather than unique detailed assets.

| ID | Name | Availability | Acquisition | Default comparison mass / sale value | Current effect |
| ---: | --- | --- | --- | --- | --- |
| 121 | Ferron laminate | Legacy tier 3 | 3 × 111 (1101) | 1.82 / 40 | 3 breach, +30 hull |
| 131 | Ferron structural block | Legacy tier 4 | 3 × 121 (1201) | 2.08 / 180 | 4 breach, +40 hull |
| 122 | Voltrium circuit | Legacy tier 3 | 3 × 112 (1102) | 1.4 / 40 | Cargo/reserve/configured quota |
| 132 | Voltrium array | Legacy tier 4 | 3 × 122 (1202) | 1.6 / 180 | Cargo/reserve/configured quota |
| 123 | Pyronite cluster | Legacy tier 3 | 3 × 113 (1103) | 0.98 / 40 | +80 reactor energy |
| 133 | Pyronite matrix | Legacy tier 4 | 3 × 123 (1203) | 1.12 / 180 | +300 nominal reactor energy, clamped |
| 301 | Damaged engine | Salvage | Guaranteed setup fixture, not random drop | 12 / 4 | Restoration target; cargo only |
| 302 | Functional engine | Salvage | Recipe 1006 | 12 / 18 | Cargo only |

Legacy base/first-refined values differ from mixed mode: sale values 2/9 for tier 1/2, masses base × 1/1.2; Pyronite energy 5/20, repair per tier unchanged. Legacy fuel value is 2 (mixed 6), energy +45. These are comparison settings, not balancing recommendations. Legacy higher-tier refinement priorities are 10. Legacy/mixed processor permits tier-one Voltrium and Pyronite to make Flux cell via a separate two-input process; direct/salvage mode disables it.

### Legacy advanced form art briefs (provisional)

- **Ferron laminate (121):** visibly stacked/bonded silver-blue structural plates, aligned layers and clean stepped edges.
- **Ferron structural block (131):** thick engineered blue-grey structural block, broad load-bearing ribs, not a raw stone.
- **Voltrium circuit (122):** compact orange/gold conductive module with organized traces and metal contacts.
- **Voltrium array (132):** larger integrated conductive assembly with repeating contact rows.
- **Pyronite cluster (123):** organized grouping of dark red energy crystal facets within one concentrated body.
- **Pyronite matrix (133):** uniform geometric lattice of red crystal energy material, distinct from cyan enclosed Flux cell.
- **Damaged engine (301):** bulky non-launchable machinery, grey metal housing, red/brown damage accents, broken seams or missing/failed panels. Preserve a clear engine silhouette (not a rock), leave obvious restoration attachment area.
- **Functional engine (302):** same engine model restored, intact casing, cool green/teal operational accents. Preserve footprint and recognizable shared geometry. It is currently a cargo product, not an installed equipment ability.

## 7. Potential expansion — proposed, not enabled

These entries preserve the user's approved direction for future development. They are concepts only, not active loot or recipes. **No stable runtime IDs, balance values, masses, drop rates or effects are assigned.** New content needs explicit review and a catalog/recipe update.

| Future mineral/product | Fictional characteristics and potential uses | Art direction |
| --- | --- | --- |
| Virellium | Lightweight advanced mineral; possible lightweight frames, precision mechanisms, advanced machinery | Green/mint mineral with open, layered or thin faceted geometry; distinct from Flux cell's manufactured cyan cylinder |
| Nexarite | Exotic mineral with unusual field properties; potential advanced technology and field-related components | Violet/lavender facets, deep purple edge, sharply angular crystalline motif; avoid implying active powers |
| Phase matrix | Possible manufactured advanced field component (candidate Virellium + Voltrium + Nexarite) | Regular engineered purple/green geometric lattice with conductive contacts; no active functionality assigned |

| Proposed deposit | Candidate extraction composition | Potential occurrence |
| --- | --- | --- |
| Draxite | Ferron + Voltrium | Mixed metallic asteroid belt; no current probability |
| Varnacite | Ferron + Virellium | Crystalline/advanced asteroid field |
| Xenthore | Virellium + Nexarite | Crystalline or anomalous region |
| Obscurite | Pyronite + Nexarite | Energy-rich or anomalous region |

Future ore art must use the same matrix-plus-visible-inclusions logic; choose distinct names and shapes without copying another game's catalog. Future mixes and amounts in this section are candidates, not fixed output commitments.

### Potential sector distribution

| Sector concept | Likely common resources | Possible specialists / notes |
| --- | --- | --- |
| Starter asteroid belt (current default intake) | Existing five named deposits / three minerals | Current probabilities in section 4 |
| Frozen asteroid field | Shared basics with different source appearance | Ice or cryogenic crystal candidates; unassigned |
| Volcanic asteroid field | Shared basics; possible Pyronite-rich deposit weighting | Refractory or energy-bearing mineral candidates |
| Crystalline asteroid field | Shared basics | Virellium, Nexarite; Varnacite/Xenthore candidates |
| Spaceship graveyard | Salvage sources for shared minerals and alloys | Scrap, damaged machinery, engine restoration |
| Abandoned stations | Salvaged conductors/structural materials | Circuit boards, damaged generators |
| Alien wreckage / anomalous region | Shared basics through sector-appropriate sources | Alien alloys, unusual field minerals, rare drives |
| Alien biological field | Shared basics through sector-appropriate sources | Chitin, bioenergy tissue, organic equipment |

Retain an initial design budget of three to five common incoming families per sector, with specialist pools rotating rather than accumulating indefinitely. Earlier design explored 70% shared basic resources and 30% specialist arrivals, plus a separate 1% premium-replacement candidate; neither is implemented or fixed. Treat them as later balance hypotheses. Do not promise numerical per-sector rates or require premium luck for survival, repairs or mandatory quotas. See [ITEM_CATALOG.md](ITEM_CATALOG.md) for the full historical sector and premium proposals.

## 8. Graphics-agent contract

This section defines an asset brief usable by an image-generation agent, pixel artist, alternate 2D renderer or 3D modeler. Art may be reinterpreted in a new style without changing semantic identity.

### Identity and visual language

| Identity | Required cues | Avoid confusion with |
| --- | --- | --- |
| Ferron | Cool blue-grey, chunky angular metal | Duranox's engineered I-beam, Voltrium's orange |
| Voltrium | Warm amber-orange, rounded veined metallic nugget | Pyronite's red crystal |
| Pyronite | Deep warm red, jagged crystal, burgundy shadows | Voltrium's amber, black coal |
| Refined forms | Ordered shape, clean manufactured faces, same family palette | Simply enlarging a raw sprite |
| Duranox | Engineered silver-blue structural section | Ferron plate |
| Flux cell | Cyan/teal contained energy, capped cylinder | Pyronite core |
| Ore deposits | Rough larger matrix, exposed mineral signature(s), crack state | Loose minerals or manufactured goods |
| Restoration | Shared engine silhouette; damaged vs intact state | Ore, arbitrary unrelated machinery |

Recommended swatches for alternate art (guidance, not a requirement to use exact RGB on every pixel):

| Element | Shadow | Midtone | Highlight / inclusion |
| --- | --- | --- | --- |
| Ferron | #344B60 | #93B2CB | #D4E4EE |
| Voltrium | #78452B | #CF854B | #FFCE89 |
| Pyronite | #361C29 | #AB4746 | #F26352 |
| Duranox | #425568 | #8FAABD | #DCEAF3 |
| Flux cell | #285B59 | #65BDB7 | #B8FFF0 |
| Ferron ore inclusion (current) | — | — | #B0D0E1 |
| Voltrium ore inclusion (current) | — | — | #F2A85C |
| Pyronite ore inclusion (current) | — | — | #F26352 |

For exact current pixels, refer to the embedded PNG sources and palette functions in [prototype/presentation.mjs](prototype/presentation.mjs). Existing mineral sprites are approximately 20–28 px in source dimensions; deposit sprites are 16×16. The swatches above are art-direction suggestions for alternate assets, not a claim that every embedded pixel uses those exact colors.

### Asset production instructions

- Default art: crisp industrial science-fiction pixel art, oblique/top-down 2.5D view, isolated subject, transparent background, discrete palette, hard binary alpha, clear material planes and consistent top-left-style lighting. The lighting choice is a recommended convention for new alternate art, not a gameplay requirement.
- Preserve silhouette readability at actual small game size. Make differences recognizable by geometry, value contrast and internal pattern as well as color. Test on a dark field and in small chute/recipe/reserve icons. Do not rely on readable text, numbers, labels, or a colored glow alone.
- Keep a consistent pivot and ground footprint across intact/cracked, damaged/functional and rotation variants. Follow the authoritative polygons in core; report any intended silhouette/geometry mismatch instead of editing physics automatically. Oblique view compresses the logical ground Y axis; body lift, tumble, shadows and particles are presentation-only. Do not bake floor/shadow/background into sprite. Render depth with facets and foreshortening.
- For ore assets supply intact/cracked variants; for engines supply damaged/functional variants; for ordinary minerals provide raw/refined counterparts where appropriate. Optional alternate rotation/animation frames must preserve identity, consistent scale and pivot. No random variants that obscure recipe/chute recognition.
- Existing hard-pixel raster path avoids filtered affine edges; preserve transparent edges and nearest-neighbor sampling. Avoid antialiasing, soft gradients at sprite edges and large blurred halos. Intentional shadows and effects may be separate.
- A 3D or higher-resolution alternative should preserve material, characteristic silhouette, contents/signatures and stage. Geometry can be re-authored visually; simulation remains independent. Do not assume real-world chemistry constrains fictional recipes.

### Required handoff for a new asset or alternate design

Record: stable definition ID (or explicitly proposed/unassigned name), exact display name, family and form, state, intended role, distinguishing shape and colors, source size/pivot, intended projection, transparency/texture format, expected field/icon readability, relevant references, and a statement of whether it matches the current collider. Name files using an unambiguous ID/state convention (for example `401-gravelspar-intact.png`, `401-gravelspar-cracked.png`). This is a recommended handoff convention, not a claim that these files currently exist. Provide an asset manifest keyed by definition ID and state when integrating alternate artwork. Do not key gameplay rules by file name or color.

**Example brief:** ID 404, Ferravex, intact unprocessed deposit. Large coarse blue-grey slate fragment, recognizable cold metallic silver-blue inclusion plus separate warm-red Pyronite crystal. Distinct from Gravelspar (no red) and Keldros (brown/amber matrix). Transparent isolated sprite, 16×16 logical reference, crisp pixel edges, oblique top-down facets, center pivot, no labels or baked shadow. Provide same-footprint cracked variant with fracture exposing the inclusions. Preserve fixed extraction of 101 + 103 and the existing shared Rock collider; no changes to loot or physics.

## 9. Maintenance and source index

- Source of current item definitions, recipe guides and deposit compositions: [prototype/legacy-catalog.mjs](prototype/legacy-catalog.mjs).
- Simulation, intake, colliders, physical interactions and extraction: [prototype/core.mjs](prototype/core.mjs).
- Definition validation and recipe resolution: [prototype/item-contract.mjs](prototype/item-contract.mjs).
- Pixel art, palette transformations, ore states and effects: [prototype/presentation.mjs](prototype/presentation.mjs).
- Renderer, gestures and optional settings catalog guide: [prototype/web.mjs](prototype/web.mjs).
- Core and browser regression coverage: [prototype/core.test.mjs](prototype/core.test.mjs), [prototype/web.test.mjs](prototype/web.test.mjs).
- Design history and future work: [ORE_SYSTEM.md](ORE_SYSTEM.md), [ITEM_CATALOG.md](ITEM_CATALOG.md), [RECIPE_SYSTEM.md](RECIPE_SYSTEM.md), [PHYSICS_EXPERIMENTS.md](PHYSICS_EXPERIMENTS.md), [ROADMAP.md](ROADMAP.md).

When adding or changing an item, update the relevant reference row, acquisition/distribution, visual brief, variants and current-versus-proposed status. If the code and document disagree, do not infer a new rule: reconcile against the current implementation and approved design. Item naming and art changes alone do not authorize tuning changes.

### P21 alternate concept artwork (prototype)

[prototype/concept-sprites.mjs](prototype/concept-sprites.mjs) contains a 168×48 offline palette-limited transparent PNG atlas cropped from the supplied 1536×864 flattened concept. Its manifest is keyed by IDs 101–103, 111–113, 201–202 and 401–405. Contextual family/tier and ore-composition lookups adapt legacy snapshots to these stable visual keys. Unknown forms and unloaded images retain the old sprites. The new art is used for Oblique Fling only; a cosmetic fracture drawn on the extracted ore preserves the same bounding rectangle. Each tile is at most 24×24 source pixels, binary alpha, oblique projection, centered at the existing logical collider envelope. Silhouettes approximate, not identical to, the polygons; no collider change is authorized. Source crops require visual edge/pivot verification on device. No recipes, yields, masses, routing or physical geometry changed.

### P23 extracted concept atlas (candidate)
The thirteen P18 identities use new 32px maximum-dimension source crops with 64 shared colors and binary alpha in the Oblique renderer. The original source masks were approximate and the palette remains intentionally limited. IDs, intended ground footprints, projection, crack state overlay, fallback graphics, recipes, collision geometry and loot remain unchanged. The new atlas is embedded in `prototype/concept-sprites.mjs`; verify source readability at field and icon sizes on a physical device before visual acceptance.
