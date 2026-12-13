"""
Small web service that predicts an expense category from its description.
The Express API calls it; the browser never talks to it directly.

Run:  python predict_service.py     (after running train_model.py once)
"""
import os
from pathlib import Path
//
import joblib
from flask import Flask, jsonify, request

MODEL_PATH = Path(__file__).parent / "model.joblib"
HOST = "127.0.0.1"  # only this computer can reach the service
PORT = int(os.environ.get("ML_PORT", "5001"))

if not MODEL_PATH.exists():
    raise SystemExit("model.joblib not found. Run 'python train_model.py' first.")

model = joblib.load(MODEL_PATH)  # loaded once when the service starts
app = Flask(__name__)


@app.get("/health")
def health():
    return jsonify(status="ok", categories=[str(c) for c in model.classes_])


@app.post("/predict")
def predict():
    body = request.get_json(silent=True) or {}
    description = str(body.get("description", "")).strip()

    if len(description) < 2:
        return jsonify(error="Send a description of at least 2 characters."), 400
    if len(description) > 255:
        description = description[:255]

    # The model gives a probability for every category; we return the best three.
    probabilities = model.predict_proba([description])[0]
    ranked = probabilities.argsort()[::-1][:3]
    top = [
        {"category": str(model.classes_[i]), "confidence": round(float(probabilities[i]), 4)}
        for i in ranked
    ]

    return jsonify(category=top[0]["category"], confidence=top[0]["confidence"], alternatives=top)


if __name__ == "__main__":
    print(f"Prediction service running on http://{HOST}:{PORT}")
    app.run(host=HOST, port=PORT)