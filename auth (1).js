const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../db/db");

const router = express.Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.get("/signup", (req, res) => {
  if (req.session.user) return res.redirect("/dashboard");
  res.render("signup", { title: "Create account", error: null, old: {} });
});

router.post("/signup", (req, res) => {
  const { name, email, phone, password, confirm_password } = req.body;
  const old = { name, email, phone };

  if (!name || name.trim().length < 2) {
    return res.render("signup", { title: "Create account", error: "Please enter your full name.", old });
  }
  if (!email || !EMAIL_RE.test(email)) {
    return res.render("signup", { title: "Create account", error: "Please enter a valid email address.", old });
  }
  if (!password || password.length < 8) {
    return res.render("signup", { title: "Create account", error: "Password must be at least 8 characters.", old });
  }
  if (password !== confirm_password) {
    return res.render("signup", { title: "Create account", error: "Passwords do not match.", old });
  }

  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email.toLowerCase().trim());
  if (existing) {
    return res.render("signup", { title: "Create account", error: "An account with this email already exists.", old });
  }

  const hash = bcrypt.hashSync(password, 10);
  const info = db
    .prepare("INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, 'user')")
    .run(name.trim(), email.toLowerCase().trim(), phone ? phone.trim() : null, hash);

  req.session.user = { id: info.lastInsertRowid, name: name.trim(), email: email.toLowerCase().trim(), role: "user" };
  res.redirect("/dashboard");
});

router.get("/login", (req, res) => {
  if (req.session.user) return res.redirect("/dashboard");
  res.render("login", { title: "Log in", error: null, old: {} });
});

router.post("/login", (req, res) => {
  const { email, password } = req.body;
  const old = { email };

  if (!email || !password) {
    return res.render("login", { title: "Log in", error: "Please enter your email and password.", old });
  }

  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email.toLowerCase().trim());
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.render("login", { title: "Log in", error: "Invalid email or password.", old });
  }

  req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role };
  const dest = req.session.returnTo || (user.role === "admin" ? "/admin" : "/dashboard");
  delete req.session.returnTo;
  res.redirect(dest);
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/"));
});

module.exports = router;
