# World Atlas V3 — geographic candidate review

Source: historical 151 polygons (2015), 18 WFS centroid overrides. No raw geometry copied. Source-derived district adjacency: 66, village adjacency: 357; these are historical comparator relationships, not verified legal current boundaries.

{
  "reference": "151 historical polygons; 18 centroid overrides",
  "baseline_nominal": {
    "district_distances": {
      "pairs": 435,
      "mae_km": 2.510512760232834,
      "rmse_km": 3.4154172673440883
    },
    "village_distances": {
      "pairs": 11325,
      "mae_km": 2.463345997907205,
      "rmse_km": 3.393321936956305
    },
    "district_adjacency": {
      "reference": 66,
      "game": 62,
      "matched": 53,
      "missing": 13,
      "extra": 9
    },
    "village_adjacency": {
      "reference": 357,
      "game": 377,
      "matched": 177,
      "missing": 180,
      "extra": 200
    },
    "bounds": [
      -16,
      -30,
      34,
      8
    ],
    "extent_km": [
      30.599999999999998,
      11.7
    ]
  },
  "baseline_square": {
    "district_distances": {
      "pairs": 435,
      "mae_km": 0.99049413141173,
      "rmse_km": 1.2161260813267432
    },
    "village_distances": {
      "pairs": 11325,
      "mae_km": 1.1991306188205535,
      "rmse_km": 1.5337130203748137
    },
    "district_adjacency": {
      "reference": 66,
      "game": 62,
      "matched": 53,
      "missing": 13,
      "extra": 9
    },
    "village_adjacency": {
      "reference": 357,
      "game": 377,
      "matched": 177,
      "missing": 180,
      "extra": 200
    },
    "bounds": [
      -16,
      -30,
      34,
      8
    ],
    "extent_km": [
      19.520820758418733,
      14.927686462320208
    ]
  },
  "candidate_square": {
    "district_distances": {
      "pairs": 435,
      "mae_km": 0.6603949848617447,
      "rmse_km": 0.8288177107702012
    },
    "village_distances": {
      "pairs": 11325,
      "mae_km": 0.7934213994600207,
      "rmse_km": 1.0363877316380523
    },
    "district_adjacency": {
      "reference": 66,
      "game": 65,
      "matched": 61,
      "missing": 5,
      "extra": 4
    },
    "village_adjacency": {
      "reference": 357,
      "game": 369,
      "matched": 273,
      "missing": 84,
      "extra": 96
    },
    "bounds": [
      -17,
      -29,
      33,
      8
    ],
    "extent_km": [
      19.520820758418733,
      14.544925270978664
    ]
  },
  "optimization": {
    "attempts": 180000,
    "accepted": 8213,
    "swaps": 7117,
    "moves": 1096,
    "initial_objective": 9742.362545403903,
    "best_objective": 3678.2250478523897,
    "retained": 484
  }
}

Five unresolved district boundaries: Andir — Astanaanyar; Andir — Sumur Bandung; Astanaanyar — Bandung Kidul; Bandung Wetan — Batununggal; Gedebage — Panyileukan. Targeted additional swaps did not increase matched district boundaries without harming established criteria; retain measured candidate. Target 95% adjacency not met, do not claim final geographic approval. All 1,142 quotas, 30 districts, 151 villages, one land component, no holes, 52 V1 records and 72 V1 edges preserved. HTML includes V2 nominal, V2 square, V3, side-by-side comparison, filters, centroid markers, pair distance calculator, and unresolved boundary list. Embedded data count tested; browser and Node Server 7 not run. Roads/hydrology/landmarks deferred; no runtime or deploy.
