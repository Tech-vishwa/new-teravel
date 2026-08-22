const express = require("express");
const db = require("../db/db");

const router = express.Router();

function parseOffer(row) {
  return {
    ...row,
    highlights: JSON.parse(row.highlights || "[]"),
    discounted_price: Math.round(row.price_per_person * (1 - row.discount_percent / 100)),
  };
}

router.get("/", (req, res) => {
  const offers = db
    .prepare("SELECT * FROM offers WHERE active = 1 ORDER BY discount_percent DESC")
    .all()
    .map(parseOffer);
  res.render("index", { title: "Onam Travel Offers — Kerala 2026", offers });
});

router.get("/offers/:slug", (req, res) => {
  const row = db.prepare("SELECT * FROM offers WHERE slug = ? AND active = 1").get(req.params.slug);
  if (!row) {
    return res.status(404).render("error", { title: "Offer not found", message: "This package doesn't exist or is no longer available.", user: res.locals.user });
  }
  res.render("offer-detail", { title: row.title, offer: parseOffer(row), error: null });
});

module.exports = router;
