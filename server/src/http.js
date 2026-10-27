/** Wrap async route handlers so rejected promises reach the error middleware (Express 4). */
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const badRequest = (msg) => new HttpError(400, msg);
const notFound = (msg = 'Not found') => new HttpError(404, msg);
const conflict = (msg) => new HttpError(409, msg);

/** Translate PostgreSQL unique violations into 409 responses. */
function pgToHttp(err) {
  if (err.code === '23505') return conflict('Duplicate value: ' + (err.detail || 'already exists'));
  if (err.code === '23503') return badRequest('Referenced record does not exist');
  if (err.code === '23514') return badRequest('Value violates a constraint');
  return err;
}

const logEvent = (client, assetId, userId, event, detail) =>
  client.query('INSERT INTO asset_history (asset_id, event, detail, user_id) VALUES ($1,$2,$3,$4)', [
    assetId,
    event,
    detail || null,
    userId || null,
  ]);

module.exports = { wrap, HttpError, badRequest, notFound, conflict, pgToHttp, logEvent };
