import pool from '../config/db.js';
import { MlUnavailableError, predictCategoryName } from '../services/mlService.js';

// Turns the model's category names into category ids from the database.
export async function predictCategory(req, res, next) {
  try {
    let prediction;
    try {
      prediction = await predictCategoryName(req.body.description);
    } catch (err) {
      if (err instanceof MlUnavailableError) {
        return res.status(503).json({ message: err.message });
      }
      throw err;
    }

    const [rows] = await pool.query('SELECT id, name FROM categories');
    const idByName = Object.fromEntries(rows.map((c) => [c.name, c.id]));

    // Keep only categories that exist in the database, best guess first.
    const options = prediction.alternatives
      .filter((item) => idByName[item.category])
      .map((item) => ({
        categoryId: idByName[item.category],
        categoryName: item.category,
        confidence: item.confidence,
      }));

    if (options.length === 0) {
      return res.status(503).json({
        message: 'The AI model uses categories that are not in the database. Retrain the model.',
      });
    }
//
    res.json({ prediction: options[0], alternatives: options.slice(1) });
  } catch (err) {
    next(err);
  }
}