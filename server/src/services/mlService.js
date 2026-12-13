// Talks to the Python prediction service (ml-model/predict_service.py).

export class MlUnavailableError extends Error {}

// 127.0.0.1 instead of "localhost" avoids a Windows quirk where localhost resolves to IPv6.
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://127.0.0.1:5001';
//
// Returns { category, confidence, alternatives: [{ category, confidence }, ...] }.
export async function predictCategoryName(description) {
  let response;
  try {
    response = await fetch(`${ML_SERVICE_URL}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description }),
      signal: AbortSignal.timeout(3000), // do not let a stuck service freeze the form
    });
  } catch {
    throw new MlUnavailableError('The AI suggestion service is not running.');
  }

  if (!response.ok) {
    throw new MlUnavailableError('The AI suggestion service could not make a prediction.');
  }
  return response.json();
}