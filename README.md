# Prover Check

[Open the website](https://harsh23kashyap.github.io/prover-update-review/) · [Findings](FINDINGS.md) · [Protocol](PROTOCOL.md)

Would you apply an update that improves the whole task but moves against the old success values at one state? Prover Check makes that tradeoff visible on an authored two-decision tree. Change the routing probabilities, inspect the proposed update and per-state margins, compare stronger controls, and export a review.

The project follows Setlur and colleagues’ *Rewarding Progress: Scaling Automated Process Verifiers for LLM Reasoning*. It is a finite-state study and review tool, not a new policy-improvement theorem, a learned-verifier experiment or a reproduction of the paper’s Gemma/MATH results.

## What the study found

The exact-value census contains **69,984 updates**. Raw prover-guided updates reduced root success in 48 cases. A standard per-state sufficient check, with an ordinary-update fallback, removed those losses. It also rejected useful changes: the checked policy beat the raw proposal in 216 cases, tied in 66,816 and lost in 2,952. Its mean root success was 0.587939, compared with 0.591418 for the raw proposal.

The stronger matched-rate ordinary control averaged **0.596320**. The optimal terminal-reward oracle averaged **0.9375**. The checked policy was not the best method on this grid.

The bounded-error census contains **93,312 cases**. The interval gate accepted 53,028 proposals; the point-estimate gate accepted 83,376. Both had zero harmful accepted updates. The interval gate therefore showed no extra protection benefit on this cohort. Its intervals contain truth by construction; they are not calibrated learned-model uncertainty.

All cases and controls remain available. The website’s four examples are the first saved case in each named category, rather than selected representative outcomes.

## Use the application

The [hosted inspection bench](https://harsh23kashyap.github.io/prover-update-review/) runs in a browser without an API key, model download or backend. You can:

- Change terminal rewards, base/prover probabilities, weight and step size.
- Compare the old, raw and checked policies, per-state margins and stronger controls.
- Enable bounded errors to compare interval and point-estimate checks. Rejected bounded-mode updates retain the old policy; ordinary exact-Q controls are privileged references in that mode.
- Inspect both complete census summaries and their group tables.
- Save or restore a review explicitly in your browser, or export its inputs, calculations, decision and scope.

No entered inputs or notes are sent to a server. The optional presentation editor changes the local page; it does not edit the saved study. Its HTML download is a static presentation snapshot with disabled controls. Use the hosted site for calculations.

To serve the website locally:

```sh
python3 -m http.server 4663 --bind 127.0.0.1 --directory site
```

Open `http://127.0.0.1:4663/`. No build step or npm installation is required.

## Reproduce and validate

Python 3.12+ and Node 24 were used in CI. The scientific code uses the Python standard library. Run these commands from the repository root:

```sh
python3 verify_release.py
python3 check_results.py results
python3 check_cohort.py results
node check_browser_math.mjs
python3 reproduce.py --out fresh-run
```

`fresh-run` must not already exist. The runner refuses to overwrite an outcome directory. The original four scientific result bodies remain unchanged. Fresh comparison uses the protocol’s absolute/relative numerical tolerance of `1e-12`; discrete decisions must agree. The recorded local fresh reproduction was byte-identical.

Independent validation uses 35-digit Decimal updates and direct trajectory summation without importing the runner. Browser arithmetic checks all **163,296 cases**, three policy vectors, returns and margins. All gate decisions agreed on the tested runtime. This is separate from checking that an interactive page renders correctly.

## Evidence and source

| Material | Location |
|---|---|
| Complete row-level census | [results/cases.csv.gz](results/cases.csv.gz) |
| Cohort, columns and policies | [results/cohort.json](results/cohort.json) |
| Findings and stronger controls | [FINDINGS.md](FINDINGS.md) |
| Prospective protocol | [PROTOCOL.md](PROTOCOL.md) |
| Reading and equation notes | [READING_REVIEW.md](READING_REVIEW.md) |
| Source hashes and execution chronology | [SOURCE_EXECUTION.json](SOURCE_EXECUTION.json) |

Source paper: [final ICLR 2025 version](https://proceedings.iclr.cc/paper_files/paper/2025/file/98711dea460bdefe0e651ca23ec98ba2-Paper-Conference.pdf), with the [earlier preprint](https://arxiv.org/pdf/2410.08146v1) retained for comparison. The recorded reading covers the final appendices and all 19 figures; no author code or trained model was acquired or executed.

The old-policy-weighted exponential proposal follows the conceptual update in Equation 13 with an explicit positive-weight normalizer. The printed Equation 14 and some intermediate bound expressions need interpretation. This project does not use that bound as a certificate or claim to correct or disprove the theorem. The all-action Q/advantage-offset equality and matched-prover learning-rate equality are checks, not discoveries made here.

## Limits and interface checks

All inputs are authored two-decision binary trees. There are no human subjects, production workloads, language-model forward passes or external user studies. A rejected local margin need not imply a globally harmful proposal. Zero finite-grid losses do not establish real-model safety, and an inferential confidence interval would not be appropriate for this fixed census.

The interface has scoped desktop/tablet/phone, theme, input, stepping, save/restore/undo, export, recovery and editor checks. The current refresh also repairs invalid/corrupt presentation preferences, editor contrast/control names and source-editor focus handling. Local checks, CI and hosted publication are separate evidence states; unfinished checks remain in the review records. Spoken screen-reader output, OS-level reduced motion, true 200% browser zoom, exhaustive SVG contrast and external usability remain unverified.

This project’s own code and authored data use the MIT license. The source paper and its authors retain their rights. Paper PDFs are linked rather than redistributed.
