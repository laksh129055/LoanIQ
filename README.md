<div align="center">
  <h1>LoanIQ</h1>
  <p><strong>Minimalist Loan Approval Estimator &amp; Trained Logistic Regression Interface</strong></p>
  <p>
    <a href="https://YOUR-VERCEL-URL.vercel.app">Live Demo (Vercel)</a>
    &middot;
    <a href="https://github.com/laksh129055/YOUR-REPO-NAME">Repository</a>
    &middot;
    <a href="#model-evaluation">Model Metrics</a>
    &middot;
    <a href="#run-locally">Run Locally</a>
  </p>
</div>

<hr />

<h2>Overview</h2>
<p>
  <strong>LoanIQ</strong> is a static, editorial-style web application connected directly to the
  <code>LogisticRegression</code> model trained on <code>loan_approval_data.csv</code>.
  All preprocessing steps (<code>SimpleImputer</code>, <code>LabelEncoder</code>,
  <code>OneHotEncoder</code>, <code>StandardScaler</code>) and the fitted model weights
  are exported directly into <code>js/data.js</code>, enabling instant client-side inference
  on Vercel with zero backend server, database, or cold starts.
</p>

<blockquote>
  <strong>Educational Disclaimer:</strong> LoanIQ produces predicted probabilities from a
  historical study dataset. Outputs are for educational demonstration only and do not
  represent actual loan offers, credit approvals, or financial advice.
</blockquote>

<h2>Key Features</h2>
<ul>
  <li><strong>Interactive 3D Application Folio:</strong> WebGL (Three.js r128) double-sided curling ledger sheet with live approval meter animation (900 ms).</li>
  <li><strong>Four-Chapter Application Form:</strong> 18 applicant inputs organized across <em>Personal</em>, <em>Financial</em>, <em>Credit</em>, and <em>Property &amp; Collateral</em> chapters with preset profiles.</li>
  <li><strong>Exact Model Inference:</strong> Live browser scoring reproducing <code>scikit-learn</code> <code>predict_proba</code> to machine precision (max absolute error: <code>1.110e-16</code> across 12 holdout test rows).</li>
  <li><strong>Explainability &amp; What-If Analysis:</strong> Signed log-odds factor breakdown on every estimate plus real-time credit score, DTI, and loan amount sliders on the result page.</li>
  <li><strong>Real Holdout Analytics:</strong> Applicant income distribution, approval rates by loan amount and credit score, DTI quartiles by outcome, and strongest correlations with <code>Loan_Approved</code>.</li>
  <li><strong>Threshold Calibration:</strong> Interactive slider using the real 81-point holdout curve (<code>0.10</code> to <code>0.90</code>) displaying live Accuracy, Precision, Recall, Approved %, and Confusion Matrix.</li>
  <li><strong>Workspace Tools:</strong> Searchable and sortable local history, side-by-side applicant comparison, print-ready PDF report export, Light/Dark/Auto theme switching, and keyboard shortcuts (<code>?</code>, <code>[</code>, <code>]</code>, <code>Alt+1..6</code>, <code>T</code>, <code>Esc</code>).</li>
</ul>

<h2>Dataset &amp; Preprocessing Pipeline</h2>
<table>
  <thead>
    <tr>
      <th>Stage</th>
      <th>Details</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Source Dataset</strong></td>
      <td><code>data/loan_approval_data.csv</code> (1,000 rows &times; 20 columns; 950 non-null and 50 missing per column)</td>
    </tr>
    <tr>
      <td><strong>Missing Values</strong></td>
      <td><code>SimpleImputer(strategy="mean")</code> on 12 numeric columns; <code>SimpleImputer(strategy="most_frequent")</code> on 8 string columns including <code>Loan_Approved</code> (50 missing targets imputed as <code>No</code>)</td>
    </tr>
    <tr>
      <td><strong>Class Balance</strong></td>
      <td>Imputed (n = 1,000): <strong>702 Rejected (70.2%)</strong> / <strong>298 Approved (29.8%)</strong><br />Raw non-null targets (n = 950): 652 No / 298 Yes</td>
    </tr>
    <tr>
      <td><strong>Encoding</strong></td>
      <td><code>LabelEncoder</code> on <code>Education_Level</code> (Graduate = 0, Not Graduate = 1) and <code>Loan_Approved</code> (No = 0, Yes = 1); <code>OneHotEncoder(sparse_output=False)</code> on 6 remaining categorical columns (<strong>34 encoded features</strong>)</td>
    </tr>
    <tr>
      <td><strong>Train / Test Split</strong></td>
      <td><code>train_test_split(test_size=0.2, random_state=42)</code> &rarr; 800 train / 200 test (139 No, 61 Yes)</td>
    </tr>
    <tr>
      <td><strong>Feature Scaling</strong></td>
      <td><code>StandardScaler()</code> fitted on <code>X_train</code> and applied to <code>X_test</code></td>
    </tr>
    <tr>
      <td><strong>ID Handling</strong></td>
      <td><code>Applicant_ID</code> was retained by the training notebook; browser inference pins it to the training imputer mean (<code>501.22</code>) for new applicants</td>
    </tr>
  </tbody>
</table>

<h2 id="model-evaluation">Model Evaluation (80/20 Holdout, n = 200)</h2>
<table>
  <thead>
    <tr>
      <th>Algorithm</th>
      <th align="right">Accuracy</th>
      <th align="right">Precision</th>
      <th align="right">Recall</th>
      <th align="right">F1 Score</th>
      <th align="right">ROC-AUC</th>
      <th>Confusion Matrix <code>[[TN, FP], [FN, TP]]</code></th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Logistic Regression</strong> (connected live)</td>
      <td align="right"><strong>87.0%</strong></td>
      <td align="right"><strong>78.7%</strong></td>
      <td align="right"><strong>78.7%</strong></td>
      <td align="right"><strong>78.7%</strong></td>
      <td align="right">90.7%</td>
      <td><code>[[126, 13], [13, 48]]</code></td>
    </tr>
    <tr>
      <td>K-Nearest Neighbours (<code>best k=9</code>)</td>
      <td align="right">72.5%</td>
      <td align="right">58.8%</td>
      <td align="right">32.8%</td>
      <td align="right">42.1%</td>
      <td align="right">80.3%</td>
      <td><code>[[125, 14], [41, 20]]</code></td>
    </tr>
    <tr>
      <td>Gaussian Naive Bayes</td>
      <td align="right">85.5%</td>
      <td align="right">77.6%</td>
      <td align="right">73.8%</td>
      <td align="right">75.6%</td>
      <td align="right"><strong>92.3%</strong></td>
      <td><code>[[126, 13], [16, 45]]</code></td>
    </tr>
  </tbody>
</table>
<p>
  <em>Note:</em> Gaussian Naive Bayes achieves the highest ROC-AUC (92.3%), while
  <strong>Logistic Regression</strong> leads Accuracy (87.0%), Precision (78.7%),
  Recall (78.7%), and F1 Score (78.7%) and powers live predictions in the UI.
</p>

<details>
  <summary><strong>Logistic Regression Baseline Preset Checks</strong></summary>
  <br />
  <table>
    <thead>
      <tr>
        <th>Preset</th>
        <th>Profile Summary</th>
        <th align="right">Predicted Probability</th>
        <th>Verdict (th = 0.50)</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><code>01</code> Dataset Mean</td>
        <td>Rounded training means and modes</td>
        <td align="right">17.50%</td>
        <td>Rejected</td>
      </tr>
      <tr>
        <td><code>02</code> Low Debt Ratio</td>
        <td>Higher credit score, lower DTI, MNC employer, stronger collateral</td>
        <td align="right">92.69%</td>
        <td>Approved</td>
      </tr>
      <tr>
        <td><code>03</code> Stretched Profile</td>
        <td>Lower credit score, larger loan amount, elevated DTI</td>
        <td align="right">0.28%</td>
        <td>Rejected</td>
      </tr>
    </tbody>
  </table>
</details>

<h2>Repository Structure</h2>
<pre><code>.
├── index.html                        # Entry point and app shell
├── css/
│   └── styles.css                    # Monochrome editorial design system and motion rules
├── js/
│   ├── data.js                       # Exported sklearn pipeline, weights, datasets, and scorer
│   ├── app.js                        # Routing, 4-chapter form, history, comparison, and controls
│   ├── charts.js                     # SVG bar, box-plot, correlation, and threshold charts
│   ├── sheet3d.js                    # Interactive Three.js 3D curling application folio
│   ├── carousel3d.js                 # Scroll-driven 3D editorial showcase
│   └── magazine.js                   # Diagonal full-screen 3D page-curl transitions
├── assets/                           # Local photography and background textures
├── data/
│   └── loan_approval_data.csv        # Training dataset (1,000 rows, 20 columns)
├── artifacts/
│   └── loan_approval_model.joblib    # Serialized scikit-learn pipeline and models
├── train_model.py                    # Reproducible training script matching the notebook
└── .gitignore                        # Ignores Python cache, venvs, and local DB files</code></pre>

<h2 id="run-locally">Run Locally</h2>
<p><strong>Frontend (no build step or dependencies required):</strong></p>
<pre><code>python -m http.server 4173</code></pre>
<p>Then open <code>http://localhost:4173</code> in your browser.</p>

<p><strong>Retrain the serialized Python artifact (optional):</strong></p>
<pre><code>pip install pandas scikit-learn joblib
python train_model.py</code></pre>

<h2>Privacy &amp; Browser Storage</h2>
<p>
  No user application inputs are transmitted to external servers and no tracking cookies
  are set. Saved estimates, threshold settings, and display theme preferences stay inside
  the visitor's browser via <code>localStorage</code> keys
  (<code>liq_hist</code>, <code>liq_th</code>, and <code>liq_theme</code>).
</p>

<h2>Tech Stack</h2>
<ul>
  <li><strong>Frontend:</strong> Vanilla HTML5, CSS3, JavaScript (ES5/ES6), Three.js r128 (WebGL), Google Fonts (<code>Newsreader</code>, <code>Archivo</code>, <code>Material Symbols Sharp</code>)</li>
  <li><strong>ML Pipeline:</strong> Python, pandas, scikit-learn (<code>LogisticRegression</code>, <code>KNeighborsClassifier</code>, <code>GaussianNB</code>, <code>StandardScaler</code>, <code>OneHotEncoder</code>, <code>LabelEncoder</code>, <code>SimpleImputer</code>), joblib</li>
  <li><strong>Hosting:</strong> Vercel (static deployment)</li>
</ul>

<hr />
<p align="center">
  Built by <strong>Laksh Kumar Soni</strong> (<a href="https://github.com/laksh129055">@laksh129055</a>)
</p>
