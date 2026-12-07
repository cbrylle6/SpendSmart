export function notFound(req, res) {
  res.status(404).json({ message: 'Route not found.' });
}

// Catches any error passed to next(err). Details go to the terminal, not the user.
export function errorHandler(err, req, res, next) {
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server. Please try again.' });
}