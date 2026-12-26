# LoanIQ — AI Loan Approval System (Streamlit)

A single Streamlit application that brings the seven supplied LoanIQ HTML screens into one connected workflow and serves the Logistic Regression model from the supplied Jupyter notebook and CSV dataset.

## Included features

- Landing page and sidebar navigation.
- Portfolio overview using actual labelled dataset totals and holdout model metrics.
- New application form containing all 18 model input features.
- Logistic Regression prediction with an approval-probability estimate and configurable threshold.
- Prediction result page with applicant details and a downloadable JSON report.
- Searchable prediction history stored in a local SQLite database, with CSV export.
- Analytics for income bands, loan-size bands, credit-score bands and debt-to-income ratio.
- About Model page comparing Logistic Regression, KNN and Gaussian Naive Bayes.
- Settings page for the prediction threshold and local model status.

The original HTML pages are retained in `reference_pages/`, and the original notebook is retained in `notebooks/`.

## Run locally

Use Python 3.10 or newer.

```bash
# 1. Open this project folder
cd LoanIQ_Streamlit_App

# 2. Create and activate a virtual environment (recommended)
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Start the website
streamlit run app.py
```

Streamlit will print a local URL (normally `http://localhost:8501`). Open it in your browser.

## Model retraining

The trained model and metrics are included under `artifacts/`. To retrain after changing the CSV:

```bash
python train_model.py --csv data/loan_approval_data.csv --output artifacts
```

Then restart Streamlit. The preprocessing steps are part of the saved scikit-learn pipeline, so the app does not need to recreate dummy columns or manually scale form inputs.

## Deploy on Streamlit Community Cloud

1. Extract this project and create a new GitHub repository.
2. Push the **contents** of `LoanIQ_Streamlit_App/` to the repository root (keep the `data/`, `artifacts/`, and `.streamlit/` folders).
3. Sign in to Streamlit Community Cloud and choose **Create app**.
4. Select the repository, branch, and `app.py` as the main file path.
5. Deploy. Streamlit installs the packages from `requirements.txt`.

Do not upload `.streamlit/secrets.toml` or private credentials to GitHub. This app does not need an API key or Flask/FastAPI endpoint because the model is loaded directly from `artifacts/loan_approval_model.joblib`.

## Important model and data notes

- The CSV contains 1,000 rows; 950 rows have a `Loan_Approved` label. The 50 rows without a target label are excluded from model training.
- `Applicant_ID` is excluded from the model because it is an identifier, not an applicant feature.
- The model uses 18 features: 11 numeric and 7 categorical.
- The form uses `Credit_Score`, as present in the dataset. The static HTML mockup mentions a binary `Credit History` field, but no such input column exists in this CSV.
- The training CSV's numeric ranges for monthly income, loan amount and term differ from the placeholder figures shown in the HTML mockups. The app form follows the CSV ranges and uses the same raw input units as the dataset; it does not convert the mockup's example values.
- The training pipeline imputes missing numeric values with the median, imputes missing categorical values with the most frequent category, scales numeric data, and one-hot encodes categorical data. These steps are fitted within the training split to avoid preprocessing leakage.
- Holdout metrics in `artifacts/model_metrics.json` are calculated on an 80/20 split with `random_state=42`. The saved Logistic Regression model is then refitted on all 950 labelled rows for app predictions.
- This is an educational ML project. It is not an official lending decision, should not be used as the sole basis for credit decisions, and does not replace lender-specific verification or regulatory requirements.

## Local storage

Prediction history is stored in `loan_history.db` (SQLite) and threshold settings in `app_settings.json`. These files are created automatically. Streamlit Community Cloud's local filesystem is not a durable database service; a redeploy or rebuild can reset local history. For multi-user or production use, connect a managed database and add authentication, access controls, audit logging and privacy safeguards before collecting real applicant data.
