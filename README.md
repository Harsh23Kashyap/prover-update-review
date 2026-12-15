# Prover Check

[Open the inspection bench](https://harsh 23 kashyap.github.io/prover-update-review/)

Would you apply an update that improves the whole task but moves against the old success values at one state? This project makes that decision visible on a small tree. It follows a full reading of Setlur and colleagues’ *Rewarding Progress: Scaling Automated Process Verifiers for LLM Reasoning*, including the final ICLR 2025 appendices and all 19 figures.

The extension is an authored finite-state study and usable review tool. It is not new language-model inference, a learned-verifier experiment, a reproduction of the paper’s Gemma/MATH results or a new policy-improvement theorem.

## Findings

The exact-value census contains 69,984 updates. Raw prover-guided updates reduced root success in 48 cases. A standard per-state sufficient check, with an ordinary-update fallback, removed those losses. It also lost useful changes: the checked policy beat the raw proposal in 216 cases, tied 66,816 and lost 2,952. Its mean root success was 0.587939 versus 0.591418 for the raw proposal.

The stronger matched-rate ordinary control averaged 0.596320. The optimal terminal-reward oracle averaged 0.9375. Neither control is hidden. The checked policy is not the best-performing method on this grid.

The second census contains 93,312 constructed bounded-error cases. The interval gate accepted 53,028 proposals and the point-estimate gate accepted 83,376. Both had zero harmful accepted updates, so this census does not demonstrate an extra protection benefit from the interval gate. The intervals contain truth by construction; they are not statistically calibrated learned-model uncertainty.

Full results and limitations are in [FINDINGS.md](FINDINGS.md). Complete row-level evidence is [results/cases.csv.gz](results/cases.csv.gz); [results/cohort.json](results/cohort.json) defines the columns and policies. CSV rows include all proposed/checked policies, per-state margins, controls and decisions. The website’s examples are the first saved case in each named category, not hand-selected representative outcomes.

## Use the application

Change terminal rewards, base and prover probabilities, weight and step size. The inspector displays the proposed routing tree, old/raw/checked success, each state’s margin, and stronger controls. Toggle bounded errors to compare an interval check with a point-estimate check. In bounded mode, rejected updates keep the old policy; ordinary exact-Q controls are privileged reference comparisons there.

Review notes and decisions stay local. Save/restore is explicit; export includes inputs, calculated values, decisions, scope and source. The census has separate exact/bounded charts and complete group tables. Detailed research notes are disclosed on demand. The finite animation has manual Next/Stop controls and a reduced-motion branch. A local presentation editor does not change the study’s saved evidence.

```sh
python 3 -m http.server 4663 --bind 127.0.0.1 --directory site
```

Open `http://127.0.0.1:4663/`. No build step, npm installation, API key, model download or paid service is required. Python 3.12+ and Node 24 were used for CI; the study itself uses the Python standard library.

## Reproduce and validate

Run from the repository root:

```sh
python 3 verify_release.py
python 3 check_results.py results
python 3 check_cohort.py results
node check_browser_math.mjs
python 3 reproduce.py --out fresh-run
```

`fresh-run` must not already exist. The runner refuses to overwrite an outcome folder. The original four result bodies remain unchanged. Fresh comparison uses the protocol’s 1e-12 absolute/relative numerical bound; discrete 0/1 decisions must agree. Local fresh reproduction was byte-identical. Independent validation uses 35-digit Decimal updates and direct trajectory summation, with no runner import. A separate checker verifies the entire factorial cohort and all summary extrema. Browser arithmetic checks all 163,296 cases, three policy vectors, returns and margins; all gate decisions agree on the tested runtime.

## Source and scope

- [Final ICLR 2025 paper](https://proceedings.iclr.cc/paper_files/paper/2025/file/98711 dea 460 bdefe 0 e 651 ca 23 ec 98 ba 2-Paper-Conference.pdf)
- [Earlier preprint](https://arxiv.org/pdf/2410.08146 v 1)
- [Reading and equation notes](READING_REVIEW.md)
- [Prospective protocol](PROTOCOL.md)
- [Source hashes and execution chronology](SOURCE_EXECUTION.json)

The old-policy-weighted exponential proposal follows the conceptual update in Eq 13, with an explicit positive-weight normalizer. The paper’s printed Eq 14 and some intermediate bound expressions need interpretation; this project does not use that bound as a certificate or claim to correct/disprove its theorem. The all-action Q/advantage offset equality and matched-prover learning-rate equality are checks, not our discoveries.

All inputs are authored two-decision binary trees. There are no human subjects, production workloads or external user studies. No inferential confidence interval is appropriate for this fixed census. Zero finite-grid losses does not establish real-model safety, and a rejected local margin need not mean a globally harmful proposal.

## Interface verification

Desktop, tablet and phone views; light/dark themes; all four saved examples; invalid/empty inputs; manual stepping and Play/Stop; local save/restore/undo/reload; actual review and census downloads; real 404/retry; keyboard skip; and editor cancel/reopen were checked in a native browser. The presentation editor’s broad panel selector and cramped phone outcome controls were repaired before publication. Spoken screen-reader output, OS-level reduced-motion emulation, full browser 200% zoom, exhaustive SVG contrast and external usability remain unverified. Do not treat this as an accessibility certification.

MIT license covers this project’s own code and authored data. The paper and its authors retain their rights; source PDFs are linked, not redistributed. No author code or trained models are included or executed.
