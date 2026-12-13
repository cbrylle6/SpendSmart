"""
Trains the expense category classifier and saves it to model.joblib.

Run:  python train_model.py

How it works (short version):
  1. dataset.csv holds example expense descriptions with their correct category.
  2. TF-IDF turns each description into numbers (which words and letter groups it contains).
  3. Logistic Regression learns which of those numbers point to which category.
  4. We measure how well it does on examples it did not train on, then save the model
     for predict_service.py to use.
"""
import json
from datetime import datetime
from pathlib import Path

import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.pipeline import FeatureUnion, Pipeline

HERE = Path(__file__).parent
DATASET_PATH = HERE / "dataset.csv"
EVALUATION_PATH = HERE / "evaluation.csv"
MODEL_PATH = HERE / "model.joblib"
METRICS_PATH = HERE / "metrics.json"
//
# Descriptions from the project description, used as a quick sanity check after training.
SAMPLE_DESCRIPTIONS = [
    "Jollibee lunch",
    "Jeepney fare",
    "Notebook and ballpen",
    "Mobile data load",
    "Printing assignment",
]


def build_pipeline():
    """TF-IDF features (words + letter groups) feeding a Logistic Regression classifier."""
    features = FeatureUnion(
        [
            # Whole words and word pairs: "mobile data", "tuition fee".
            ("words", TfidfVectorizer(lowercase=True, ngram_range=(1, 2), sublinear_tf=True)),
            # Groups of 2 to 4 letters inside words. This helps with typos and spelling
            # variations such as "Jolibee" or "jeepny", which whole-word matching would miss.
            (
                "letters",
                TfidfVectorizer(
                    lowercase=True, analyzer="char_wb", ngram_range=(2, 4), sublinear_tf=True
                ),
            ),
        ]
    )
    classifier = LogisticRegression(C=10, max_iter=3000, class_weight="balanced")
    return Pipeline([("tfidf", features), ("classifier", classifier)])


def load_examples(path):
    data = pd.read_csv(path)
    data["description"] = data["description"].astype(str).str.strip()
    data["category"] = data["category"].astype(str).str.strip()
    return data[data["description"] != ""].drop_duplicates(subset="description")


def main():
    if not DATASET_PATH.exists():
        raise SystemExit(f"{DATASET_PATH.name} not found. It must be in the ml-model folder.")

    data = load_examples(DATASET_PATH)
    counts = data["category"].value_counts()
    print(f"Loaded {len(data)} training examples in {len(counts)} categories:")
    print(counts.to_string(), "\n")
    if len(data) < 100 or counts.min() < 10:
        raise SystemExit(
            "dataset.csv looks too small or incomplete. It needs at least 10 examples "
            "for every category. Check that the file was saved with all of its rows."
        )

    texts = data["description"]
    labels = data["category"]

    # Test 1: cross-validation. The data is split into 5 parts; the model trains on 4 parts
    # and is tested on the 5th, five times. Every test example is unseen. This is the more
    # cautious number, because the examples are all different from each other.
    folds = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_scores = cross_val_score(build_pipeline(), texts, labels, cv=folds, scoring="accuracy")
    cv_accuracy = float(cv_scores.mean())
    print(f"Test 1, cross-validation accuracy: {cv_accuracy:.1%} (+/- {cv_scores.std():.1%})")

    # Test 2: evaluation.csv, a separate set of descriptions that are never used for training.
    # It was written by hand with everyday wording, so it is easier than real life.
    evaluation_accuracy = None
    if EVALUATION_PATH.exists():
        evaluation = load_examples(EVALUATION_PATH)
        known = set(texts.str.lower())
        evaluation = evaluation[~evaluation["description"].str.lower().isin(known)]

        check_model = build_pipeline().fit(texts, labels)
        predicted = check_model.predict(evaluation["description"])
        evaluation_accuracy = float((predicted == evaluation["category"]).mean())
        print(
            f"Test 2, held-out evaluation set ({len(evaluation)} examples): "
            f"{evaluation_accuracy:.1%}\n"
        )
        print(classification_report(evaluation["category"], predicted, zero_division=0))

    # Train the final model on all the training data and save it.
    final_model = build_pipeline().fit(texts, labels)
    joblib.dump(final_model, MODEL_PATH)

    metrics = {
        "trainedAt": datetime.now().isoformat(timespec="seconds"),
        "trainingExamples": int(len(data)),
        "categories": sorted(counts.index.tolist()),
        "crossValidationAccuracy": round(cv_accuracy, 4),
        "heldOutEvaluationAccuracy": None
        if evaluation_accuracy is None
        else round(evaluation_accuracy, 4),
    }
    METRICS_PATH.write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    print(f"Saved model to {MODEL_PATH.name} and results to {METRICS_PATH.name}\n")

    # These five are part of the training data, so this only checks that the model runs.
    print("Sample predictions (these examples were in the training data):")
    probabilities = final_model.predict_proba(SAMPLE_DESCRIPTIONS)
    for text, row in zip(SAMPLE_DESCRIPTIONS, probabilities):
        best = row.argmax()
        print(f"  {text!r:28} -> {final_model.classes_[best]} ({row[best]:.0%})")

    print("\nPredictions for descriptions that are NOT in the training data:")
    unseen = ["Jolibee spagetti", "Pamasahe going to SM", "Ballpen and pad paper", "Load 100 for data", "Thesis binding fee"]
    probabilities = final_model.predict_proba(unseen)
    for text, row in zip(unseen, probabilities):
        best = row.argmax()
        print(f"  {text!r:28} -> {final_model.classes_[best]} ({row[best]:.0%})")


if __name__ == "__main__":
    main()