# ELSO-derived ECPR Calculator

This research calculator uses ten inputs at cannulation in adults receiving ECPR after out-of-hospital cardiac arrest. Two separate equations estimate survival to hospital discharge and survival to discharge with CPC 1–2. The second probability applies to all patients in the study population. It is exploratory because 264 of 473 survivors lacked a recorded CPC. The models require independent validation. Neither estimate should guide ECPR eligibility or withdrawal of life-sustaining therapy.

## Implementation

- `model.mjs` contains the two fitted equations and their source hashes. The original `frozenModel` export refers to the neurologic model. `survivalModel` estimates overall survival.
- `predict.mjs` validates all ten inputs, applies the age cap at 80 years, the age and CPR duration splines and the log transformation of shock count. If the unrounded neurologic estimate exceeds overall survival, only the neurologic number is withheld.
- `survival-refits.mjs` contains the spline knots and coefficients from 1,000 survival refits. The expandable range shows the middle 95% of those estimates for the entered values. The refits reused previously imputed predictor datasets. This range describes variation in the fitted model. It cannot determine an individual patient's true probability.
- `app.mjs` clears displayed results on changes, reset and history restoration. Calculations run locally without storing or transmitting inputs.

## Verification

From the repository root, run `node ohca-ecpr-calc/test.mjs`. The optional first argument is a path to the extended hypothetical CPC fixture bank. Tests cover the original R-generated cases, both outputs, the survival range, missing and invalid values, age top-coding, inconsistent estimates and form behavior.

For local browser testing, serve the repository root over HTTP and open `/ohca-ecpr-calc/`. Check both desktop and narrow screens. All test inputs in this directory are hypothetical.
