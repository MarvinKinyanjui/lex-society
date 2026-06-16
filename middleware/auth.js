function isAuthenticated(req, res, next) {
  if (req.session && req.session.user) return next();
  res.redirect('/login?error=Please login first');
}

function isGuest(req, res, next) {
  if (!req.session || !req.session.user) return next();
  res.redirect('/');
}

module.exports = { isAuthenticated, isGuest };
