/* LoanIQ data definitions, exact sklearn Logistic Regression pipeline exported from
   Loan_approval_data.ipynb (artifacts/loan_approval_model.joblib), and browser persistence */
(function (global) {
  'use strict';

  var mem = {};

  function load(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) {
      return Object.prototype.hasOwnProperty.call(mem, key) ? mem[key] : fallback;
    }
  }

  function save(key, value) {
    mem[key] = value;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* Storage blocked or full; keep in memory for this session. */
    }
  }

  var PIPELINE = {
  "featureNames": [
    "Employment_Status_Contract",
    "Employment_Status_Salaried",
    "Employment_Status_Self-employed",
    "Employment_Status_Unemployed",
    "Marital_Status_Married",
    "Marital_Status_Single",
    "Loan_Purpose_Business",
    "Loan_Purpose_Car",
    "Loan_Purpose_Education",
    "Loan_Purpose_Home",
    "Loan_Purpose_Personal",
    "Property_Area_Rural",
    "Property_Area_Semiurban",
    "Property_Area_Urban",
    "Gender_Female",
    "Gender_Male",
    "Employer_Category_Business",
    "Employer_Category_Government",
    "Employer_Category_MNC",
    "Employer_Category_Private",
    "Employer_Category_Unemployed",
    "Applicant_ID",
    "Applicant_Income",
    "Coapplicant_Income",
    "Age",
    "Dependents",
    "Credit_Score",
    "Existing_Loans",
    "DTI_Ratio",
    "Savings",
    "Collateral_Value",
    "Loan_Amount",
    "Loan_Term",
    "Education_Level"
  ],
  "numericalCols": [
    "Applicant_ID",
    "Applicant_Income",
    "Coapplicant_Income",
    "Age",
    "Dependents",
    "Credit_Score",
    "Existing_Loans",
    "DTI_Ratio",
    "Savings",
    "Collateral_Value",
    "Loan_Amount",
    "Loan_Term"
  ],
  "categoricalCols": [
    "Employment_Status",
    "Marital_Status",
    "Loan_Purpose",
    "Property_Area",
    "Education_Level",
    "Gender",
    "Employer_Category",
    "Loan_Approved"
  ],
  "oheCols": [
    "Employment_Status",
    "Marital_Status",
    "Loan_Purpose",
    "Property_Area",
    "Gender",
    "Employer_Category"
  ],
  "oheCategories": {
    "Employment_Status": [
      "Contract",
      "Salaried",
      "Self-employed",
      "Unemployed"
    ],
    "Marital_Status": [
      "Married",
      "Single"
    ],
    "Loan_Purpose": [
      "Business",
      "Car",
      "Education",
      "Home",
      "Personal"
    ],
    "Property_Area": [
      "Rural",
      "Semiurban",
      "Urban"
    ],
    "Gender": [
      "Female",
      "Male"
    ],
    "Employer_Category": [
      "Business",
      "Government",
      "MNC",
      "Private",
      "Unemployed"
    ]
  },
  "eduClasses": [
    "Graduate",
    "Not Graduate"
  ],
  "targetClasses": [
    "No",
    "Yes"
  ],
  "imputerMeans": {
    "Applicant_ID": 501.22,
    "Applicant_Income": 10852.571578947369,
    "Coapplicant_Income": 5082.4557894736845,
    "Age": 39.97157894736842,
    "Dependents": 1.4747368421052631,
    "Credit_Score": 676.0336842105263,
    "Existing_Loans": 1.9505263157894737,
    "DTI_Ratio": 0.34726315789473683,
    "Savings": 9940.452631578948,
    "Collateral_Value": 24802.79263157895,
    "Loan_Amount": 20522.825263157894,
    "Loan_Term": 48.0
  },
  "imputerModes": {
    "Employment_Status": "Salaried",
    "Marital_Status": "Married",
    "Loan_Purpose": "Business",
    "Property_Area": "Urban",
    "Education_Level": "Graduate",
    "Gender": "Male",
    "Employer_Category": "Private",
    "Loan_Approved": "No"
  },
  "scalerMean": [
    0.205,
    0.5175,
    0.18875,
    0.08875,
    0.66125,
    0.33875,
    0.25375,
    0.18875,
    0.1875,
    0.1925,
    0.1775,
    0.28625,
    0.1875,
    0.52625,
    0.37375,
    0.62625,
    0.14,
    0.2025,
    0.14625,
    0.425,
    0.08625,
    499.80280000000005,
    10910.02554342105,
    5094.864719736842,
    39.989722368421056,
    1.4543302631578945,
    674.4229342105263,
    1.9446552631578948,
    0.3484040789473684,
    9953.86432894737,
    25002.175668421052,
    20440.30707631579,
    47.7,
    0.27375
  ],
  "scalerScale": [
    0.403701622488689,
    0.4996936561534477,
    0.39130989956810447,
    0.2843825548447021,
    0.473284731953187,
    0.473284731953187,
    0.4351562219479345,
    0.3913098995681045,
    0.3903123748998999,
    0.3942635539838802,
    0.382091284904537,
    0.4520076741605169,
    0.3903123748998999,
    0.49931046203739815,
    0.48379844718642906,
    0.48379844718642906,
    0.34698703145794946,
    0.40186284973856445,
    0.3533566717921143,
    0.49434299833212975,
    0.2807328578916263,
    282.4411097966441,
    4958.806305634875,
    2868.2235079598686,
    10.929601446859195,
    1.0665994957236982,
    69.16790563713039,
    1.3590723673579959,
    0.1394406439613226,
    5699.333437244647,
    14123.2016080825,
    11174.127878417426,
    23.711389668258587,
    0.4458822013716179
  ],
  "lrCoef": [
    0.1643846856347542,
    -0.06692759716232305,
    0.015494541113583426,
    -0.13707674835305936,
    -0.026039494071102197,
    0.026039494071102197,
    0.14477051581335418,
    -0.10498627773310085,
    -0.08158814370695902,
    -0.04501391723085892,
    0.0724344922235088,
    -0.03402602738556127,
    -0.0534858204520095,
    0.07261254441900188,
    0.1440195255805171,
    -0.1440195255805171,
    -0.05869813358020016,
    -0.10264478225843333,
    0.13816981568719136,
    -0.008706483869323671,
    0.06090266414920472,
    0.05226914705960565,
    0.4532993434579451,
    -0.009165996961470002,
    -0.02980450310300122,
    -0.1093173031775543,
    1.8062151117052347,
    0.012615135804256215,
    -1.7622246918141335,
    0.05441973846250225,
    -0.0038012580875555384,
    -0.21443995417394304,
    -0.1544634637404968,
    -0.16648383261421887
  ],
  "lrIntercept": -1.7715190725903978
};

  var FIELDS = [
    ['Personal'],
    ['Age', 'Applicant age', 40],
    ['Gender', 'Gender', ['Male', 'Female']],
    ['Marital', 'Marital status', ['Married', 'Single']],
    ['Dependents', 'Dependents', 1],
    ['Education', 'Education level', ['Graduate', 'Not Graduate']],
    ['Employment', 'Employment status', ['Salaried', 'Contract', 'Self-employed', 'Unemployed']],
    ['Finances'],
    ['Income', 'Monthly income ($)', 10853],
    ['CoIncome', 'Co-applicant income ($)', 5082],
    ['Savings', 'Savings ($)', 9940],
    ['Credit', 'Credit score', 676],
    ['Existing', 'Existing loans', 2],
    ['DTI', 'Debt-to-income ratio', 0.35],
    ['Employer', 'Employer category', ['Private', 'Government', 'MNC', 'Business', 'Unemployed']],
    ['Loan and property'],
    ['Amount', 'Loan amount ($)', 20523],
    ['Term', 'Term (months)', ['48', '12', '24', '36', '60', '72', '84']],
    ['Collateral', 'Collateral value ($)', 24803],
    ['Purpose', 'Loan purpose', ['Business', 'Car', 'Home', 'Education', 'Personal']],
    ['Area', 'Property area', ['Urban', 'Rural', 'Semiurban']]
  ];

  function createDefaultData() {
    var obj = {};
    FIELDS.forEach(function (f) {
      if (f[1]) {
        obj[f[0]] = Array.isArray(f[2]) ? f[2][0] : f[2];
      }
    });
    return obj;
  }

  var PRESETS = [
    {
      id: 'baseline',
      index: '01',
      label: 'Dataset Mean',
      note: 'Rounded mean and mode defaults from loan_approval_data.csv',
      values: createDefaultData()
    },
    {
      id: 'prime',
      index: '02',
      label: 'Low Debt Ratio',
      note: 'Higher credit score, lower DTI, MNC employer, stronger collateral',
      values: Object.assign(createDefaultData(), {
        Age: 38,
        Income: 14200,
        CoIncome: 4600,
        Savings: 16500,
        Credit: 748,
        Existing: 1,
        DTI: 0.21,
        Employer: 'MNC',
        Amount: 18500,
        Term: '36',
        Collateral: 38000,
        Purpose: 'Home',
        Area: 'Urban'
      })
    },
    {
      id: 'stretched',
      index: '03',
      label: 'Stretched Profile',
      note: 'Lower credit score, larger loan amount, elevated DTI',
      values: Object.assign(createDefaultData(), {
        Age: 29,
        Income: 6200,
        CoIncome: 0,
        Savings: 2400,
        Credit: 618,
        Existing: 4,
        DTI: 0.49,
        Employer: 'Private',
        Amount: 36000,
        Term: '60',
        Collateral: 12000,
        Purpose: 'Business',
        Area: 'Rural'
      })
    }
  ];

  /* Map UI form object into the exact 34-element feature vector matching Loan_approval_data.ipynb */
  function buildFeatureVector(d) {
    var means = PIPELINE.imputerMeans;
    var modes = PIPELINE.imputerModes;

    function numVal(raw, colName) {
      if (raw === undefined || raw === null || raw === '') return means[colName];
      var n = Number(raw);
      return isFinite(n) ? n : means[colName];
    }

    function catVal(raw, colName) {
      if (raw === undefined || raw === null || raw === '') return modes[colName];
      return String(raw);
    }

    var rawMap = {
      Employment_Status: catVal(d.Employment, 'Employment_Status'),
      Marital_Status: catVal(d.Marital, 'Marital_Status'),
      Loan_Purpose: catVal(d.Purpose, 'Loan_Purpose'),
      Property_Area: catVal(d.Area, 'Property_Area'),
      Gender: catVal(d.Gender, 'Gender'),
      Employer_Category: catVal(d.Employer, 'Employer_Category'),
      Education_Level: catVal(d.Education, 'Education_Level'),
      Applicant_ID: numVal(d.Applicant_ID, 'Applicant_ID'),
      Applicant_Income: numVal(d.Income, 'Applicant_Income'),
      Coapplicant_Income: numVal(d.CoIncome, 'Coapplicant_Income'),
      Age: numVal(d.Age, 'Age'),
      Dependents: numVal(d.Dependents, 'Dependents'),
      Credit_Score: numVal(d.Credit, 'Credit_Score'),
      Existing_Loans: numVal(d.Existing, 'Existing_Loans'),
      DTI_Ratio: numVal(d.DTI, 'DTI_Ratio'),
      Savings: numVal(d.Savings, 'Savings'),
      Collateral_Value: numVal(d.Collateral, 'Collateral_Value'),
      Loan_Amount: numVal(d.Amount, 'Loan_Amount'),
      Loan_Term: numVal(d.Term, 'Loan_Term')
    };

    var vec = [];
    PIPELINE.oheCols.forEach(function (col) {
      var cats = PIPELINE.oheCategories[col];
      var chosen = rawMap[col];
      cats.forEach(function (cat) {
        vec.push(chosen === cat ? 1.0 : 0.0);
      });
    });

    vec.push(
      rawMap.Applicant_ID,
      rawMap.Applicant_Income,
      rawMap.Coapplicant_Income,
      rawMap.Age,
      rawMap.Dependents,
      rawMap.Credit_Score,
      rawMap.Existing_Loans,
      rawMap.DTI_Ratio,
      rawMap.Savings,
      rawMap.Collateral_Value,
      rawMap.Loan_Amount,
      rawMap.Loan_Term
    );

    var eduIdx = PIPELINE.eduClasses.indexOf(rawMap.Education_Level);
    vec.push(eduIdx >= 0 ? eduIdx : 0);
    return vec;
  }

  /* Raw per-feature standardized log-odds contribution matching sklearn LogisticRegression */
  function scoreVectorDetails(d) {
    var vec = buildFeatureVector(d);
    var terms = {};
    var z = PIPELINE.lrIntercept;
    for (var i = 0; i < PIPELINE.featureNames.length; i++) {
      var scaled = (vec[i] - PIPELINE.scalerMean[i]) / PIPELINE.scalerScale[i];
      var contrib = scaled * PIPELINE.lrCoef[i];
      terms[PIPELINE.featureNames[i]] = contrib;
      z += contrib;
    }
    return { z: z, prob: 1 / (1 + Math.exp(-z)), byFeature: terms };
  }

  /* Grouped log-odds breakdown whose sum equals the exact sklearn logit z */
  function scoreTerms(d) {
    var det = scoreVectorDetails(d);
    var f = det.byFeature;
    function sumKeys(keys) {
      var s = 0;
      for (var i = 0; i < keys.length; i++) s += f[keys[i]] || 0;
      return s;
    }

    return [
      { key: 'Intercept', label: 'Base intercept', value: PIPELINE.lrIntercept },
      { key: 'Credit', label: 'Credit score', value: f.Credit_Score || 0 },
      { key: 'DTI', label: 'Debt-to-income', value: f.DTI_Ratio || 0 },
      { key: 'Income', label: 'Applicant income', value: f.Applicant_Income || 0 },
      { key: 'Amount', label: 'Loan amount', value: f.Loan_Amount || 0 },
      { key: 'Term', label: 'Loan term', value: f.Loan_Term || 0 },
      { key: 'Employment', label: 'Employment (' + (d.Employment || 'Salaried') + ')', value: sumKeys(['Employment_Status_Contract', 'Employment_Status_Salaried', 'Employment_Status_Self-employed', 'Employment_Status_Unemployed']) },
      { key: 'Employer', label: 'Employer (' + (d.Employer || 'Private') + ')', value: sumKeys(['Employer_Category_Business', 'Employer_Category_Government', 'Employer_Category_MNC', 'Employer_Category_Private', 'Employer_Category_Unemployed']) },
      { key: 'Education', label: 'Education level', value: f.Education_Level || 0 },
      { key: 'Purpose', label: 'Loan purpose', value: sumKeys(['Loan_Purpose_Business', 'Loan_Purpose_Car', 'Loan_Purpose_Education', 'Loan_Purpose_Home', 'Loan_Purpose_Personal']) },
      { key: 'Gender', label: 'Gender encoding', value: sumKeys(['Gender_Female', 'Gender_Male']) },
      { key: 'Other', label: 'Savings, collateral & rest', value: sumKeys(['Coapplicant_Income', 'Savings', 'Collateral_Value', 'Existing_Loans', 'Age', 'Dependents', 'Applicant_ID', 'Marital_Status_Married', 'Marital_Status_Single', 'Property_Area_Rural', 'Property_Area_Semiurban', 'Property_Area_Urban']) }
    ];
  }

  function score(d) {
    return scoreVectorDetails(d).prob;
  }

  function money(n) {
    return '$' + Math.round(Number(n) || 0).toLocaleString('en-US');
  }

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  var DATASET = {
  "labelled": 1000,
  "rawNonNullTarget": 950,
  "imputedTarget": 50,
  "approved": 298,
  "approvedShare": 29.8,
  "rejected": 702,
  "rejectedShare": 70.2,
  "rawApproved": 298,
  "rawRejected": 652,
  "rawFeatures": 19,
  "encodedFeatures": 34,
  "trainRows": 800,
  "testRows": 200,
  "testApproved": 61,
  "testRejected": 139,
  "genderCounts": {
    "Male": 621,
    "Female": 379
  },
  "holdoutMetrics": [
    {
      "label": "ROC-AUC",
      "value": 90.7
    },
    {
      "label": "Accuracy",
      "value": 87.0
    },
    {
      "label": "Precision",
      "value": 78.7
    },
    {
      "label": "Recall",
      "value": 78.7
    },
    {
      "label": "F1 Score",
      "value": 78.7
    }
  ],
  "incomeBins": [
    {
      "label": "Under $5k",
      "count": 150
    },
    {
      "label": "$5k to 10k",
      "count": 289
    },
    {
      "label": "$10k to 15k",
      "count": 315
    },
    {
      "label": "$15k and up",
      "count": 246
    }
  ],
  "incomeBinsCombined": [
    {
      "label": "Under $5k",
      "count": 27
    },
    {
      "label": "$5k to 10k",
      "count": 137
    },
    {
      "label": "$10k to 15k",
      "count": 281
    },
    {
      "label": "$15k and up",
      "count": 555
    }
  ],
  "amountApproval": [
    {
      "label": "Under $10k",
      "rate": 35.4,
      "count": 243,
      "approved": 86
    },
    {
      "label": "$10k to 20k",
      "rate": 35.2,
      "count": 210,
      "approved": 74
    },
    {
      "label": "$20k to 30k",
      "rate": 29.5,
      "count": 305,
      "approved": 90
    },
    {
      "label": "$30k to 40k",
      "rate": 19.8,
      "count": 242,
      "approved": 48
    }
  ],
  "creditApproval": [
    {
      "label": "Under 600",
      "rate": 0.0,
      "count": 171,
      "approved": 0
    },
    {
      "label": "600 to 649",
      "rate": 0.0,
      "count": 206,
      "approved": 0
    },
    {
      "label": "650 to 699",
      "rate": 45.9,
      "count": 222,
      "approved": 102
    },
    {
      "label": "700 to 749",
      "rate": 47.2,
      "count": 212,
      "approved": 100
    },
    {
      "label": "750 and up",
      "rate": 50.8,
      "count": 189,
      "approved": 96
    }
  ],
  "dtiQuartiles": [
    {
      "outcome": "Rejected",
      "min": 0.1,
      "q1": 0.28,
      "median": 0.4,
      "q3": 0.51,
      "max": 0.6
    },
    {
      "outcome": "Approved",
      "min": 0.1,
      "q1": 0.18,
      "median": 0.25,
      "q3": 0.3375,
      "max": 0.39
    }
  ],
  "creditQuartiles": [
    {
      "outcome": "Rejected",
      "min": 550.0,
      "q1": 600.0,
      "median": 643.0,
      "q3": 711.0,
      "max": 798.0
    },
    {
      "outcome": "Approved",
      "min": 651.0,
      "q1": 685.0,
      "median": 724.5,
      "q3": 758.5,
      "max": 799.0
    }
  ],
  "incomeQuartiles": [
    {
      "outcome": "Rejected",
      "min": 2009.0,
      "q1": 6297.75,
      "median": 10684.0,
      "q3": 14683.0,
      "max": 19988.0
    },
    {
      "outcome": "Approved",
      "min": 2666.0,
      "q1": 8134.75,
      "median": 11128.5,
      "q3": 15411.5,
      "max": 19955.0
    }
  ],
  "savingsQuartiles": [
    {
      "outcome": "Rejected",
      "min": 65.0,
      "q1": 5138.0,
      "median": 9940.4526,
      "q3": 14678.5,
      "max": 19996.0
    },
    {
      "outcome": "Approved",
      "min": 73.0,
      "q1": 4700.5,
      "median": 9940.4526,
      "q3": 15183.25,
      "max": 19945.0
    }
  ],
  "topCorrelations": [
    {
      "feature": "Credit_Score",
      "corr": 0.4512
    },
    {
      "feature": "Applicant_Income",
      "corr": 0.1198
    },
    {
      "feature": "Employment_Status_Contract",
      "corr": 0.0829
    },
    {
      "feature": "Employer_Category_MNC",
      "corr": 0.069
    },
    {
      "feature": "Gender_Female",
      "corr": 0.0543
    },
    {
      "feature": "Gender_Male",
      "corr": -0.0543
    },
    {
      "feature": "Loan_Purpose_Car",
      "corr": -0.0564
    },
    {
      "feature": "Loan_Term",
      "corr": -0.0866
    },
    {
      "feature": "Loan_Amount",
      "corr": -0.1265
    },
    {
      "feature": "DTI_Ratio",
      "corr": -0.4448
    }
  ],
  "models": [
    {
      "name": "Logistic Regression",
      "accuracy": "87.0%",
      "precision": "78.7%",
      "recall": "78.7%",
      "f1": "78.7%",
      "auc": "90.7%",
      "cm": [
        [
          126,
          13
        ],
        [
          13,
          48
        ]
      ],
      "notes": "sklearn LogisticRegression() default (C=1.0, L-BFGS) on 34 scaled features"
    },
    {
      "name": "K-Nearest Neighbours",
      "accuracy": "72.5%",
      "precision": "58.8%",
      "recall": "32.8%",
      "f1": "42.1%",
      "auc": "80.3%",
      "cm": [
        [
          125,
          14
        ],
        [
          41,
          20
        ]
      ],
      "notes": "GridSearchCV (cv=5, scoring=precision), best k=9"
    },
    {
      "name": "Gaussian Naive Bayes",
      "accuracy": "85.5%",
      "precision": "77.6%",
      "recall": "73.8%",
      "f1": "75.6%",
      "auc": "92.3%",
      "cm": [
        [
          126,
          13
        ],
        [
          16,
          45
        ]
      ],
      "notes": "Pipeline(StandardScaler, GaussianNB())"
    }
  ],
  "thresholdCurve": [
    {
      "threshold": 0.1,
      "precision": 49.57,
      "recall": 95.08,
      "accuracy": 69.0,
      "flagRate": 58.5,
      "cm": [
        [
          80,
          59
        ],
        [
          3,
          58
        ]
      ]
    },
    {
      "threshold": 0.11,
      "precision": 49.57,
      "recall": 93.44,
      "accuracy": 69.0,
      "flagRate": 57.5,
      "cm": [
        [
          81,
          58
        ],
        [
          4,
          57
        ]
      ]
    },
    {
      "threshold": 0.12,
      "precision": 50.44,
      "recall": 93.44,
      "accuracy": 70.0,
      "flagRate": 56.5,
      "cm": [
        [
          83,
          56
        ],
        [
          4,
          57
        ]
      ]
    },
    {
      "threshold": 0.13,
      "precision": 50.44,
      "recall": 93.44,
      "accuracy": 70.0,
      "flagRate": 56.5,
      "cm": [
        [
          83,
          56
        ],
        [
          4,
          57
        ]
      ]
    },
    {
      "threshold": 0.14,
      "precision": 53.27,
      "recall": 93.44,
      "accuracy": 73.0,
      "flagRate": 53.5,
      "cm": [
        [
          89,
          50
        ],
        [
          4,
          57
        ]
      ]
    },
    {
      "threshold": 0.15,
      "precision": 53.77,
      "recall": 93.44,
      "accuracy": 73.5,
      "flagRate": 53.0,
      "cm": [
        [
          90,
          49
        ],
        [
          4,
          57
        ]
      ]
    },
    {
      "threshold": 0.16,
      "precision": 53.33,
      "recall": 91.8,
      "accuracy": 73.0,
      "flagRate": 52.5,
      "cm": [
        [
          90,
          49
        ],
        [
          5,
          56
        ]
      ]
    },
    {
      "threshold": 0.17,
      "precision": 54.9,
      "recall": 91.8,
      "accuracy": 74.5,
      "flagRate": 51.0,
      "cm": [
        [
          93,
          46
        ],
        [
          5,
          56
        ]
      ]
    },
    {
      "threshold": 0.18,
      "precision": 55.45,
      "recall": 91.8,
      "accuracy": 75.0,
      "flagRate": 50.5,
      "cm": [
        [
          94,
          45
        ],
        [
          5,
          56
        ]
      ]
    },
    {
      "threshold": 0.19,
      "precision": 56.12,
      "recall": 90.16,
      "accuracy": 75.5,
      "flagRate": 49.0,
      "cm": [
        [
          96,
          43
        ],
        [
          6,
          55
        ]
      ]
    },
    {
      "threshold": 0.2,
      "precision": 57.89,
      "recall": 90.16,
      "accuracy": 77.0,
      "flagRate": 47.5,
      "cm": [
        [
          99,
          40
        ],
        [
          6,
          55
        ]
      ]
    },
    {
      "threshold": 0.21,
      "precision": 57.89,
      "recall": 90.16,
      "accuracy": 77.0,
      "flagRate": 47.5,
      "cm": [
        [
          99,
          40
        ],
        [
          6,
          55
        ]
      ]
    },
    {
      "threshold": 0.22,
      "precision": 57.89,
      "recall": 90.16,
      "accuracy": 77.0,
      "flagRate": 47.5,
      "cm": [
        [
          99,
          40
        ],
        [
          6,
          55
        ]
      ]
    },
    {
      "threshold": 0.23,
      "precision": 58.7,
      "recall": 88.52,
      "accuracy": 77.5,
      "flagRate": 46.0,
      "cm": [
        [
          101,
          38
        ],
        [
          7,
          54
        ]
      ]
    },
    {
      "threshold": 0.24,
      "precision": 58.89,
      "recall": 86.89,
      "accuracy": 77.5,
      "flagRate": 45.0,
      "cm": [
        [
          102,
          37
        ],
        [
          8,
          53
        ]
      ]
    },
    {
      "threshold": 0.25,
      "precision": 60.92,
      "recall": 86.89,
      "accuracy": 79.0,
      "flagRate": 43.5,
      "cm": [
        [
          105,
          34
        ],
        [
          8,
          53
        ]
      ]
    },
    {
      "threshold": 0.26,
      "precision": 61.63,
      "recall": 86.89,
      "accuracy": 79.5,
      "flagRate": 43.0,
      "cm": [
        [
          106,
          33
        ],
        [
          8,
          53
        ]
      ]
    },
    {
      "threshold": 0.27,
      "precision": 61.9,
      "recall": 85.25,
      "accuracy": 79.5,
      "flagRate": 42.0,
      "cm": [
        [
          107,
          32
        ],
        [
          9,
          52
        ]
      ]
    },
    {
      "threshold": 0.28,
      "precision": 63.41,
      "recall": 85.25,
      "accuracy": 80.5,
      "flagRate": 41.0,
      "cm": [
        [
          109,
          30
        ],
        [
          9,
          52
        ]
      ]
    },
    {
      "threshold": 0.29,
      "precision": 64.2,
      "recall": 85.25,
      "accuracy": 81.0,
      "flagRate": 40.5,
      "cm": [
        [
          110,
          29
        ],
        [
          9,
          52
        ]
      ]
    },
    {
      "threshold": 0.3,
      "precision": 65.0,
      "recall": 85.25,
      "accuracy": 81.5,
      "flagRate": 40.0,
      "cm": [
        [
          111,
          28
        ],
        [
          9,
          52
        ]
      ]
    },
    {
      "threshold": 0.31,
      "precision": 67.53,
      "recall": 85.25,
      "accuracy": 83.0,
      "flagRate": 38.5,
      "cm": [
        [
          114,
          25
        ],
        [
          9,
          52
        ]
      ]
    },
    {
      "threshold": 0.32,
      "precision": 68.42,
      "recall": 85.25,
      "accuracy": 83.5,
      "flagRate": 38.0,
      "cm": [
        [
          115,
          24
        ],
        [
          9,
          52
        ]
      ]
    },
    {
      "threshold": 0.33,
      "precision": 69.33,
      "recall": 85.25,
      "accuracy": 84.0,
      "flagRate": 37.5,
      "cm": [
        [
          116,
          23
        ],
        [
          9,
          52
        ]
      ]
    },
    {
      "threshold": 0.34,
      "precision": 70.27,
      "recall": 85.25,
      "accuracy": 84.5,
      "flagRate": 37.0,
      "cm": [
        [
          117,
          22
        ],
        [
          9,
          52
        ]
      ]
    },
    {
      "threshold": 0.35,
      "precision": 71.23,
      "recall": 85.25,
      "accuracy": 85.0,
      "flagRate": 36.5,
      "cm": [
        [
          118,
          21
        ],
        [
          9,
          52
        ]
      ]
    },
    {
      "threshold": 0.36,
      "precision": 72.22,
      "recall": 85.25,
      "accuracy": 85.5,
      "flagRate": 36.0,
      "cm": [
        [
          119,
          20
        ],
        [
          9,
          52
        ]
      ]
    },
    {
      "threshold": 0.37,
      "precision": 72.22,
      "recall": 85.25,
      "accuracy": 85.5,
      "flagRate": 36.0,
      "cm": [
        [
          119,
          20
        ],
        [
          9,
          52
        ]
      ]
    },
    {
      "threshold": 0.38,
      "precision": 72.86,
      "recall": 83.61,
      "accuracy": 85.5,
      "flagRate": 35.0,
      "cm": [
        [
          120,
          19
        ],
        [
          10,
          51
        ]
      ]
    },
    {
      "threshold": 0.39,
      "precision": 72.46,
      "recall": 81.97,
      "accuracy": 85.0,
      "flagRate": 34.5,
      "cm": [
        [
          120,
          19
        ],
        [
          11,
          50
        ]
      ]
    },
    {
      "threshold": 0.4,
      "precision": 72.46,
      "recall": 81.97,
      "accuracy": 85.0,
      "flagRate": 34.5,
      "cm": [
        [
          120,
          19
        ],
        [
          11,
          50
        ]
      ]
    },
    {
      "threshold": 0.41,
      "precision": 73.53,
      "recall": 81.97,
      "accuracy": 85.5,
      "flagRate": 34.0,
      "cm": [
        [
          121,
          18
        ],
        [
          11,
          50
        ]
      ]
    },
    {
      "threshold": 0.42,
      "precision": 73.53,
      "recall": 81.97,
      "accuracy": 85.5,
      "flagRate": 34.0,
      "cm": [
        [
          121,
          18
        ],
        [
          11,
          50
        ]
      ]
    },
    {
      "threshold": 0.43,
      "precision": 73.53,
      "recall": 81.97,
      "accuracy": 85.5,
      "flagRate": 34.0,
      "cm": [
        [
          121,
          18
        ],
        [
          11,
          50
        ]
      ]
    },
    {
      "threshold": 0.44,
      "precision": 74.63,
      "recall": 81.97,
      "accuracy": 86.0,
      "flagRate": 33.5,
      "cm": [
        [
          122,
          17
        ],
        [
          11,
          50
        ]
      ]
    },
    {
      "threshold": 0.45,
      "precision": 75.76,
      "recall": 81.97,
      "accuracy": 86.5,
      "flagRate": 33.0,
      "cm": [
        [
          123,
          16
        ],
        [
          11,
          50
        ]
      ]
    },
    {
      "threshold": 0.46,
      "precision": 75.76,
      "recall": 81.97,
      "accuracy": 86.5,
      "flagRate": 33.0,
      "cm": [
        [
          123,
          16
        ],
        [
          11,
          50
        ]
      ]
    },
    {
      "threshold": 0.47,
      "precision": 78.12,
      "recall": 81.97,
      "accuracy": 87.5,
      "flagRate": 32.0,
      "cm": [
        [
          125,
          14
        ],
        [
          11,
          50
        ]
      ]
    },
    {
      "threshold": 0.48,
      "precision": 79.03,
      "recall": 80.33,
      "accuracy": 87.5,
      "flagRate": 31.0,
      "cm": [
        [
          126,
          13
        ],
        [
          12,
          49
        ]
      ]
    },
    {
      "threshold": 0.49,
      "precision": 78.69,
      "recall": 78.69,
      "accuracy": 87.0,
      "flagRate": 30.5,
      "cm": [
        [
          126,
          13
        ],
        [
          13,
          48
        ]
      ]
    },
    {
      "threshold": 0.5,
      "precision": 78.69,
      "recall": 78.69,
      "accuracy": 87.0,
      "flagRate": 30.5,
      "cm": [
        [
          126,
          13
        ],
        [
          13,
          48
        ]
      ]
    },
    {
      "threshold": 0.51,
      "precision": 77.97,
      "recall": 75.41,
      "accuracy": 86.0,
      "flagRate": 29.5,
      "cm": [
        [
          126,
          13
        ],
        [
          15,
          46
        ]
      ]
    },
    {
      "threshold": 0.52,
      "precision": 79.31,
      "recall": 75.41,
      "accuracy": 86.5,
      "flagRate": 29.0,
      "cm": [
        [
          127,
          12
        ],
        [
          15,
          46
        ]
      ]
    },
    {
      "threshold": 0.53,
      "precision": 80.7,
      "recall": 75.41,
      "accuracy": 87.0,
      "flagRate": 28.5,
      "cm": [
        [
          128,
          11
        ],
        [
          15,
          46
        ]
      ]
    },
    {
      "threshold": 0.54,
      "precision": 82.14,
      "recall": 75.41,
      "accuracy": 87.5,
      "flagRate": 28.0,
      "cm": [
        [
          129,
          10
        ],
        [
          15,
          46
        ]
      ]
    },
    {
      "threshold": 0.55,
      "precision": 83.64,
      "recall": 75.41,
      "accuracy": 88.0,
      "flagRate": 27.5,
      "cm": [
        [
          130,
          9
        ],
        [
          15,
          46
        ]
      ]
    },
    {
      "threshold": 0.56,
      "precision": 86.79,
      "recall": 75.41,
      "accuracy": 89.0,
      "flagRate": 26.5,
      "cm": [
        [
          132,
          7
        ],
        [
          15,
          46
        ]
      ]
    },
    {
      "threshold": 0.57,
      "precision": 86.27,
      "recall": 72.13,
      "accuracy": 88.0,
      "flagRate": 25.5,
      "cm": [
        [
          132,
          7
        ],
        [
          17,
          44
        ]
      ]
    },
    {
      "threshold": 0.58,
      "precision": 86.27,
      "recall": 72.13,
      "accuracy": 88.0,
      "flagRate": 25.5,
      "cm": [
        [
          132,
          7
        ],
        [
          17,
          44
        ]
      ]
    },
    {
      "threshold": 0.59,
      "precision": 86.0,
      "recall": 70.49,
      "accuracy": 87.5,
      "flagRate": 25.0,
      "cm": [
        [
          132,
          7
        ],
        [
          18,
          43
        ]
      ]
    },
    {
      "threshold": 0.6,
      "precision": 85.42,
      "recall": 67.21,
      "accuracy": 86.5,
      "flagRate": 24.0,
      "cm": [
        [
          132,
          7
        ],
        [
          20,
          41
        ]
      ]
    },
    {
      "threshold": 0.61,
      "precision": 85.42,
      "recall": 67.21,
      "accuracy": 86.5,
      "flagRate": 24.0,
      "cm": [
        [
          132,
          7
        ],
        [
          20,
          41
        ]
      ]
    },
    {
      "threshold": 0.62,
      "precision": 85.42,
      "recall": 67.21,
      "accuracy": 86.5,
      "flagRate": 24.0,
      "cm": [
        [
          132,
          7
        ],
        [
          20,
          41
        ]
      ]
    },
    {
      "threshold": 0.63,
      "precision": 85.42,
      "recall": 67.21,
      "accuracy": 86.5,
      "flagRate": 24.0,
      "cm": [
        [
          132,
          7
        ],
        [
          20,
          41
        ]
      ]
    },
    {
      "threshold": 0.64,
      "precision": 85.11,
      "recall": 65.57,
      "accuracy": 86.0,
      "flagRate": 23.5,
      "cm": [
        [
          132,
          7
        ],
        [
          21,
          40
        ]
      ]
    },
    {
      "threshold": 0.65,
      "precision": 84.78,
      "recall": 63.93,
      "accuracy": 85.5,
      "flagRate": 23.0,
      "cm": [
        [
          132,
          7
        ],
        [
          22,
          39
        ]
      ]
    },
    {
      "threshold": 0.66,
      "precision": 84.78,
      "recall": 63.93,
      "accuracy": 85.5,
      "flagRate": 23.0,
      "cm": [
        [
          132,
          7
        ],
        [
          22,
          39
        ]
      ]
    },
    {
      "threshold": 0.67,
      "precision": 84.44,
      "recall": 62.3,
      "accuracy": 85.0,
      "flagRate": 22.5,
      "cm": [
        [
          132,
          7
        ],
        [
          23,
          38
        ]
      ]
    },
    {
      "threshold": 0.68,
      "precision": 84.44,
      "recall": 62.3,
      "accuracy": 85.0,
      "flagRate": 22.5,
      "cm": [
        [
          132,
          7
        ],
        [
          23,
          38
        ]
      ]
    },
    {
      "threshold": 0.69,
      "precision": 83.33,
      "recall": 57.38,
      "accuracy": 83.5,
      "flagRate": 21.0,
      "cm": [
        [
          132,
          7
        ],
        [
          26,
          35
        ]
      ]
    },
    {
      "threshold": 0.7,
      "precision": 83.33,
      "recall": 57.38,
      "accuracy": 83.5,
      "flagRate": 21.0,
      "cm": [
        [
          132,
          7
        ],
        [
          26,
          35
        ]
      ]
    },
    {
      "threshold": 0.71,
      "precision": 82.93,
      "recall": 55.74,
      "accuracy": 83.0,
      "flagRate": 20.5,
      "cm": [
        [
          132,
          7
        ],
        [
          27,
          34
        ]
      ]
    },
    {
      "threshold": 0.72,
      "precision": 84.62,
      "recall": 54.1,
      "accuracy": 83.0,
      "flagRate": 19.5,
      "cm": [
        [
          133,
          6
        ],
        [
          28,
          33
        ]
      ]
    },
    {
      "threshold": 0.73,
      "precision": 84.21,
      "recall": 52.46,
      "accuracy": 82.5,
      "flagRate": 19.0,
      "cm": [
        [
          133,
          6
        ],
        [
          29,
          32
        ]
      ]
    },
    {
      "threshold": 0.74,
      "precision": 84.21,
      "recall": 52.46,
      "accuracy": 82.5,
      "flagRate": 19.0,
      "cm": [
        [
          133,
          6
        ],
        [
          29,
          32
        ]
      ]
    },
    {
      "threshold": 0.75,
      "precision": 83.33,
      "recall": 49.18,
      "accuracy": 81.5,
      "flagRate": 18.0,
      "cm": [
        [
          133,
          6
        ],
        [
          31,
          30
        ]
      ]
    },
    {
      "threshold": 0.76,
      "precision": 81.25,
      "recall": 42.62,
      "accuracy": 79.5,
      "flagRate": 16.0,
      "cm": [
        [
          133,
          6
        ],
        [
          35,
          26
        ]
      ]
    },
    {
      "threshold": 0.77,
      "precision": 81.25,
      "recall": 42.62,
      "accuracy": 79.5,
      "flagRate": 16.0,
      "cm": [
        [
          133,
          6
        ],
        [
          35,
          26
        ]
      ]
    },
    {
      "threshold": 0.78,
      "precision": 83.33,
      "recall": 40.98,
      "accuracy": 79.5,
      "flagRate": 15.0,
      "cm": [
        [
          134,
          5
        ],
        [
          36,
          25
        ]
      ]
    },
    {
      "threshold": 0.79,
      "precision": 81.48,
      "recall": 36.07,
      "accuracy": 78.0,
      "flagRate": 13.5,
      "cm": [
        [
          134,
          5
        ],
        [
          39,
          22
        ]
      ]
    },
    {
      "threshold": 0.8,
      "precision": 90.91,
      "recall": 32.79,
      "accuracy": 78.5,
      "flagRate": 11.0,
      "cm": [
        [
          137,
          2
        ],
        [
          41,
          20
        ]
      ]
    },
    {
      "threshold": 0.81,
      "precision": 90.48,
      "recall": 31.15,
      "accuracy": 78.0,
      "flagRate": 10.5,
      "cm": [
        [
          137,
          2
        ],
        [
          42,
          19
        ]
      ]
    },
    {
      "threshold": 0.82,
      "precision": 90.48,
      "recall": 31.15,
      "accuracy": 78.0,
      "flagRate": 10.5,
      "cm": [
        [
          137,
          2
        ],
        [
          42,
          19
        ]
      ]
    },
    {
      "threshold": 0.83,
      "precision": 90.48,
      "recall": 31.15,
      "accuracy": 78.0,
      "flagRate": 10.5,
      "cm": [
        [
          137,
          2
        ],
        [
          42,
          19
        ]
      ]
    },
    {
      "threshold": 0.84,
      "precision": 90.48,
      "recall": 31.15,
      "accuracy": 78.0,
      "flagRate": 10.5,
      "cm": [
        [
          137,
          2
        ],
        [
          42,
          19
        ]
      ]
    },
    {
      "threshold": 0.85,
      "precision": 89.47,
      "recall": 27.87,
      "accuracy": 77.0,
      "flagRate": 9.5,
      "cm": [
        [
          137,
          2
        ],
        [
          44,
          17
        ]
      ]
    },
    {
      "threshold": 0.86,
      "precision": 89.47,
      "recall": 27.87,
      "accuracy": 77.0,
      "flagRate": 9.5,
      "cm": [
        [
          137,
          2
        ],
        [
          44,
          17
        ]
      ]
    },
    {
      "threshold": 0.87,
      "precision": 89.47,
      "recall": 27.87,
      "accuracy": 77.0,
      "flagRate": 9.5,
      "cm": [
        [
          137,
          2
        ],
        [
          44,
          17
        ]
      ]
    },
    {
      "threshold": 0.88,
      "precision": 89.47,
      "recall": 27.87,
      "accuracy": 77.0,
      "flagRate": 9.5,
      "cm": [
        [
          137,
          2
        ],
        [
          44,
          17
        ]
      ]
    },
    {
      "threshold": 0.89,
      "precision": 89.47,
      "recall": 27.87,
      "accuracy": 77.0,
      "flagRate": 9.5,
      "cm": [
        [
          137,
          2
        ],
        [
          44,
          17
        ]
      ]
    },
    {
      "threshold": 0.9,
      "precision": 88.89,
      "recall": 26.23,
      "accuracy": 76.5,
      "flagRate": 9.0,
      "cm": [
        [
          137,
          2
        ],
        [
          45,
          16
        ]
      ]
    }
  ],
  "pipeline": [
    {
      "stage": "Missing values",
      "method": "SimpleImputer(mean) for 12 numeric columns; SimpleImputer(most_frequent) for 8 string columns including Loan_Approved (50 imputed as No)."
    },
    {
      "stage": "Encoding",
      "method": "LabelEncoder on Education_Level (Graduate=0, Not Graduate=1) and Loan_Approved (No=0, Yes=1); OneHotEncoder(sparse_output=False) on 6 categorical columns producing 34 features."
    },
    {
      "stage": "Split and scaling",
      "method": "train_test_split(test_size=0.2, random_state=42) -> 800 train / 200 test; StandardScaler fitted on X_train."
    },
    {
      "stage": "ID handling",
      "method": "Notebook retained Applicant_ID in X; browser inference pins it to the training imputer mean (501.22) for new applicants."
    },
    {
      "stage": "Classification",
      "method": "Exact LogisticRegression(C=1.0) sigmoid output compared against your approval threshold."
    }
  ],
  "connections": [
    {
      "item": "Notebook source",
      "source": "Loan_approval_data.ipynb (sklearn 1.9.1, pandas 3.0.6)"
    },
    {
      "item": "Training artifact",
      "source": "artifacts/loan_approval_model.joblib (rebuilt via train_model.py)"
    },
    {
      "item": "Training data",
      "source": "data/loan_approval_data.csv (1,000 rows: 950 raw + 50 imputed)"
    },
    {
      "item": "Browser scorer",
      "source": "Exact exported sklearn coef_, intercept_, scaler, and encoders inside js/data.js"
    }
  ]
};

  /* Real holdout precision, recall, accuracy, flag rate & confusion matrix from Logistic Regression */
  function estimateThresholdMetrics(threshold) {
    var curve = DATASET.thresholdCurve;
    var best = curve[0];
    var bestDist = Math.abs(threshold - best.threshold);
    for (var i = 1; i < curve.length; i++) {
      var dist = Math.abs(threshold - curve[i].threshold);
      if (dist < bestDist) {
        bestDist = dist;
        best = curve[i];
      }
    }
    return {
      threshold: best.threshold,
      precision: best.precision,
      recall: best.recall,
      accuracy: best.accuracy,
      flagRate: best.flagRate,
      cm: best.cm
    };
  }

  var ROUTES = [
    { key: 'home', label: 'Home', index: '00', showInNav: false, subtitle: 'Interactive frontispiece', meta: '3D Ledger Sheet', image: 'assets/loan-blocks.jpg' },
    { key: 'apply', label: 'Apply', index: '01', showInNav: true, subtitle: '18-field applicant form', meta: 'Live LR Model', image: 'assets/photo-application.jpg' },
    { key: 'history', label: 'History', index: '02', showInNav: true, subtitle: 'Saved browser estimates', meta: 'Local Storage', image: 'assets/photo-contract.jpg' },
    { key: 'overview', label: 'Overview', index: '03', showInNav: true, subtitle: '1,000 study records', meta: 'Holdout Summary', image: 'assets/loan-blocks.jpg' },
    { key: 'analytics', label: 'Analytics', index: '04', showInNav: true, subtitle: 'Outcome distributions', meta: 'Notebook Charts', image: 'assets/photo-calculator.jpg' },
    { key: 'model', label: 'Model', index: '05', showInNav: true, subtitle: 'Algorithm comparison', meta: 'Exact LR Weights', image: 'assets/photo-lending.jpg' },
    { key: 'threshold', label: 'Settings', index: '06', showInNav: true, subtitle: 'Threshold calibration', meta: 'Holdout Curve', image: 'assets/photo-calculator.jpg' }
  ];

  var CHAPTERS = [
    {
      id: 'personal',
      index: '01',
      shortLabel: 'Personal',
      title: 'Personal profile',
      description: 'Core demographic and education context matching the training schema.',
      fields: [
        ['Age', 'Applicant age', 40],
        ['Gender', 'Gender', ['Male', 'Female']],
        ['Marital', 'Marital status', ['Married', 'Single']],
        ['Dependents', 'Dependents', 1],
        ['Education', 'Education level', ['Graduate', 'Not Graduate']]
      ]
    },
    {
      id: 'financial',
      index: '02',
      shortLabel: 'Financial',
      title: 'Financial profile',
      description: 'Employment status, employer group, household income, and savings buffer.',
      fields: [
        ['Employment', 'Employment status', ['Salaried', 'Contract', 'Self-employed', 'Unemployed']],
        ['Employer', 'Employer category', ['Private', 'Government', 'MNC', 'Business', 'Unemployed']],
        ['Income', 'Monthly income ($)', 10853],
        ['CoIncome', 'Co-applicant income ($)', 5082],
        ['Savings', 'Savings ($)', 9940]
      ]
    },
    {
      id: 'credit',
      index: '03',
      shortLabel: 'Credit',
      title: 'Credit profile',
      description: 'Bureau credit standing, active credit obligations, and debt-to-income ratio.',
      fields: [
        ['Credit', 'Credit score', 676],
        ['Existing', 'Existing loans', 2],
        ['DTI', 'Debt-to-income ratio', 0.35]
      ]
    },
    {
      id: 'property',
      index: '04',
      shortLabel: 'Property',
      title: 'Property and collateral',
      description: 'Requested principal, repayment duration, asset backing, purpose, and area.',
      fields: [
        ['Amount', 'Loan amount ($)', 20523],
        ['Term', 'Term (months)', ['48', '12', '24', '36', '60', '72', '84']],
        ['Collateral', 'Collateral value ($)', 24803],
        ['Purpose', 'Loan purpose', ['Business', 'Car', 'Home', 'Education', 'Personal']],
        ['Area', 'Property area', ['Urban', 'Rural', 'Semiurban']]
      ]
    }
  ];

  function explainScore(d, threshold) {
    var det = scoreVectorDetails(d);
    var terms = scoreTerms(d).filter(function (t) { return t.key !== 'Intercept'; });
    var p = det.prob;
    var sortedPos = terms.filter(function (t) { return t.value > 0.01; }).sort(function (a, b) { return b.value - a.value; });
    var sortedNeg = terms.filter(function (t) { return t.value < -0.01; }).sort(function (a, b) { return a.value - b.value; });

    var gap = Math.round((p - threshold) * 100);
    var stance = p >= threshold
      ? 'The trained Logistic Regression estimate sits ' + Math.abs(gap) + ' percentage points above your ' + Math.round(threshold * 100) + '% threshold.'
      : 'The trained Logistic Regression estimate sits ' + Math.abs(gap) + ' percentage points below your ' + Math.round(threshold * 100) + '% threshold.';

    var drivers = [];
    if (sortedPos.length) {
      drivers.push('Strongest upward drivers: ' + sortedPos.slice(0, 2).map(function (t) {
        return t.label + ' (+' + t.value.toFixed(2) + ')';
      }).join(', ') + '.');
    }
    if (sortedNeg.length) {
      drivers.push('Strongest downward pressures: ' + sortedNeg.slice(0, 2).map(function (t) {
        return t.label + ' (' + t.value.toFixed(2) + ')';
      }).join(', ') + '.');
    }

    return {
      stance: stance,
      summary: drivers.join(' '),
      logit: det.z,
      topPositive: sortedPos.slice(0, 2),
      topNegative: sortedNeg.slice(0, 2)
    };
  }

  global.LoanIQData = {
    load: load,
    save: save,
    PIPELINE: PIPELINE,
    FIELDS: FIELDS,
    CHAPTERS: CHAPTERS,
    PRESETS: PRESETS,
    DATASET: DATASET,
    ROUTES: ROUTES,
    createDefaultData: createDefaultData,
    buildFeatureVector: buildFeatureVector,
    scoreVectorDetails: scoreVectorDetails,
    scoreTerms: scoreTerms,
    explainScore: explainScore,
    score: score,
    money: money,
    esc: esc,
    estimateThresholdMetrics: estimateThresholdMetrics
  };
})(window);
