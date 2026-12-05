# Development instructions

Before making changes, read [GAME_DESIGN.md](GAME_DESIGN.md), [ARCHITECTURE.md](ARCHITECTURE.md) and [ROADMAP.md](ROADMAP.md) and [INTERACTION_DESIGN.md](INTERACTION_DESIGN.md). These are the authoritative design, engineering requirements and implementation sequence. For item or progression changes, also read [ITEM_CATALOG.md](ITEM_CATALOG.md) and [EQUIPMENT_AND_PROGRESSION.md](EQUIPMENT_AND_PROGRESSION.md).

Implement the next relevant roadmap slice unless explicitly directed otherwise. Keep the simulation independent of all game engines and UI frameworks. Apply established coding practices and appropriate patterns (including factories, commands, strategies, state machines and adapters where justified); avoid unnecessary abstractions. Keep simulation behavior deterministic and testable headlessly. Do not duplicate gameplay logic in presentation adapters.

Keep changes focused. Verify relevant builds/tests before claiming success. Update the roadmap only for completed and verified work; document design/architecture changes in their respective files. Never mark unverified work as complete.
