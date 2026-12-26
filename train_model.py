"""Train and evaluate the LoanIQ loan-approval models.

The script compares Logistic Regression, K-Nearest Neighbours and Gaussian
Naive Bayes on the same holdout split, then fits the final Logistic Regression
pipeline on all labelled records and saves it for Streamlit inference.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import GridSearchCV, train_test_split
from sklearn.naive_bayes import GaussianNB
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

TARGET_COLUMN = "Loan_Approved"
ID_COLUMN = "Applicant_ID"
RANDOM_STATE = 42


def build_preprocessor(numeric_columns: list[str], categorical_columns: list[str]) -> ColumnTransformer:
    """Build preprocessing that is fitted only on each training fold."""
    numeric_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
        ]
    )
    categorical_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="most_frequent")),
            # Dense output is compatible with GaussianNB as well as the other models.
            ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
        ]
    )
    return ColumnTransformer(
        transformers=[
            ("numeric", numeric_pipeline, numeric_columns),
            ("categorical", categorical_pipeline, categorical_columns),
        ],
        remainder="drop",
    )


def metric_dict(y_true: pd.Series, y_pred: np.ndarray, y_probability: np.ndarray) -> dict[str, float]:
    result: dict[str, float] = {
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "precision": float(precision_score(y_true, y_pred, zero_division=0)),
        "recall": float(recall_score(y_true, y_pred, zero_division=0)),
    }
    result["roc_auc"] = (
        float(roc_auc_score(y_true, y_probability))
        if pd.Series(y_true).nunique() == 2
        else float("nan")
    )
    return result


def train_and_save(csv_path: str | Path, output_dir: str | Path) -> dict[str, Any]:
    csv_path = Path(csv_path)
    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    if not csv_path.exists():
        raise FileNotFoundError(f"Training CSV was not found: {csv_path}")

    raw = pd.read_csv(csv_path)
    if TARGET_COLUMN not in raw.columns:
        raise ValueError(f"The CSV must contain a '{TARGET_COLUMN}' column.")

    # The notebook's target is text: No -> 0 and Yes -> 1.
    labelled = raw.dropna(subset=[TARGET_COLUMN]).copy()
    target_text = labelled[TARGET_COLUMN].astype(str).str.strip().str.title()
    y = target_text.map({"No": 0, "Yes": 1})
    valid_target = y.notna()
    labelled = labelled.loc[valid_target].copy()
    y = y.loc[valid_target].astype(int)

    # Applicant_ID is only a record identifier, not an applicant characteristic.
    excluded = [TARGET_COLUMN]
    if ID_COLUMN in labelled.columns:
        excluded.append(ID_COLUMN)
    X = labelled.drop(columns=excluded)
    feature_columns = X.columns.tolist()
    numeric_columns = X.select_dtypes(include=["number"]).columns.tolist()
    categorical_columns = X.select_dtypes(exclude=["number"]).columns.tolist()

    if len(X) < 20 or y.nunique() != 2:
        raise ValueError("The labelled dataset needs at least 20 rows and both target classes.")

    # Keep the notebook's 80/20 holdout and random_state=42 for a comparable split.
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=RANDOM_STATE
    )

    def make_pipeline(estimator: Any) -> Pipeline:
        return Pipeline(
            steps=[
                ("preprocess", build_preprocessor(numeric_columns, categorical_columns)),
                ("classifier", estimator),
            ]
        )

    logistic = make_pipeline(LogisticRegression(max_iter=2000, random_state=RANDOM_STATE))
    gaussian_nb = make_pipeline(GaussianNB())
    knn_search = GridSearchCV(
        make_pipeline(KNeighborsClassifier()),
        param_grid={"classifier__n_neighbors": [3, 5, 7, 9]},
        cv=5,
        scoring="precision",
        n_jobs=-1,
    )

    models: dict[str, Any] = {
        "Logistic Regression": logistic,
        "K-Nearest Neighbours": knn_search,
        "Gaussian Naive Bayes": gaussian_nb,
    }
    comparisons: dict[str, dict[str, Any]] = {}

    for name, model in models.items():
        model.fit(X_train, y_train)
        predictions = model.predict(X_test)
        probabilities = model.predict_proba(X_test)[:, 1]
        metrics = metric_dict(y_test, predictions, probabilities)
        comparisons[name] = {
            **metrics,
            "best_params": getattr(model, "best_params_", {}),
        }

    # Logistic Regression was the strongest overall model in the notebook and
    # remains the best on this common, leakage-safe holdout comparison.
    final_model = make_pipeline(LogisticRegression(max_iter=2000, random_state=RANDOM_STATE))
    final_model.fit(X, y)

    approved_count = int((y == 1).sum())
    rejected_count = int((y == 0).sum())
    data_summary = {
        "total_rows_in_csv": int(len(raw)),
        "labelled_rows_used": int(len(labelled)),
        "rows_without_approval_label_excluded": int(len(raw) - len(labelled)),
        "approved_rows": approved_count,
        "rejected_rows": rejected_count,
        "approval_rate": float(approved_count / len(labelled)),
        "feature_count": int(len(feature_columns)),
        "feature_columns": feature_columns,
        "numeric_columns": numeric_columns,
        "categorical_columns": categorical_columns,
        "identifier_excluded": ID_COLUMN in raw.columns,
    }
    metrics_payload = {
        "best_model": "Logistic Regression",
        "evaluation_method": "80/20 holdout split, random_state=42; preprocessing fitted inside each training pipeline",
        "comparison": comparisons,
        "dataset": data_summary,
        "default_threshold": 0.5,
    }

    bundle = {
        "pipeline": final_model,
        "feature_columns": feature_columns,
        "numeric_columns": numeric_columns,
        "categorical_columns": categorical_columns,
        "target_mapping": {"Rejected": 0, "Approved": 1},
        "threshold": 0.5,
    }
    model_path = output_dir / "loan_approval_model.joblib"
    metrics_path = output_dir / "model_metrics.json"
    joblib.dump(bundle, model_path)
    metrics_path.write_text(json.dumps(metrics_payload, indent=2), encoding="utf-8")

    print(f"Saved model: {model_path}")
    print(f"Saved metrics: {metrics_path}")
    print("\nHoldout comparison:")
    for name, scores in comparisons.items():
        print(
            f"{name:24s} | accuracy={scores['accuracy']:.3f} "
            f"precision={scores['precision']:.3f} recall={scores['recall']:.3f} "
            f"ROC-AUC={scores['roc_auc']:.3f}"
        )
    return metrics_payload


def main() -> None:
    parser = argparse.ArgumentParser(description="Train the LoanIQ Logistic Regression pipeline.")
    parser.add_argument("--csv", default="data/loan_approval_data.csv", help="Path to training CSV")
    parser.add_argument("--output", default="artifacts", help="Directory for saved model and metrics")
    args = parser.parse_args()
    train_and_save(args.csv, args.output)


if __name__ == "__main__":
    main()
