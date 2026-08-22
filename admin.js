const express = require("express");
const db = require("../db/db");
const { requireAuth, requireAdmin } = require("../middleware/auth");

const router = express.Router();

router.get("/admin", requireAuth, requireAdmin, (req, res) => {
  const stats = {
    totalOffers: db.prepare("SELECT COUNT(*) c FROM offers").get().c,
    totalUsers: db.prepare("SELECT COUNT(*) c FROM users").get().c,
    totalBookings: db.prepare("SELECT COUNT(*) c FROM bookings").get().c,
    revenue: db.prepare("SELECT COALESCE(SUM(amount),0) s FROM bookings WHERE status = 'paid'").get().s,
  };
  const bookings = db
    .prepare(
      `SELECT b.*, o.title AS offer_title, u.name AS user_name, u.email AS user_email
       FROM bookings b
       JOIN offers o ON o.id = b.offer_id
       JOIN users u ON u.id = b.user_id
       ORDER BY b.created_at DESC LIMIT 50`
    )
    .all();
  const offers = db.prepare("SELECT * FROM offers ORDER BY created_at DESC").all();
  res.render("admin", { title: "Admin dashboard", stats, bookings, offers });
});

router.post("/admin/offers/:id/toggle", requireAuth, requireAdmin, (req, res) => {
  const offer = db.prepare("SELECT * FROM offers WHERE id = ?").get(req.params.id);
  if (offer) {
    db.prepare("UPDATE offers SET active = ? WHERE id = ?").run(offer.active ? 0 : 1, offer.id);
  }
  res.redirect("/admin");
});

router.post("/admin/offers/:id/seats", requireAuth, requireAdmin, (req, res) => {
  const seats = Math.max(0, parseInt(req.body.seats_left, 10) || 0);
  db.prepare("UPDATE offers SET seats_left = ? WHERE id = ?").run(seats, req.params.id);
  res.redirect("/admin");
});

module.exports = router;
