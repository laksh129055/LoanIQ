<h1>LoanIQ — AI Loan Approval System</h1>
<p align="center">
  <strong>A Streamlit web application that demonstrates a machine-learning-based loan approval prediction workflow.</strong>
</p>

<p align="center">
  <a href="https://loaniq129055.streamlit.app/"><strong>🚀 Open the live LoanIQ application</strong></a>
  ·
  <a href="https://github.com/laksh129055/LoanIQ">GitHub repository</a>
</p>

<blockquote>
<p><strong>Educational-use notice:</strong> LoanIQ is a student project and an ML demonstration. A prediction marked “Approved” or “Rejected” is not an actual bank/NBFC decision, loan offer, sanction, or financial advice. Do not use it as the sole basis for real lending decisions.</p>
</blockquote>
<h2>Overview</h2>
<p>LoanIQ brings the supplied LoanIQ HTML page designs into one Streamlit application and integrates the Logistic Regression model trained from the supplied Jupyter notebook and CSV dataset.</p>
<p>Users can enter an applicant profile, run a prediction, review the result, view saved prediction history, and explore analytics based on the supplied dataset.</p>
<p><strong>LoanIQ is an end-to-end supervised machine-learning pipeline for binary classification of loan approval. It compares K-Nearest Neighbours (KNN), Logistic Regression, and Gaussian Naive Bayes, and includes Exploratory Data Analysis (EDA), feature engineering and preprocessing, and model evaluation using Accuracy, Precision, Recall, F1-score, and ROC-AUC. Logistic Regression is selected for the deployed prediction workflow.</strong></p>
<p><strong>Live demo:</strong> <a href="https://loaniq129055.streamlit.app/">https://loaniq129055.streamlit.app/</a></p>
<h2>Features</h2>
<ul>
<li><strong>Home and overview dashboard:</strong> summary metrics, model performance, and recent application activity.</li>
<li><strong>New loan application:</strong> personal, employment, financial, credit-score, loan-purpose, and property details.</li>
<li><strong>AI prediction:</strong> Logistic Regression classification with an estimated approval probability and configurable decision threshold.</li>
<li><strong>Prediction result:</strong> applicant summary and downloadable prediction report.</li>
<li><strong>Prediction history:</strong> searchable and filterable history with CSV export.</li>
<li><strong>Analytics:</strong> charts exploring approval patterns by income, loan amount, credit score, and debt-to-income ratio.</li>
<li><strong>About Model:</strong> comparison of Logistic Regression, K-Nearest Neighbours, and Gaussian Naive Bayes.</li>
<li><strong>Settings:</strong> adjust the classification threshold and view the loaded model status.</li>
</ul>
<h2>Machine-learning model</h2>
<p>The project compares three classification algorithms on the same 80/20 holdout split (<code>random_state=42</code>):</p>
<ol>
<li>Logistic Regression</li>
<li>K-Nearest Neighbours (with a grid search over <code>n_neighbors</code> values of 3, 5, 7, and 9)</li>
<li>Gaussian Naive Bayes</li>
</ol>
<p>Logistic Regression is selected for the deployed application. The final pipeline is fitted on all labelled rows and saved as <code>artifacts/loan_approval_model.joblib</code>.</p>
<h3>Holdout evaluation</h3>
<p>| Algorithm | Accuracy | Precision | Recall | F1-score | ROC-AUC |
|---|---:|---:|---:|---:|
| <strong>Logistic Regression</strong> | <strong>89.47%</strong> | <strong>87.27%</strong> | <strong>78.69%</strong> | <strong>82.76%</strong> | <strong>95.93%</strong> |
| K-Nearest Neighbours | 86.32% | 85.71% | 68.85% | 76.36% | 93.01% |
| Gaussian Naive Bayes | 85.79% | 86.96% | 65.57% | 74.77% | 95.07% |</p>
<p>These scores describe one holdout split of the supplied dataset only. F1-score is calculated as the harmonic mean of Precision and Recall. They are not a measure of real-world lending performance or a guarantee of prediction quality for new populations.</p>
<h3>Preprocessing</h3>
<p>Preprocessing is included inside the scikit-learn pipeline:</p>
<ul>
<li>Numeric missing values are imputed using the median.</li>
<li>Numeric features are standardised using <code>StandardScaler</code>.</li>
<li>Categorical missing values are imputed using the most frequent category.</li>
<li>Categorical features are one-hot encoded with unknown categories handled by the encoder.</li>
</ul>
<p><code>Applicant_ID</code> is excluded because it is an identifier. The original model's feature set includes the remaining 18 applicant fields, including <code>Gender</code> and <code>Marital_Status</code>.</p>
<h2>Dataset and input notes</h2>
<p>The supplied CSV contains 1,000 records. There are 950 rows with a <code>Loan_Approved</code> label; the other 50 rows have no approval label and are excluded from training. The labelled subset contains 298 approved and 652 rejected records.</p>
<p>The model uses these 18 input features:</p>
<ul>
<li><code>Applicant_Income</code></li>
<li><code>Coapplicant_Income</code></li>
<li><code>Employment_Status</code></li>
<li><code>Age</code></li>
<li><code>Marital_Status</code></li>
<li><code>Dependents</code></li>
<li><code>Credit_Score</code></li>
<li><code>Existing_Loans</code></li>
<li><code>DTI_Ratio</code></li>
<li><code>Savings</code></li>
<li><code>Collateral_Value</code></li>
<li><code>Loan_Amount</code></li>
<li><code>Loan_Term</code></li>
<li><code>Loan_Purpose</code></li>
<li><code>Property_Area</code></li>
<li><code>Education_Level</code></li>
<li><code>Gender</code></li>
<li><code>Employer_Category</code></li>
</ul>
<p>The current form follows the feature names and supported input ranges of the supplied training data. For example, it uses <code>Credit_Score</code>, not a binary <code>Credit_History</code> field.</p>
<p><strong>Important about geography and currency:</strong> This deployed version uses the original model and original input form. It has <strong>not</strong> been retrained on an India-specific loan dataset and does not implement the later India-focused form changes. The app currently displays <code>$</code> symbols for monetary fields, but the supplied CSV does not document a currency unit. Therefore, the values should be treated as the dataset's original units—not assumed to be USD or INR. The model has not been validated against Indian bank/NBFC lending outcomes, Indian CIBIL policies, or product-specific underwriting rules.</p>
<p>The form's numeric ranges are limited to the ranges represented in the training data. Predictions for inputs outside those ranges, or from populations and loan products not represented in the dataset, may be unreliable.</p>
<h2>Technology stack</h2>
<ul>
<li>Python</li>
<li>Streamlit</li>
<li>pandas and NumPy</li>
<li>scikit-learn</li>
<li>joblib</li>
<li>Plotly</li>
<li>SQLite for local prediction history</li>
</ul>
<h2>Project structure</h2>
<pre><code class="language-text">LoanIQ/
├── app.py                          # Streamlit application
├── train_model.py                  # Model comparison and training script
├── requirements.txt                # Python dependencies
├── run_windows.bat                 # Windows launcher
├── .gitignore
├── .streamlit/
│   └── config.toml                 # Streamlit configuration
├── artifacts/
│   ├── loan_approval_model.joblib  # Saved Logistic Regression pipeline
│   └── model_metrics.json          # Holdout evaluation results
├── data/
│   └── loan_approval_data.csv      # Supplied training dataset
├── notebooks/
│   └── Loan_approval_data.ipynb    # Original Jupyter notebook
└── reference_pages/                # Supplied HTML design references
</code></pre>
<p>The app creates <code>loan_history.db</code> and <code>app_settings.json</code> locally when required. These are runtime files and should not be committed to GitHub.</p>
<h2>Run locally</h2>
<p>Use Python 3.10 or newer.</p>
<h3>1. Clone the repository</h3>
<pre><code class="language-bash">git clone https://github.com/laksh129055/LoanIQ.git
cd LoanIQ
</code></pre>
<h3>2. Create and activate a virtual environment</h3>
<p><strong>Windows PowerShell:</strong></p>
<pre><code class="language-powershell">python -m venv .venv
.venv\Scripts\Activate.ps1
</code></pre>
<p><strong>macOS / Linux:</strong></p>
<pre><code class="language-bash">python3 -m venv .venv
source .venv/bin/activate
</code></pre>
<h3>3. Install dependencies</h3>
<pre><code class="language-bash">python -m pip install --upgrade pip
pip install -r requirements.txt
</code></pre>
<h3>4. Start the application</h3>
<pre><code class="language-bash">streamlit run app.py
</code></pre>
<p>Open the local URL printed by Streamlit (normally <a href="http://localhost:8501/">http://localhost:8501/</a>).</p>
<p>On Windows, you can also use <code>run_windows.bat</code> after installing the dependencies.</p>
<h2>Retrain the model</h2>
<p>The pre-trained model and evaluation metrics are already included, so retraining is not required to run the app.</p>
<p>To train the models again using the supplied CSV:</p>
<pre><code class="language-bash">python train_model.py --csv data/loan_approval_data.csv --output artifacts
</code></pre>
<p>This regenerates the model and metrics in <code>artifacts/</code>. Ensure any replacement dataset has the expected schema and correctly labelled <code>Loan_Approved</code> target.</p>
<h2>Deployment</h2>
<p>LoanIQ is deployed on <strong>Streamlit Community Cloud</strong>:</p>
<p><strong>Live application:</strong> <a href="https://loaniq129055.streamlit.app/">https://loaniq129055.streamlit.app/</a></p>
<p>To deploy or redeploy:</p>
<ol>
<li>Push the project files to the <code>main</code> branch of the GitHub repository.</li>
<li>Open <a href="https://share.streamlit.io/">https://share.streamlit.io/</a> and sign in.</li>
<li>Create an app and select <code>laksh129055/LoanIQ</code>.</li>
<li>Select branch <code>main</code>.</li>
<li>Set the main file path to <code>app.py</code>.</li>
<li>Deploy. Streamlit installs the packages from <code>requirements.txt</code>.</li>
</ol>
<p>Keep the <code>artifacts/</code>, <code>data/</code>, and <code>.streamlit/</code> folders in the repository. Do not upload <code>.venv</code>, credentials, API keys, private applicant records, or <code>.streamlit/secrets.toml</code>.</p>
<h2>Storage and privacy notes</h2>
<ul>
<li>Prediction history is stored in a local SQLite database (<code>loan_history.db</code>). Streamlit Community Cloud's local filesystem is not a durable database service; history may be lost after an app rebuild or environment replacement.</li>
<li>This prototype does not provide production authentication, role-based access, or a complete privacy/security framework.</li>
<li>Do not enter real applicants' Aadhaar, PAN, bank-account details, passwords, or other sensitive KYC information.</li>
<li>For multi-user or production use, add appropriate authentication, access controls, audit logging, privacy safeguards, and managed persistent storage.</li>
</ul>
<h2>Disclaimer</h2>
<p>LoanIQ is an educational machine-learning project for demonstration and experimentation. Its output reflects a classifier trained on the supplied dataset labels. It is not an offer, sanction, rejection, or commitment by any lender. Actual loan eligibility depends on the lender's current product terms, verification process, policies, and complete applicant assessment.</p>
<hr />
<p>Built with Python, Streamlit, scikit-learn, pandas, NumPy, Plotly, SQLite, and GitHub.</p>
