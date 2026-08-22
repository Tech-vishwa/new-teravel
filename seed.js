// db/seed.js
// Run with: npm run seed
const db = require("./db");
const bcrypt = require("bcryptjs");

const offers = [
  {
    title: "Alleppey Backwater Onam Special",
    slug: "alleppey-backwater-onam",
    destination: "Alleppey, Kerala",
    description:
      "Glide through the Alleppey backwaters on a traditional houseboat, decked out for Onam with pookalam flower carpets and a authentic Sadya feast served on banana leaf.",
    duration_days: 3,
    price_per_person: 12999,
    discount_percent: 20,
    theme_color: "emerald",
    highlights: JSON.stringify([
      "2 nights on a premium houseboat",
      "Onam Sadya lunch on banana leaf",
      "Pookalam flower rangoli workshop",
      "Village canoe safari",
    ]),
    seats_left: 18,
  },
  {
    title: "Munnar Hills Onam Escape",
    slug: "munnar-hills-onam",
    destination: "Munnar, Kerala",
    description:
      "Cool misty tea gardens, waterfalls, and a festive Onam evening with traditional Thiruvathira dance performances under the stars.",
    duration_days: 4,
    price_per_person: 15999,
    discount_percent: 15,
    theme_color: "amber",
    highlights: JSON.stringify([
      "Tea plantation guided trek",
      "Thiruvathira dance evening",
      "Eravikulam National Park visit",
      "Bonfire & folk music night",
    ]),
    seats_left: 22,
  },
  {
    title: "Kochi Heritage & Vallam Kali",
    slug: "kochi-heritage-vallam-kali",
    destination: "Kochi, Kerala",
    description:
      "Watch the thunderous Vallam Kali snake boat races, explore Fort Kochi's colonial streets, and catch a live Kathakali performance.",
    duration_days: 2,
    price_per_person: 8999,
    discount_percent: 25,
    theme_color: "rose",
    highlights: JSON.stringify([
      "Ringside seats at snake boat race",
      "Fort Kochi heritage walk",
      "Live Kathakali & Mohiniyattam show",
      "Chinese fishing nets sunset visit",
    ]),
    seats_left: 30,
  },
  {
    title: "Kumarakom Lake Resort Onam",
    slug: "kumarakom-lake-onam",
    destination: "Kumarakom, Kerala",
    description:
      "A relaxed lakeside resort stay with Ayurvedic spa sessions, bird sanctuary visits, and a grand Onam Sadya banquet.",
    duration_days: 3,
    price_per_person: 18999,
    discount_percent: 18,
    theme_color: "teal",
    highlights: JSON.stringify([
      "Lakeside resort with private deck",
      "Ayurvedic massage session",
      "Kumarakom Bird Sanctuary tour",
      "Grand Onam Sadya banquet",
    ]),
    seats_left: 15,
  },
  {
    title: "Athirappally Waterfalls Onam Trail",
    slug: "athirappally-onam-trail",
    destination: "Athirappally, Kerala",
    description:
      "Chase the roaring Athirappally & Vazhachal waterfalls at their post-monsoon peak, with rainforest trails and riverside camping.",
    duration_days: 2,
    price_per_person: 7499,
    discount_percent: 22,
    theme_color: "sky",
    highlights: JSON.stringify([
      "Athirappally & Vazhachal falls trek",
      "Riverside camping with bonfire",
      "Rainforest nature walk",
      "Local Malabar cuisine tasting",
    ]),
    seats_left: 25,
  },
];

const insertOffer = db.prepare(`
  INSERT OR IGNORE INTO offers
    (title, slug, destination, description, duration_days, price_per_person, discount_percent, theme_color, highlights, seats_left)
  VALUES (@title, @slug, @destination, @description, @duration_days, @price_per_person, @discount_percent, @theme_color, @highlights, @seats_left)
`);

const insertMany = db.transaction((rows) => {
  for (const row of rows) insertOffer.run(row);
});

insertMany(offers);

// Seed a demo admin account (password: Admin@123) so /admin is reachable out of the box.
const adminEmail = "admin@onamtravel.demo";
const existingAdmin = db.prepare("SELECT id FROM users WHERE email = ?").get(adminEmail);
if (!existingAdmin) {
  const hash = bcrypt.hashSync("Admin@123", 10);
  db.prepare(
    "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')"
  ).run("Admin", adminEmail, hash);
  console.log("Seeded demo admin -> admin@onamtravel.demo / Admin@123 (CHANGE THIS PASSWORD)");
}

console.log(`Seeded ${offers.length} Onam travel offers.`);
