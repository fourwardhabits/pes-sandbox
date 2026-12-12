// UI layer: Preact component written with h() so node --test can import it without JSX transforms.
import { h, type VNode } from "preact";
import type { Evaluation } from "../domain/hand.ts";
import { lineLabel, totalLabel } from "./format.ts";

export function ScoreCard(props: { title: string; evaluation: Evaluation }): VNode<any> {
  const { title, evaluation } = props;
  return h(
    "section",
    { class: "score-card", "aria-label": title },
    h("h2", null, title),
    h(
      "ul",
      null,
      evaluation.lines.map((l) => h("li", { key: l.id }, `${lineLabel(l.id)}: ${l.fan}`)),
    ),
    h("p", { class: "total" }, totalLabel(evaluation)),
  );
}
