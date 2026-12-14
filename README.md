# debate

Research notes on debate, logical constraints and errors in a judge's opinions.

- [Debate with a partially predictable judge](https://astroninja389.github.io/debate/preview-debate/)
  Draft of 14 December 2026. A separation from single-prover verification and
  a criterion for reliable debate under affine constraints. The
  [proofs](https://astroninja389.github.io/debate/preview-debate/proofs.html)
  await independent review. Run `node preview-debate/verify.mjs` for finite checks.

- [Which constraints make debate reliable?](https://astroninja389.github.io/debate/debate-constraints/)
  Draft of 13 December 2026. This companion to the parity note studies Boolean
  relations on trees and compares public, private and partially predictable
  opinions. Section 2 includes an interactive three-child example. The proofs
  have not been independently reviewed. Run the finite checks from the repository
  root with `node debate-constraints/checks.mjs`. They use only Node's standard library.

- `unreliable-opinions/index.html`: "Debate before a judge with unreliable opinions".
  A self-contained note (open the file in a browser; formulas need an internet
  connection for KaTeX). It gives conditions on the constraints near a claim under
  which a cheap debate returns the true value of the claim when the judge's
  opinions are wrong at random, and conditions under which no local debate does.
  Draft of 9 December 2026. Section 7 of the note lists what is known from the
  literature and what has not been checked.

- `factor-graphs/index.html`: "Debate on factor graphs". The longer page of
  definitions, known and proved results, and open problems that the note above
  was extracted from. Draft of 9 December 2026.
