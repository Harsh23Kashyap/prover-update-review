# Checking a prover-guided update

The registered census contains 69,984 exact-value updates and 93,312 bounded-error updates on authored two-decision binary trees. All 163,296 rows passed independent 35-digit Decimal reconstruction, with maximum numeric discrepancy 3.44e-16. No language model or learned verifier was run. This is not a reproduction of the paper's Gemma/MATH results.

## Exact values: protection costs useful updates

Raw prover-guided updates decreased root success in 48/69,984 cases. The per-state check accepted 66,816 and otherwise fell back to ordinary outcome-only exponential updates. No accepted/fallback policy decreased root value beyond 1e-12. Relative to the raw proposal, the checked policy won216, tied66,816 and lost2,952 cases. Mean root success fell from0.591418 to0.587939, a difference of -0.347913 percentage points. The gate is a sufficient, conservative check; a locally negative change does not always imply a globally worse simultaneous update.

Ordinary outcome-only updates at the same rate averaged0.536699, but the matched-rate ordinary control averaged0.596320, above both the raw and checked mean. The checked policy lost216 cases to ordinary at the same rate and20,736 to the matched-rate control. The optimal dynamic-programming oracle averaged0.9375 and was never beaten. These controls prevent a claim that the checked update is the best way to improve these tasks.

## Bounded errors: no demonstrated advantage over the point gate

The interval check accepted53,028/93,312 proposals; the point-estimate check accepted83,376. Neither accepted a policy that decreased actual root return on this grid. Thus the interval check did not demonstrate an additional reduction in harmful accepted updates here. It rejected30,348 additional proposals, including useful ones, and its mean return was0.525120 versus raw0.535416. We must not describe a false-certificate problem for the point gate as an observed result.

The base-policy root Q estimates were deliberately offset and clipped; the known terminal rewards and prover values remained exact. The constructed intervals contain the true values by design, not by a statistical coverage argument. Interval-gate validity is conditional on such bounds and exact state coverage; it does not certify a real LLM or learned reward model.

## Interpretation and useful application

The deliverable is a policy-update review tool: inspect proposed branch probabilities, actual return, each state's check, ordinary/matched-rate/oracle controls and the cost of rejecting a useful proposal. The standard per-state policy-improvement sufficient condition is not our new theorem or method. The census is an exhaustive authored finite grid, not sampled real workloads; no population CI or generalization claim is appropriate.

Protocol dcfaa03 preceded implementation0a67ecd and first outcome commitce7efef. Original source/theory notation ambiguities are documented in READING.md; the implementation explicitly normalizes positive update weights and does not rely on the paper's printed lower bound. Both source versions' all-action Q/advantage and matched-prover identities are checked. Numerical gate margins near zero retain the literal float decisions; independent Decimal signs are checked away from1e-12, and all resulting values reconstruct within that tolerance.
