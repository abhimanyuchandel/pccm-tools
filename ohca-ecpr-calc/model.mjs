// Survival with CPC 1–2. Frozen pH-free model, without bystander CPR. No patient-level data.
// Analysis: 8e4a47a1cab49b719a9f50fa35fb5033010e2dc118b1d3dd97a6f135ec1f16b0
// Source equation SHA-256: 38cccb14a81e40793f4e18f21a8eeba8e05903aeb1285af5565d385b3e9de2a5
export const frozenModel = {
  "intercept": -3.9009089190660604,
  "coefficients": {
    "age_linear_10y": 0.013657106514999769,
    "age_nonlinear": -0.19672032178560256,
    "location_1": 0.65538301134772858,
    "multiple_arrests_1": -0.19646209491662575,
    "initial_rhythm_1": 0.58573098974435422,
    "log1p_shocks": 0.12860342050559312,
    "cpr_linear_10min": -0.089280027493928951,
    "cpr_nonlinear": 0.066981596351637626,
    "rosc_1": 0.51127984440705854,
    "signs_of_life_1": 0.88698222519880177,
    "pulse_1": 0.26360105532892592,
    "cannulation_rhythm_1": 0.68121866161836919,
    "cannulation_rhythm_2": 1.2322813175009359,
    "cannulation_rhythm_3": 0.75100846159204748
  },
  "lambda": 0.0046415888336127824,
  "age_knots": [34, 55.399999999999999, 69.200000000000003],
  "cpr_knots": [30, 57, 90],
  "age_topcode": 80,
  "variables": ["age", "location", "multiple_arrests", "initial_rhythm", "shocks", "cpr_minutes", "rosc", "signs_of_life", "pulse", "cannulation_rhythm"],
  "factor_levels": {
    "location": ["Home / other", "Public / healthcare-EMS"],
    "multiple_arrests": ["No", "Yes"],
    "initial_rhythm": ["Non-shockable", "Shockable"],
    "rosc": ["No", "Yes"],
    "signs_of_life": ["No", "Yes"],
    "pulse": ["No", "Yes"],
    "cannulation_rhythm": ["Asystole", "PEA", "VF / VT", "Other organized rhythm"]
  },
  "required_complete_entry": true,
  "output": "continuous probability",
  "approved_for_clinical_use": false,
  "derivation": "Full-cohort ridge after nested center-held-out evaluation"
};

// Survival to discharge, regardless of neurologic outcome.
// Source equation SHA-256: d4a0ac9153863acfda36a4138918d9bb19d30bd50308d5cf0cbea55826da17ae
export const survivalModel = {
  "model": "primary",
  "variables": [
    "age",
    "location",
    "multiple_arrests",
    "initial_rhythm",
    "shocks",
    "cpr_minutes",
    "rosc",
    "signs_of_life",
    "pulse",
    "cannulation_rhythm"
  ],
  "age_knots": [
    34,
    55.4,
    69.2
  ],
  "cpr_knots": [
    30,
    57,
    90
  ],
  "intercept": -3.53227581303654,
  "coefficients": {
    "age_linear_10y": -0.0781999147066588,
    "age_nonlinear": -0.0735324400892687,
    "location_1": 0.444788523966248,
    "multiple_arrests_1": -0.182078785421689,
    "initial_rhythm_1": 0.629832947202944,
    "log1p_shocks": 0.117409700746548,
    "cpr_linear_10min": -0.0988456583701592,
    "cpr_nonlinear": 0.0746763411948921,
    "rosc_1": 0.637644928831108,
    "signs_of_life_1": 0.772378394448077,
    "pulse_1": 0.530757881886333,
    "cannulation_rhythm_1": 0.74381751319076,
    "cannulation_rhythm_2": 1.27745033666891,
    "cannulation_rhythm_3": 0.70858058399541
  },
  "penalty": 0.00464158883361278,
  "endpoint": "Survival to hospital discharge",
  "age_cap": 80,
  "approved_for_clinical_use": false
};
