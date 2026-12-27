const unmatchedRoutePattern = '<unmatched>';
const counts = new Map();

function keyFor(method, routePattern) {
  return `${method.toUpperCase()} ${routePattern}`;
}

function increment(key) {
  counts.set(key, (counts.get(key) || 0) + 1);
}

function countRoute(routeKey) {
  return (req, res, next) => {
    increment(routeKey);
    next();
  };
}

function countUnmatched(req, res, next) {
  increment(keyFor(req.method, unmatchedRoutePattern));
  next();
}

function getStatsSnapshot() {
  return Object.fromEntries(counts);
}

module.exports = {
  countRoute,
  countUnmatched,
  getStatsSnapshot,
};
