const express = require("express");
const crypto = require("crypto");
const Razorpay = require("razorpay");
const db = require("../db/db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

const razorpayEnabled = !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
const razorpay = razorpayEnabled
  ? new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET })
  : null;

// User dashboard: list their bookings
router.get("/dashboard", requireAuth, (req, res) => {
  const bookings = db
    .prepare(
      `SELECT b.*, o.title AS offer_title, o.destination, o.slug
       FROM bookings b JOIN offers o ON o.id = b.offer_id
       WHERE b.user_id = ? ORDER BY b.created_at DESC`
    )
    .all(req.session.user.id);
  res.render("dashboard", { title: "My bookings", bookings, razorpayEnabled });
});

// Start a booking: create a pending row + a Razorpay order
router.post("/offers/:slug/book", requireAuth, (req, res) => {
  const offer = db.prepare("SELECT * FROM offers WHERE slug = ? AND active = 1").get(req.params.slug);
  if (!offer) {
    return res.status(404).render("error", { title: "Offer not found", message: "This package is no longer available.", user: res.locals.user });
  }

  const { travelers, travel_date, full_name, phone } = req.body;
  const travelerCount = Math.max(1, Math.min(10, parseInt(travelers, 10) || 1));

  const errors = [];
  if (!full_name || full_name.trim().length < 2) errors.push("Please enter the lead traveler's name.");
  if (!phone || !/^[0-9+\-\s]{7,15}$/.test(phone)) errors.push("Please enter a valid phone number.");
  if (!travel_date || isNaN(Date.parse(travel_date))) errors.push("Please choose a valid travel date.");
  if (travel_date && new Date(travel_date) < new Date(new Date().toDateString())) errors.push("Travel date can't be in the past.");
  if (travelerCount > offer.seats_left) errors.push(`Only ${offer.seats_left} seats left for this package.`);

  const discountedPrice = Math.round(offer.price_per_person * (1 - offer.discount_percent / 100));
  const amount = discountedPrice * travelerCount;

  if (errors.length) {
    return res.status(400).render("offer-detail", {
      title: offer.title,
      offer: { ...offer, highlights: JSON.parse(offer.highlights), discounted_price: discountedPrice },
      error: errors.join(" "),
    });
  }

  const insert = db
    .prepare(
      `INSERT INTO bookings (user_id, offer_id, travelers, travel_date, full_name, phone, amount, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`
    )
    .run(req.session.user.id, offer.id, travelerCount, travel_date, full_name.trim(), phone.trim(), amount);

  const bookingId = insert.lastInsertRowid;

  if (!razorpayEnabled) {
    // No payment gateway configured yet — fall back to a reservation without online payment
    // so the site still fully works end to end. Add RAZORPAY_KEY_ID/SECRET to enable real payment.
    return res.render("checkout", {
      title: "Confirm your booking",
      offer,
      bookingId,
      amount,
      razorpayEnabled: false,
      keyId: null,
      orderId: null,
    });
  }

  razorpay.orders.create(
    { amount: amount * 100, currency: "INR", receipt: `booking_${bookingId}` },
    (err, order) => {
      if (err) {
        db.prepare("UPDATE bookings SET status = 'failed' WHERE id = ?").run(bookingId);
        return res.status(502).render("error", {
          title: "Payment error",
          message: "We couldn't start the payment process. Please try again.",
          user: res.locals.user,
        });
      }
      db.prepare("UPDATE bookings SET razorpay_order_id = ? WHERE id = ?").run(order.id, bookingId);
      res.render("checkout", {
        title: "Confirm your booking",
        offer,
        bookingId,
        amount,
        razorpayEnabled: true,
        keyId: process.env.RAZORPAY_KEY_ID,
        orderId: order.id,
      });
    }
  );
});

// Confirm a "no gateway configured" reservation without payment
router.post("/bookings/:id/confirm-offline", requireAuth, (req, res) => {
  const booking = db.prepare("SELECT * FROM bookings WHERE id = ? AND user_id = ?").get(req.params.id, req.session.user.id);
  if (!booking) return res.status(404).render("error", { title: "Not found", message: "Booking not found.", user: res.locals.user });
  db.prepare("UPDATE bookings SET status = 'paid' WHERE id = ?").run(booking.id);
  db.prepare("UPDATE offers SET seats_left = MAX(0, seats_left - ?) WHERE id = ?").run(booking.travelers, booking.offer_id);
  res.redirect("/dashboard");
});

// Verify Razorpay payment signature after checkout
router.post("/bookings/:id/verify", requireAuth, express.json(), (req, res) => {
  const booking = db.prepare("SELECT * FROM bookings WHERE id = ? AND user_id = ?").get(req.params.id, req.session.user.id);
  if (!booking) return res.status(404).json({ ok: false, message: "Booking not found." });

  const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = req.body;
  const expected = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET || "")
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  if (expected !== razorpay_signature || razorpay_order_id !== booking.razorpay_order_id) {
    db.prepare("UPDATE bookings SET status = 'failed' WHERE id = ?").run(booking.id);
    return res.status(400).json({ ok: false, message: "Payment verification failed." });
  }

  db.prepare("UPDATE bookings SET status = 'paid', razorpay_payment_id = ? WHERE id = ?").run(razorpay_payment_id, booking.id);
  db.prepare("UPDATE offers SET seats_left = MAX(0, seats_left - ?) WHERE id = ?").run(booking.travelers, booking.offer_id);

  res.json({ ok: true, redirect: "/dashboard" });
});

module.exports = router;
