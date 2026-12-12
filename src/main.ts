import { h, render } from "preact";
import { evaluate } from "./domain/hand.ts";
import { handFromFixture, type HandFixture } from "./domain/fixtures.ts";
import { ScoreCard } from "./ui/ScoreCard.ts";
import hands from "../fixtures/hands.json" with { type: "json" };

const root = document.getElementById("app");
if (root) {
  render(
    h(
      "main",
      null,
      (hands as HandFixture[]).map((f) => h(ScoreCard, { key: f.id, title: f.id, evaluation: evaluate(handFromFixture(f)) })),
    ),
    root,
  );
}
