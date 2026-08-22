// middleware/auth.js
function requireAuth(req, res, next) {
  if (!req.session.user) {
    req.session.returnTo = req.originalUrl;
    return res.redirect("/login");
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== "admin") {
    return res.status(403).render("error", {
      title: "Forbidden",
      message: "You don't have permission to view this page.",
      user: req.session.user || null,
    });
  }
  next();
}

// Makes `user` available in every EJS template without repeating it per-route.
function attachUser(req, res, next) {
  res.locals.user = req.session.user || null;
  next();
}

module.exports = { requireAuth, requireAdmin, attachUser };
