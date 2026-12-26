from __future__ import annotations

import json
import sqlite3
import uuid
from datetime import datetime
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import streamlit as st

BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "data" / "loan_approval_data.csv"
ARTIFACT_DIR = BASE_DIR / "artifacts"
MODEL_PATH = ARTIFACT_DIR / "loan_approval_model.joblib"
METRICS_PATH = ARTIFACT_DIR / "model_metrics.json"
DB_PATH = BASE_DIR / "loan_history.db"
SETTINGS_PATH = BASE_DIR / "app_settings.json"

PAGES = [
    "Home",
    "Overview",
    "New Application",
    "Prediction History",
    "Analytics",
    "Prediction Result",
    "About Model",
    "Settings",
]

st.set_page_config(
    page_title="LoanIQ | AI Underwriting",
    page_icon="💠",
    layout="wide",
    initial_sidebar_state="expanded",
)

# Apply pending navigation before the radio widget is created.
if "next_page" in st.session_state:
    st.session_state["nav_page"] = st.session_state.pop("next_page")
if "nav_page" not in st.session_state:
    st.session_state["nav_page"] = "Home"
if "latest_result" not in st.session_state:
    st.session_state["latest_result"] = None

CUSTOM_CSS = """
<style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
:root { --navy:#101B35; --blue:#4169E1; --muted:#68748A; --canvas:#F4F7FC; }
html, body, [class*="css"] { font-family: 'Inter', sans-serif; }
[data-testid="stAppViewContainer"] { background:var(--canvas); }
[data-testid="stHeader"] { background:transparent; }
[data-testid="stSidebar"] { background:var(--navy); border-right:1px solid rgba(255,255,255,.08); }
[data-testid="stSidebar"] [data-testid="stMarkdownContainer"] p,
[data-testid="stSidebar"] [data-testid="stMarkdownContainer"] span,
[data-testid="stSidebar"] label { color:#DCE5F7 !important; }
[data-testid="stSidebar"] [data-testid="stRadio"] > label { color:#93A6C8 !important; font-size:.72rem; text-transform:uppercase; letter-spacing:.12em; font-weight:700; }
[data-testid="stSidebar"] [role="radiogroup"] label { border-radius:10px; padding:7px 10px; margin:2px 0; }
[data-testid="stSidebar"] [role="radiogroup"] label:hover { background:rgba(255,255,255,.08); }
[data-testid="stSidebar"] [data-testid="stMarkdownContainer"] a { color:#BFD0FF !important; }
.block-container { padding-top:2rem; padding-bottom:3rem; max-width:1440px; }
h1,h2,h3 { color:var(--navy); letter-spacing:-.035em; }
.hero-panel { background:linear-gradient(125deg,#101B35 0%,#1C3260 55%,#4169E1 130%); padding:2.4rem 2.5rem; border-radius:24px; color:white; box-shadow:0 16px 40px rgba(16,27,53,.16); }
.hero-panel h1 { color:#fff; font-size:clamp(2rem,4vw,3.4rem); line-height:1.08; margin:.35rem 0 1rem 0; }
.hero-panel p { color:#DCE5F7; max-width:680px; font-size:1.02rem; line-height:1.7; }
.eyebrow { text-transform:uppercase; letter-spacing:.16em; color:#AFC2FF; font-size:.73rem; font-weight:800; }
.section-kicker { color:var(--blue); font-size:.75rem; text-transform:uppercase; letter-spacing:.13em; font-weight:800; margin-bottom:.35rem; }
.page-subtitle { color:var(--muted); margin-top:-.45rem; margin-bottom:1.25rem; }
.panel { background:#fff; border:1px solid #E4EAF4; border-radius:18px; padding:1.15rem 1.25rem; box-shadow:0 7px 24px rgba(23,43,77,.035); }
.panel h3 { margin-top:0; }
.mini-label { color:#718098; font-size:.73rem; text-transform:uppercase; letter-spacing:.11em; font-weight:700; }
.big-value { color:var(--navy); font-size:1.75rem; font-weight:800; letter-spacing:-.04em; }
.muted { color:var(--muted); }
.status-approved { display:inline-block; background:#E7F8EF; color:#16824C; border:1px solid #BCE9CF; padding:.35rem .7rem; border-radius:999px; font-weight:800; font-size:.8rem; }
.status-rejected { display:inline-block; background:#FFF2E8; color:#B75A21; border:1px solid #F7D4BE; padding:.35rem .7rem; border-radius:999px; font-weight:800; font-size:.8rem; }
.notice { background:#EEF3FF; border:1px solid #D7E1FF; border-radius:14px; padding:.9rem 1rem; color:#30436B; }
[data-testid="stMetric"] { background:#fff; border:1px solid #E4EAF4; padding:1rem 1.1rem; border-radius:16px; box-shadow:0 7px 24px rgba(23,43,77,.035); }
[data-testid="stMetricLabel"] { color:#718098; }
.stButton > button, .stDownloadButton > button { border-radius:11px; min-height:2.65rem; font-weight:700; }
.stButton > button[kind="primary"] { background:var(--blue); border-color:var(--blue); }
.stButton > button[kind="primary"]:hover { background:#3154C6; border-color:#3154C6; }
[data-testid="stForm"] { background:transparent; border:0; padding:0; }
[data-testid="stVerticalBlockBorderWrapper"] { border-color:#E4EAF4 !important; border-radius:16px !important; }
[data-testid="stDataFrame"] { border:1px solid #E4EAF4; border-radius:14px; overflow:hidden; }
hr { border-color:#E4EAF4; }
footer { visibility:hidden; }
@media (max-width: 700px) { .block-container {padding:1rem .8rem 2rem .8rem;} .hero-panel {padding:1.5rem;} }
</style>
"""
st.markdown(CUSTOM_CSS, unsafe_allow_html=True)


def navigate(page: str) -> None:
    st.session_state["nav_page"] = page


def set_next_page(page: str) -> None:
    st.session_state["next_page"] = page
    st.rerun()


def load_settings() -> dict[str, Any]:
    if SETTINGS_PATH.exists():
        try:
            saved = json.loads(SETTINGS_PATH.read_text(encoding="utf-8"))
            return {"approval_threshold": float(saved.get("approval_threshold", 0.5))}
        except (ValueError, OSError, TypeError):
            pass
    return {"approval_threshold": 0.5}


def save_settings(settings: dict[str, Any]) -> None:
    SETTINGS_PATH.write_text(json.dumps(settings, indent=2), encoding="utf-8")


@st.cache_resource(show_spinner="Loading the trained Logistic Regression model…")
def load_model_bundle() -> dict[str, Any]:
    if not MODEL_PATH.exists() or not METRICS_PATH.exists():
        from train_model import train_and_save

        train_and_save(DATA_PATH, ARTIFACT_DIR)
    return joblib.load(MODEL_PATH)


@st.cache_data(show_spinner=False)
def load_training_data() -> tuple[pd.DataFrame, pd.DataFrame]:
    if not DATA_PATH.exists():
        raise FileNotFoundError(
            f"Training data not found at {DATA_PATH}. Place loan_approval_data.csv in the data/ folder."
        )
    raw = pd.read_csv(DATA_PATH)
    labelled = raw.dropna(subset=["Loan_Approved"]).copy()
    labelled["Loan_Approved"] = (
        labelled["Loan_Approved"].astype(str).str.strip().str.title()
    )
    labelled = labelled[labelled["Loan_Approved"].isin(["Yes", "No"])].copy()
    return raw, labelled


def read_model_metrics() -> dict[str, Any]:
    return json.loads(METRICS_PATH.read_text(encoding="utf-8"))


def initialise_database() -> None:
    with sqlite3.connect(DB_PATH) as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS predictions (
                application_id TEXT PRIMARY KEY,
                submitted_at TEXT NOT NULL,
                applicant_income REAL NOT NULL,
                loan_amount REAL NOT NULL,
                prediction TEXT NOT NULL,
                approval_probability REAL NOT NULL,
                threshold REAL NOT NULL,
                payload_json TEXT NOT NULL
            )
            """
        )
        connection.commit()


def insert_prediction(result: dict[str, Any]) -> None:
    with sqlite3.connect(DB_PATH) as connection:
        connection.execute(
            """
            INSERT INTO predictions (
                application_id, submitted_at, applicant_income, loan_amount,
                prediction, approval_probability, threshold, payload_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                result["application_id"],
                result["submitted_at"],
                float(result["payload"]["Applicant_Income"]),
                float(result["payload"]["Loan_Amount"]),
                result["prediction"],
                float(result["approval_probability"]),
                float(result["threshold"]),
                json.dumps(result["payload"]),
            ),
        )
        connection.commit()


def fetch_history() -> pd.DataFrame:
    with sqlite3.connect(DB_PATH) as connection:
        history = pd.read_sql_query(
            "SELECT * FROM predictions ORDER BY submitted_at DESC", connection
        )
    return history


def fetch_prediction(application_id: str) -> dict[str, Any] | None:
    with sqlite3.connect(DB_PATH) as connection:
        row = connection.execute(
            "SELECT application_id, submitted_at, prediction, approval_probability, threshold, payload_json "
            "FROM predictions WHERE application_id = ?",
            (application_id,),
        ).fetchone()
    if row is None:
        return None
    return {
        "application_id": row[0],
        "submitted_at": row[1],
        "prediction": row[2],
        "approval_probability": float(row[3]),
        "threshold": float(row[4]),
        "payload": json.loads(row[5]),
    }


def build_prediction(payload: dict[str, Any], bundle: dict[str, Any], threshold: float) -> dict[str, Any]:
    input_frame = pd.DataFrame([payload], columns=bundle["feature_columns"])
    probability = float(bundle["pipeline"].predict_proba(input_frame)[0, 1])
    prediction = "Approved" if probability >= threshold else "Rejected"
    submitted_at = datetime.now().astimezone().isoformat(timespec="seconds")
    application_id = f"LNQ-{datetime.now().strftime('%y%m%d')}-{uuid.uuid4().hex[:4].upper()}"
    return {
        "application_id": application_id,
        "submitted_at": submitted_at,
        "prediction": prediction,
        "approval_probability": probability,
        "threshold": float(threshold),
        "payload": payload,
    }


def page_header(title: str, subtitle: str, kicker: str = "LOANIQ WORKSPACE") -> None:
    st.markdown(f'<div class="section-kicker">{kicker}</div>', unsafe_allow_html=True)
    st.title(title)
    st.markdown(f'<div class="page-subtitle">{subtitle}</div>', unsafe_allow_html=True)


def metric_card(label: str, value: str, caption: str = "") -> None:
    st.markdown(
        f'<div class="panel"><div class="mini-label">{label}</div>'
        f'<div class="big-value">{value}</div><div class="muted">{caption}</div></div>',
        unsafe_allow_html=True,
    )


def render_footer() -> None:
    st.markdown("---")
    st.caption(
        "LoanIQ is an educational machine-learning demonstration. Its output is not a loan offer, "
        "credit decision, or substitute for a regulated lender's underwriting process."
    )


def render_home(metrics: dict[str, Any]) -> None:
    st.markdown(
        """
        <div class="hero-panel">
          <div class="eyebrow">✦ LOANIQ · EDUCATIONAL ML UNDERWRITING</div>
          <h1>Smarter loan insights,<br/>powered by machine learning.</h1>
          <p>Evaluate an applicant profile with your trained Logistic Regression pipeline, review an
          approval estimate, and explore patterns in the supplied loan dataset — all in one connected workspace.</p>
        </div>
        """,
        unsafe_allow_html=True,
    )
    st.write("")
    cta1, cta2, cta3 = st.columns([1.1, 1, 1.8])
    with cta1:
        st.button("＋  Check loan eligibility", type="primary", use_container_width=True, on_click=navigate, args=("New Application",))
    with cta2:
        st.button("Explore dashboard  →", use_container_width=True, on_click=navigate, args=("Overview",))
    with cta3:
        st.markdown(
            '<div class="notice">✓ <b>Model connected:</b> Logistic Regression · '
            f'{metrics["dataset"]["labelled_rows_used"]:,} labelled training records</div>',
            unsafe_allow_html=True,
        )

    st.write("")
    st.markdown("### Built for a clear underwriting workflow")
    feature_cols = st.columns(4)
    features = [
        ("◈", "AI-powered prediction", "A saved scikit-learn pipeline performs preprocessing and inference."),
        ("⚡", "Instant assessment", "Submit an applicant profile and get a probability estimate."),
        ("▥", "Data-driven analytics", "Explore approval patterns across income, loan size and credit score."),
        ("⌁", "Connected workspace", "Dashboard, results and application history share one data store."),
    ]
    for col, (symbol, title, description) in zip(feature_cols, features):
        with col:
            st.markdown(
                f'<div class="panel" style="height:190px"><div style="font-size:1.5rem;color:#4169E1">{symbol}</div>'
                f'<h3 style="font-size:1.02rem;margin:.65rem 0 .35rem">{title}</h3>'
                f'<div class="muted" style="font-size:.88rem;line-height:1.55">{description}</div></div>',
                unsafe_allow_html=True,
            )

    st.write("")
    st.markdown("### How it works")
    steps = st.columns(3)
    how = [
        ("01", "Enter applicant profile", "Add personal, financial, employment and loan details."),
        ("02", "Run model inference", "The saved pipeline imputes, scales and encodes the input automatically."),
        ("03", "Review the assessment", "Inspect the result, probability estimate and saved application record."),
    ]
    for col, (number, title, desc) in zip(steps, how):
        with col:
            st.markdown(
                f'<div class="panel"><div class="section-kicker">STEP {number}</div>'
                f'<h3 style="font-size:1.05rem">{title}</h3><div class="muted">{desc}</div></div>',
                unsafe_allow_html=True,
            )
    render_footer()


def render_overview(labelled: pd.DataFrame, metrics: dict[str, Any]) -> None:
    page_header("Overview", "Training-data metrics, model performance and your latest application activity.")
    dataset = metrics["dataset"]
    history = fetch_history()
    total = int(dataset["labelled_rows_used"])
    approved = int(dataset["approved_rows"])
    rejected = int(dataset["rejected_rows"])
    rate = approved / total if total else 0

    k1, k2, k3, k4 = st.columns(4)
    k1.metric("Labelled training records", f"{total:,}", "50 unlabelled rows excluded" if dataset.get("rows_without_approval_label_excluded", 0) else "")
    k2.metric("Approved in dataset", f"{approved:,}", f"{rate:.1%} of labelled records")
    k3.metric("Rejected in dataset", f"{rejected:,}", f"{(1-rate):.1%} of labelled records")
    k4.metric("Your saved predictions", f"{len(history):,}", "Stored in local SQLite history")

    st.write("")
    left, right = st.columns([1.2, 1])
    with left:
        st.markdown("#### Approval vs. rejection")
        fig = px.pie(
            names=["Approved", "Rejected"],
            values=[approved, rejected],
            hole=0.68,
            color=["Approved", "Rejected"],
            color_discrete_map={"Approved": "#4169E1", "Rejected": "#A8B4C7"},
        )
        fig.update_layout(
            height=310,
            margin=dict(l=10, r=10, t=15, b=10),
            legend=dict(orientation="h", y=-0.1),
            annotations=[dict(text=f"{rate:.1%}<br><sup>approved</sup>", x=0.5, y=0.5, showarrow=False, font_size=18)],
        )
        st.plotly_chart(fig, use_container_width=True)
    with right:
        st.markdown("#### Holdout model performance")
        lr_metrics = metrics["comparison"]["Logistic Regression"]
        perf = pd.DataFrame(
            {
                "Metric": ["Accuracy", "Precision", "Recall", "ROC-AUC"],
                "Score": [lr_metrics["accuracy"], lr_metrics["precision"], lr_metrics["recall"], lr_metrics["roc_auc"]],
            }
        )
        fig2 = px.bar(perf, x="Score", y="Metric", orientation="h", text=perf["Score"].map(lambda x: f"{x:.1%}"), range_x=[0, 1])
        fig2.update_traces(marker_color="#4169E1", textposition="outside", cliponaxis=False)
        fig2.update_layout(height=310, margin=dict(l=10, r=38, t=15, b=10), xaxis_tickformat=".0%")
        st.plotly_chart(fig2, use_container_width=True)

    st.markdown("#### Recent applications")
    if history.empty:
        st.info("No applications have been evaluated yet. Submit a new application to populate this section.")
    else:
        view = history.head(5).copy()
        view["submitted_at"] = pd.to_datetime(view["submitted_at"]).dt.strftime("%d %b %Y, %I:%M %p")
        view["approval_probability"] = (view["approval_probability"] * 100).round(1).astype(str) + "%"
        view = view.rename(
            columns={
                "application_id": "Application ID",
                "submitted_at": "Submitted",
                "applicant_income": "Applicant income",
                "loan_amount": "Loan amount",
                "prediction": "Model outcome",
                "approval_probability": "Approval probability",
            }
        )
        st.dataframe(view[["Application ID", "Applicant income", "Loan amount", "Model outcome", "Approval probability", "Submitted"]], hide_index=True, use_container_width=True)
        st.button("View all history →", on_click=navigate, args=("Prediction History",))
    render_footer()


def render_application(bundle: dict[str, Any], threshold: float) -> None:
    page_header("New Loan Application", "Complete the applicant profile and submit it to the trained Logistic Regression model.")
    st.markdown(
        '<div class="notice">ℹ <b>Input guidance:</b> Use values in the same units and ranges as the supplied '
        'training CSV. The model was trained with Credit_Score (not a Credit_History yes/no field).</div>',
        unsafe_allow_html=True,
    )
    feature_columns = bundle["feature_columns"]
    with st.form("loan_application", clear_on_submit=False):
        st.markdown("#### 01 · Personal information")
        p1, p2, p3 = st.columns(3)
        with p1:
            age = st.number_input("Applicant age", min_value=21, max_value=59, value=40, step=1)
            gender = st.selectbox("Gender", ["Female", "Male"], index=1)
        with p2:
            marital_status = st.selectbox("Marital status", ["Single", "Married"], index=1)
            dependents = st.number_input("Number of dependents", min_value=0, max_value=3, value=1, step=1)
        with p3:
            education_level = st.selectbox("Education level", ["Graduate", "Not Graduate"], index=0)
            employment_status = st.selectbox("Employment status", ["Salaried", "Self-employed", "Contract", "Unemployed"])

        st.markdown("---")
        st.markdown("#### 02 · Financial information")
        f1, f2, f3 = st.columns(3)
        with f1:
            applicant_income = st.number_input("Applicant monthly income ($)", min_value=2009.0, max_value=19988.0, value=10453.0, step=100.0)
            coapplicant_income = st.number_input("Co-applicant monthly income ($)", min_value=0.0, max_value=9996.0, value=3000.0, step=100.0)
            savings = st.number_input("Savings ($)", min_value=73.0, max_value=19996.0, value=9910.0, step=100.0)
        with f2:
            credit_score = st.number_input("Credit score", min_value=550, max_value=799, value=677, step=1)
            existing_loans = st.number_input("Existing loans", min_value=0, max_value=4, value=2, step=1)
            dti_ratio = st.number_input("Debt-to-income ratio", min_value=0.10, max_value=0.60, value=0.34, step=0.01, format="%.2f", help="Enter a ratio such as 0.34 for 34%.")
        with f3:
            employer_category = st.selectbox("Employer category", ["Private", "Government", "Unemployed", "MNC", "Business"])
            loan_purpose = st.selectbox("Loan purpose", ["Personal", "Car", "Business", "Home", "Education"])
            property_area = st.selectbox("Property area", ["Urban", "Semiurban", "Rural"])

        st.markdown("---")
        st.markdown("#### 03 · Loan and property details")
        l1, l2, l3 = st.columns(3)
        with l1:
            loan_amount = st.number_input("Requested loan amount ($)", min_value=1015.0, max_value=39995.0, value=21282.0, step=250.0)
        with l2:
            loan_term = st.selectbox("Loan term (months)", [12, 24, 36, 48, 60, 72, 84], index=3)
        with l3:
            collateral_value = st.number_input("Collateral value ($)", min_value=36.0, max_value=49954.0, value=24059.0, step=250.0)

        st.markdown("---")
        st.caption(f"Model threshold currently set to {threshold:.0%}. Values outside the training-data ranges may not produce reliable estimates.")
        submitted = st.form_submit_button("Run AI eligibility assessment  →", type="primary", use_container_width=True)

    if submitted:
        payload: dict[str, Any] = {
            "Applicant_Income": float(applicant_income),
            "Coapplicant_Income": float(coapplicant_income),
            "Employment_Status": employment_status,
            "Age": float(age),
            "Marital_Status": marital_status,
            "Dependents": float(dependents),
            "Credit_Score": float(credit_score),
            "Existing_Loans": float(existing_loans),
            "DTI_Ratio": float(dti_ratio),
            "Savings": float(savings),
            "Collateral_Value": float(collateral_value),
            "Loan_Amount": float(loan_amount),
            "Loan_Term": float(loan_term),
            "Loan_Purpose": loan_purpose,
            "Property_Area": property_area,
            "Education_Level": education_level,
            "Gender": gender,
            "Employer_Category": employer_category,
        }
        # Guard against an unexpected feature mismatch before calling sklearn.
        missing = [column for column in feature_columns if column not in payload]
        extra = [column for column in payload if column not in feature_columns]
        if missing or extra:
            st.error(f"Input fields do not match the model. Missing: {missing}; extra: {extra}")
        else:
            result = build_prediction(payload, bundle, threshold)
            insert_prediction(result)
            st.session_state["latest_result"] = result
            set_next_page("Prediction Result")

    render_footer()


def render_result(result: dict[str, Any] | None) -> None:
    page_header("Prediction Result", "Machine-learning eligibility assessment and applicant summary.")
    if not result:
        st.info("There is no recent prediction to display. Submit a new application first or open a saved result from Prediction History.")
        st.button("＋ New application", type="primary", on_click=navigate, args=("New Application",))
        return

    approved = result["prediction"] == "Approved"
    status_class = "status-approved" if approved else "status-rejected"
    st.markdown(
        f'<div class="panel"><div class="mini-label">APPLICATION {result["application_id"]}</div>'
        f'<div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:.65rem 0">'
        f'<span class="{status_class}">{result["prediction"].upper()}</span>'
        f'<span class="muted">Evaluated {pd.to_datetime(result["submitted_at"]).strftime("%d %b %Y at %I:%M %p")}</span></div>'
        f'<div style="font-size:1.55rem;font-weight:800;color:#101B35">Model assessment: {result["prediction"]}</div>'
        f'<div class="muted">Threshold applied: {result["threshold"]:.0%}</div></div>',
        unsafe_allow_html=True,
    )
    st.write("")
    a, b, c = st.columns(3)
    a.metric("Estimated approval probability", f"{result['approval_probability']:.1%}")
    b.metric("Decision threshold", f"{result['threshold']:.0%}")
    c.metric("Applicant monthly income", f"${result['payload']['Applicant_Income']:,.0f}")
    st.markdown(
        '<div class="notice">⚠ <b>Educational ML prediction only.</b> This output is not an official bank lending '
        'decision, loan approval, or financial recommendation. A real lender must perform independent checks.</div>',
        unsafe_allow_html=True,
    )

    personal, financial = st.columns(2)
    payload = result["payload"]
    with personal:
        st.markdown("#### Applicant summary")
        st.markdown(
            f"**Gender:** {payload['Gender']}  \n"
            f"**Marital status:** {payload['Marital_Status']}  \n"
            f"**Dependents:** {payload['Dependents']:.0f}  \n"
            f"**Education:** {payload['Education_Level']}  \n"
            f"**Employment:** {payload['Employment_Status']}  \n"
            f"**Employer category:** {payload['Employer_Category']}  \n"
            f"**Property area:** {payload['Property_Area']}"
        )
    with financial:
        st.markdown("#### Financial and loan details")
        st.markdown(
            f"**Applicant income:** ${payload['Applicant_Income']:,.0f} / month  \n"
            f"**Co-applicant income:** ${payload['Coapplicant_Income']:,.0f} / month  \n"
            f"**Requested loan:** ${payload['Loan_Amount']:,.0f}  \n"
            f"**Loan term:** {payload['Loan_Term']:.0f} months  \n"
            f"**Credit score:** {payload['Credit_Score']:.0f}  \n"
            f"**DTI ratio:** {payload['DTI_Ratio']:.0%}  \n"
            f"**Savings:** ${payload['Savings']:,.0f}  \n"
            f"**Collateral value:** ${payload['Collateral_Value']:,.0f}"
        )

    report = {
        "application_id": result["application_id"],
        "submitted_at": result["submitted_at"],
        "model": "Logistic Regression",
        "prediction": result["prediction"],
        "estimated_approval_probability": result["approval_probability"],
        "decision_threshold": result["threshold"],
        "educational_notice": "Not an official bank lending decision.",
        "applicant_inputs": payload,
    }
    st.download_button(
        "↓ Download prediction report (JSON)",
        data=json.dumps(report, indent=2),
        file_name=f"{result['application_id']}_report.json",
        mime="application/json",
    )
    x, y = st.columns([1, 1])
    with x:
        st.button("＋ New application", type="primary", use_container_width=True, on_click=navigate, args=("New Application",))
    with y:
        st.button("View prediction history", use_container_width=True, on_click=navigate, args=("Prediction History",))
    render_footer()


def render_history() -> None:
    page_header("Prediction History", "Search, filter and review loan evaluations submitted through this app.")
    history = fetch_history()
    if history.empty:
        st.info("Your prediction history is empty. Submitted applications will appear here.")
        st.button("＋ Create first application", type="primary", on_click=navigate, args=("New Application",))
        render_footer()
        return

    controls = st.columns([1.2, 1.2, 2, 1])
    with controls[0]:
        status_filter = st.selectbox("Outcome", ["All", "Approved", "Rejected"])
    with controls[1]:
        order = st.selectbox("Sort by", ["Newest first", "Oldest first"])
    with controls[2]:
        search = st.text_input("Search application ID", placeholder="e.g. LNQ-...")
    with controls[3]:
        st.write("")
        st.button("＋ New", type="primary", use_container_width=True, on_click=navigate, args=("New Application",))

    filtered = history.copy()
    if status_filter != "All":
        filtered = filtered[filtered["prediction"] == status_filter]
    if search.strip():
        filtered = filtered[filtered["application_id"].str.contains(search.strip(), case=False, na=False)]
    if order == "Oldest first":
        filtered = filtered.sort_values("submitted_at", ascending=True)

    st.caption(f"Showing {len(filtered)} of {len(history)} saved evaluations")
    if filtered.empty:
        st.warning("No records match these filters.")
    else:
        display = filtered.copy()
        display["submitted_at"] = pd.to_datetime(display["submitted_at"]).dt.strftime("%d %b %Y, %I:%M %p")
        display["approval_probability"] = (display["approval_probability"] * 100).round(1).astype(str) + "%"
        display = display.rename(
            columns={
                "application_id": "Application ID",
                "applicant_income": "Applicant income",
                "loan_amount": "Loan amount",
                "prediction": "Prediction status",
                "approval_probability": "Approval probability",
                "submitted_at": "Submission date",
            }
        )
        st.dataframe(
            display[["Application ID", "Applicant income", "Loan amount", "Prediction status", "Approval probability", "Submission date"]],
            hide_index=True,
            use_container_width=True,
            column_config={
                "Applicant income": st.column_config.NumberColumn(format="$%.0f"),
                "Loan amount": st.column_config.NumberColumn(format="$%.0f"),
            },
        )
        st.download_button(
            "↓ Export filtered history (CSV)",
            data=filtered.drop(columns=["payload_json"]).to_csv(index=False),
            file_name="loaniq_prediction_history.csv",
            mime="text/csv",
        )

        st.markdown("#### View a saved application")
        selected_id = st.selectbox("Application ID", filtered["application_id"].tolist())
        if st.button("Open prediction result", type="primary"):
            st.session_state["latest_result"] = fetch_prediction(selected_id)
            set_next_page("Prediction Result")

    with st.expander("Clear prediction history"):
        st.warning("This deletes all locally saved prediction records. It does not change the trained model or source dataset.")
        confirm = st.checkbox("I understand that this action cannot be undone.", key="confirm_clear_history")
        if st.button("Clear all history", disabled=not confirm):
            with sqlite3.connect(DB_PATH) as connection:
                connection.execute("DELETE FROM predictions")
                connection.commit()
            st.session_state["latest_result"] = None
            st.success("Prediction history cleared.")
            st.rerun()
    render_footer()


def render_analytics(labelled: pd.DataFrame, metrics: dict[str, Any]) -> None:
    page_header("Analytics", "Explore how applicant income, requested loan size and credit score relate to historical approvals.")
    data = labelled.copy()
    data["Approved"] = (data["Loan_Approved"] == "Yes").astype(int)
    st.markdown('<div class="notice">These charts use the labelled rows from your supplied CSV, not the HTML mockup demo counts.</div>', unsafe_allow_html=True)
    st.write("")

    income_bins = [0, 5000, 10000, 15000, np.inf]
    income_labels = ["Under $5k", "$5k–10k", "$10k–15k", "$15k+"]
    data["Income band"] = pd.cut(data["Applicant_Income"], bins=income_bins, labels=income_labels, right=False)
    income_summary = data.groupby("Income band", observed=False).agg(
        Applications=("Approved", "size"),
        Approval_rate=("Approved", "mean"),
    ).reset_index()

    loan_bins = [0, 10000, 20000, 30000, 40000, np.inf]
    loan_labels = ["Under $10k", "$10k–20k", "$20k–30k", "$30k–40k", "$40k+"]
    data["Loan band"] = pd.cut(data["Loan_Amount"], bins=loan_bins, labels=loan_labels, right=False)
    loan_summary = data.groupby("Loan band", observed=False).agg(
        Applications=("Approved", "size"),
        Approval_rate=("Approved", "mean"),
    ).reset_index()

    credit_bins = [0, 600, 650, 700, 750, np.inf]
    credit_labels = ["Under 600", "600–649", "650–699", "700–749", "750+"]
    data["Credit score band"] = pd.cut(data["Credit_Score"], bins=credit_bins, labels=credit_labels, right=False)
    credit_summary = data.groupby("Credit score band", observed=False).agg(
        Applications=("Approved", "size"),
        Approval_rate=("Approved", "mean"),
    ).reset_index()

    col1, col2 = st.columns(2)
    with col1:
        st.markdown("#### Income distribution")
        fig = px.bar(income_summary, x="Income band", y="Applications", color="Approval_rate", color_continuous_scale="Blues", text="Applications")
        fig.update_layout(height=340, margin=dict(l=10, r=10, t=15, b=10), coloraxis_colorbar_title="Approval rate")
        st.plotly_chart(fig, use_container_width=True)
    with col2:
        st.markdown("#### Approval rate by loan amount")
        fig = px.bar(loan_summary, x="Loan band", y="Approval_rate", color="Approval_rate", color_continuous_scale="Blues", text=loan_summary["Approval_rate"].map(lambda x: f"{x:.1%}"))
        fig.update_layout(height=340, margin=dict(l=10, r=10, t=15, b=10), yaxis_tickformat=".0%", showlegend=False)
        st.plotly_chart(fig, use_container_width=True)

    col3, col4 = st.columns(2)
    with col3:
        st.markdown("#### Credit score impact")
        fig = px.bar(credit_summary, x="Credit score band", y="Approval_rate", color="Approval_rate", color_continuous_scale="Blues", text=credit_summary["Approval_rate"].map(lambda x: f"{x:.1%}"))
        fig.update_layout(height=340, margin=dict(l=10, r=10, t=15, b=10), yaxis_tickformat=".0%", showlegend=False)
        st.plotly_chart(fig, use_container_width=True)
    with col4:
        st.markdown("#### Debt-to-income ratio vs. outcome")
        fig = px.box(data, x="Loan_Approved", y="DTI_Ratio", color="Loan_Approved", points="outliers", color_discrete_map={"Yes": "#4169E1", "No": "#A8B4C7"})
        fig.update_layout(height=340, margin=dict(l=10, r=10, t=15, b=10), xaxis_title="Dataset outcome", yaxis_title="Debt-to-income ratio")
        st.plotly_chart(fig, use_container_width=True)

    with st.expander("See grouped analytics tables"):
        t1, t2, t3 = st.tabs(["Income", "Loan amount", "Credit score"])
        with t1:
            st.dataframe(income_summary, hide_index=True, use_container_width=True)
        with t2:
            st.dataframe(loan_summary, hide_index=True, use_container_width=True)
        with t3:
            st.dataframe(credit_summary, hide_index=True, use_container_width=True)
    render_footer()


def render_about(metrics: dict[str, Any], bundle: dict[str, Any]) -> None:
    page_header("About the model", "How LoanIQ prepares applicant data and compares the three algorithms from your notebook.")
    st.markdown(
        '<div class="panel"><div class="mini-label">ACTIVE MODEL</div>'
        '<div style="font-size:1.75rem;font-weight:800;color:#101B35;margin:.25rem 0">Logistic Regression</div>'
        '<div class="muted">Selected as the strongest overall performer in the common holdout comparison.</div></div>',
        unsafe_allow_html=True,
    )
    st.write("")
    comparison = metrics["comparison"]
    table = pd.DataFrame(
        [
            {
                "Algorithm": name,
                "Accuracy": values["accuracy"],
                "Precision": values["precision"],
                "Recall": values["recall"],
                "ROC-AUC": values["roc_auc"],
            }
            for name, values in comparison.items()
        ]
    )
    table = table.sort_values("Accuracy", ascending=False)
    st.markdown("#### Algorithm comparison")
    st.dataframe(
        table,
        hide_index=True,
        use_container_width=True,
        column_config={
            "Accuracy": st.column_config.ProgressColumn("Accuracy", min_value=0, max_value=1, format="%.1%"),
            "Precision": st.column_config.NumberColumn(format="%.1%"),
            "Recall": st.column_config.NumberColumn(format="%.1%"),
            "ROC-AUC": st.column_config.NumberColumn(format="%.1%"),
        },
    )
    st.caption(metrics["evaluation_method"] + ". The displayed metrics are from the held-out test split; the saved model is refitted on all labelled rows for deployment.")

    st.markdown("#### What happens during prediction")
    prep_cols = st.columns(3)
    prep_steps = [
        ("01 · Missing values", "Median imputation for numeric fields and most-frequent imputation for categorical fields."),
        ("02 · Feature preparation", "StandardScaler for numeric fields and OneHotEncoder for categories; unknown categories are safely ignored."),
        ("03 · Classification", "Logistic Regression returns an approval probability; the configured threshold maps it to Approved or Rejected."),
    ]
    for col, (title, desc) in zip(prep_cols, prep_steps):
        with col:
            st.markdown(f'<div class="panel"><b>{title}</b><p class="muted">{desc}</p></div>', unsafe_allow_html=True)

    dataset = metrics["dataset"]
    st.markdown("#### Training data")
    d1, d2, d3, d4 = st.columns(4)
    d1.metric("Rows in CSV", f"{dataset['total_rows_in_csv']:,}")
    d2.metric("Labelled rows used", f"{dataset['labelled_rows_used']:,}")
    d3.metric("Features used", f"{dataset['feature_count']}")
    d4.metric("Unlabelled rows skipped", f"{dataset['rows_without_approval_label_excluded']:,}")

    with st.expander("Features passed to the model"):
        st.markdown("**Numeric features**")
        st.write(", ".join(bundle["numeric_columns"]))
        st.markdown("**Categorical features**")
        st.write(", ".join(bundle["categorical_columns"]))
        st.caption("Applicant_ID is excluded because it is an identifier, not an applicant characteristic.")

    st.markdown(
        '<div class="notice">This is a student/educational ML project using the supplied dataset. A prediction is not evidence of '
        'creditworthiness and must not be used as the sole basis for a real lending decision.</div>',
        unsafe_allow_html=True,
    )
    render_footer()


def render_settings(metrics: dict[str, Any]) -> None:
    page_header("Settings", "Configure the classification threshold and inspect the local model connection.")
    current = load_settings()
    st.markdown("#### Prediction threshold")
    st.write("The model produces an estimated approval probability. This threshold controls how that probability is translated into an Approved or Rejected label; it does not retrain the model.")
    with st.form("settings_form"):
        threshold = st.slider("Approval threshold", min_value=0.10, max_value=0.90, value=float(current["approval_threshold"]), step=0.01, format="%.2f")
        saved = st.form_submit_button("Save settings", type="primary")
    if saved:
        save_settings({"approval_threshold": float(threshold)})
        st.success(f"Prediction threshold saved at {threshold:.0%}.")

    st.markdown("#### Model connection")
    model_info = metrics["dataset"]
    c1, c2 = st.columns(2)
    with c1:
        st.markdown(
            f'<div class="panel"><div class="mini-label">MODEL ARTIFACT</div><b>artifacts/loan_approval_model.joblib</b>'
            '<p class="muted">Loaded directly by this Streamlit app. No Flask or FastAPI endpoint is required.</p></div>',
            unsafe_allow_html=True,
        )
    with c2:
        st.markdown(
            f'<div class="panel"><div class="mini-label">TRAINING SOURCE</div><b>data/loan_approval_data.csv</b>'
            f'<p class="muted">{model_info["labelled_rows_used"]:,} labelled rows · {model_info["feature_count"]} model features</p></div>',
            unsafe_allow_html=True,
        )
    st.info("The original HTML Settings page expected a Flask/FastAPI URL. Since the selected model is integrated into Streamlit, this version connects to the local saved pipeline instead.")
    st.markdown("#### Local prediction history")
    st.code("loan_history.db  ·  SQLite", language="text")
    st.caption("SQLite history is convenient for local use and demos. Streamlit Community Cloud storage can be reset when an app is redeployed or its environment is rebuilt; use an external database for durable production history.")
    render_footer()


# Bootstrap application resources.
try:
    bundle = load_model_bundle()
    model_metrics = read_model_metrics()
    raw_data, labelled_data = load_training_data()
    initialise_database()
except Exception as exc:  # fail with a useful on-screen setup error
    st.error(f"LoanIQ could not start: {exc}")
    st.markdown("Check that the project contains `data/loan_approval_data.csv`, the files in `artifacts/`, and the packages in `requirements.txt`.")
    st.stop()

app_settings = load_settings()
threshold_value = float(app_settings["approval_threshold"])

# Persistent left navigation, matching the supplied LoanIQ dashboard shell.
with st.sidebar:
    st.markdown(
        '<div style="display:flex;align-items:center;gap:10px;margin:.4rem 0 1.5rem 0">'
        '<div style="width:40px;height:40px;border-radius:13px;background:#4169E1;display:grid;place-items:center;color:white;font-size:1.2rem;font-weight:800">L</div>'
        '<div><div style="color:#fff;font-size:1.15rem;font-weight:800;letter-spacing:-.04em">LoanIQ</div>'
        '<div style="color:#AAB9D5;font-size:.7rem;letter-spacing:.08em">AI UNDERWRITING</div></div></div>',
        unsafe_allow_html=True,
    )
    st.markdown('<div style="height:1px;background:rgba(255,255,255,.12);margin-bottom:1rem"></div>', unsafe_allow_html=True)
    st.radio("WORKSPACE", PAGES, key="nav_page", label_visibility="visible")
    st.markdown("<div style='height:1px;background:rgba(255,255,255,.12);margin:1.4rem 0 1rem'></div>", unsafe_allow_html=True)
    st.markdown(
        '<div style="background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.10);border-radius:13px;padding:12px">'
        '<div style="color:#8FDEB2;font-size:.75rem;font-weight:800">● MODEL CONNECTED</div>'
        '<div style="color:#DCE5F7;font-size:.82rem;margin-top:5px">Logistic Regression</div>'
        '</div>',
        unsafe_allow_html=True,
    )
    st.markdown('<div style="color:#8092B3;font-size:.72rem;margin-top:1rem">LoanIQ · Educational ML platform</div>', unsafe_allow_html=True)

page = st.session_state["nav_page"]
if page == "Home":
    render_home(model_metrics)
elif page == "Overview":
    render_overview(labelled_data, model_metrics)
elif page == "New Application":
    render_application(bundle, threshold_value)
elif page == "Prediction History":
    render_history()
elif page == "Analytics":
    render_analytics(labelled_data, model_metrics)
elif page == "Prediction Result":
    result = st.session_state.get("latest_result")
    if result is None:
        saved_history = fetch_history()
        if not saved_history.empty:
            result = fetch_prediction(saved_history.iloc[0]["application_id"])
    render_result(result)
elif page == "About Model":
    render_about(model_metrics, bundle)
elif page == "Settings":
    render_settings(model_metrics)
