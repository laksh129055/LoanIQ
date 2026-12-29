"""Reproducible training script mirroring Loan_approval_data.ipynb.
Reads data/loan_approval_data.csv and writes artifacts/loan_approval_model.joblib.
"""
from pathlib import Path
import joblib
import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, precision_score, recall_score, roc_auc_score
from sklearn.model_selection import GridSearchCV, train_test_split
from sklearn.naive_bayes import GaussianNB
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import LabelEncoder, OneHotEncoder, StandardScaler

ROOT = Path(__file__).resolve().parent
CSV_PATH = ROOT / "data" / "loan_approval_data.csv"
OUT_PATH = ROOT / "artifacts" / "loan_approval_model.joblib"
OUT_PATH.parent.mkdir(parents=True, exist_ok=True)

df = pd.read_csv(CSV_PATH)
numerical_cols = df.select_dtypes(include=["float64", "int64"]).columns.tolist()
categorical_cols = [c for c in df.columns if c not in numerical_cols]

num_imp = SimpleImputer(strategy="mean")
df[numerical_cols] = num_imp.fit_transform(df[numerical_cols])

cat_imp = SimpleImputer(strategy="most_frequent")
df[categorical_cols] = cat_imp.fit_transform(df[categorical_cols])

le_edu = LabelEncoder()
df["Education_Level"] = le_edu.fit_transform(df["Education_Level"])
le_target = LabelEncoder()
df["Loan_Approved"] = le_target.fit_transform(df["Loan_Approved"])

ohe_cols = [
    "Employment_Status",
    "Marital_Status",
    "Loan_Purpose",
    "Property_Area",
    "Gender",
    "Employer_Category",
]
ohe = OneHotEncoder(sparse_output=False)
encoded = ohe.fit_transform(df[ohe_cols])
encoded_df = pd.DataFrame(encoded, columns=ohe.get_feature_names_out(ohe_cols), index=df.index)
df = pd.concat([encoded_df, df.drop(columns=ohe_cols)], axis=1)

X = df.drop("Loan_Approved", axis=1)
y = df["Loan_Approved"]
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train)
X_test_scaled = scaler.transform(X_test)

lr = LogisticRegression()
lr.fit(X_train_scaled, y_train)
lr_pred = lr.predict(X_test_scaled)
lr_prob = lr.predict_proba(X_test_scaled)[:, 1]

knn_cv = GridSearchCV(
    Pipeline([("scaler", StandardScaler()), ("knn", KNeighborsClassifier())]),
    {"knn__n_neighbors": [3, 5, 7, 9]},
    cv=5,
    scoring="precision",
)
knn_cv.fit(X_train, y_train)

nb_pipe = Pipeline([("scaler", StandardScaler()), ("nb", GaussianNB())])
nb_pipe.fit(X_train, y_train)

print("Logistic Regression CM:\n", confusion_matrix(y_test, lr_pred))
print(f"Accuracy : {accuracy_score(y_test, lr_pred) * 100:.2f}%")
print(f"Precision: {precision_score(y_test, lr_pred) * 100:.2f}%")
print(f"Recall   : {recall_score(y_test, lr_pred) * 100:.2f}%")
print(f"ROC-AUC  : {roc_auc_score(y_test, lr_prob) * 100:.2f}%")

joblib.dump(
    {
        "num_imp": num_imp,
        "cat_imp": cat_imp,
        "numerical_cols": numerical_cols,
        "categorical_cols": categorical_cols,
        "le_edu": le_edu,
        "le_target": le_target,
        "ohe_cols": ohe_cols,
        "ohe": ohe,
        "feature_names": X.columns.tolist(),
        "scaler": scaler,
        "model": lr,
        "knn_cv": knn_cv,
        "nb_pipe": nb_pipe,
    },
    OUT_PATH,
)
print(f"Saved trained model artifact to {OUT_PATH}")
