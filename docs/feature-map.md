# Feature map (minimal)

| Feature | Domain | UI | Tests | Fixture |
| --- | --- | --- | --- | --- |
| Tile parsing | src/domain/tiles.ts | — | tests/domain/tiles.test.ts | — |
| Hand shape + synthetic scoring | src/domain/hand.ts | — | tests/domain/hand.test.ts | fixtures/hands.json |
| Score card display | — | src/ui/ScoreCard.ts, src/ui/format.ts | tests/ui/*.test.ts | — |
| Integration policy | .github/pes-gate/gate.mjs | — | tests/gate/gate.test.mjs | synthetic inputs |
