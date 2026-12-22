# ScoreWitness

**Two wrong answers are a grade. No answers are not.**

[Watch the agent run (35s)](https://lingfengalg.github.io/scorewitness/run.mp4) · [Interactive trace lab](https://lingfengalg.github.io/scorewitness/) · [Seven Sentry traces](captures/traces.jpg) · [Benchmark rows](benchmark.csv)

The silent video displays a fresh stream of five synthetic agent requests as they ran, with local Sentry SDK timings. At 0:07 the short protocol drops a zero. At 0:21 the receipt-first agent avoids inference. At 0:28 the same gate preserves a real 0/2. The recording, the seven Sentry Cloud traces, and the paired benchmarks are separate runs; their times and IDs differ.

A small, independent experiment for the Sentry Agent Tracing Challenge. Inspired by StudyOS, not a release of its private codebase. No installation, account or personal records required.

### A 45-second walkthrough

1. Keep the 3/4 note fixed. Select **2 correct**, then **No receipt**. Check the Sentry screenshot for each. The traces cost the same, but a contradiction and a missing receipt require different responses. Toggle an answer to run a local counterfactual; the site never invents a Sentry trace for your edit.
2. [The missing zero](https://lingfengalg.github.io/scorewitness/#zero) compares two valid parses. Only one records the real 0/2.
3. [Skip the model](https://lingfengalg.github.io/scorewitness/#gate) shows the reordered tools. The receipt-first path can return without a model call.
4. [Audit the savings](https://lingfengalg.github.io/scorewitness/#cost). Filter to complete receipts and watch the entire 35.5% saving disappear.

### Evidence and limits

The browser runs an exact-count comparison against reconstructed synthetic marks. Model results are recorded, not generated on page load. Seven independent cloud traces (26 spans) used Sentry's Python SDK with a metadata allowlist. The browser does not submit events. The text in the demo is an English rendering of the synthetic notes, not input captured by Sentry. A mismatch is a signal for review, not proof of a hallucination.

The separate offline benchmark used Qwen3-4B-Instruct-2507 on one RTX 4090 D, BF16, greedy decoding. Each scenario ran twice per protocol, reversing protocol order. Times are SDK agent span durations. Input IDs and generated IDs including a stop token when present are counted. Six warm-up calls are excluded. Rounds reuse scenarios: 20 for exploration, 32 for the format comparison, 40 for the receipt-first experiment. Repeats are not independent users. In round 2 the shorter prompt and generation cap changed together. In round 3 the model and JSON prompt were held fixed.

Run `python audit.py` (standard library only) to check the paired rows and recompute savings. The CSV omits raw text, grades, trace IDs and timestamps. It supports an audit of reported aggregates and decisions, not an independent regrade. The browser evidence is a separate projection of the cloud run.

AI assistance: OpenAI Codex helped with implementation, experiment design, validation, and writing. Qwen performed the measured model calls.
