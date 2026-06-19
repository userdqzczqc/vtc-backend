"use strict";

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();
console.log("ENV STRIPE =", process.env.STRIPE_SECRET_KEY);
console.log("ENV LENGTH =", process.env.STRIPE_SECRET_KEY?.length);

const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);
const sendReservationEmail = require("./email");

const app = express();
app.use(cors({
  origin: [
    "http://localhost:5500",
    "http://127.0.0.1:5500",
    "https://my-resa.com"
  ]
}));
app.use(express.json());

/* =========================
   DB
========================= */
mongoose.connect(process.env.MONGO_URL)
  .then(() => console.log("MongoDB OK"))
  .catch(err => console.log(err));

/* =========================
   MODEL
========================= */
const Reservation = mongoose.model("Reservation", {
  nom: String,
  telephone: String,
  email: String,
  depart: String,
  destination: String,
  pickupDate: String,
  price: Number,
  distance: Number,
  paymentMethod: String,
  status: String,
  ref: String
});

/* =========================
   PHONE VALIDATION
========================= */
function isValidFrenchPhone(number) {
  return /^(0[1-9])([0-9]{8})$/.test(number);
}

/* =========================
   CREATE RESERVATION (CASH)
========================= */
app.post("/api/reservations", async (req, res) => {
  try {
    const {
      nom,
      telephone,
      email,
      depart,
      destination,
      pickupDate,
      price,
      distance,
      paymentMethod
    } = req.body;

    if (!nom || !telephone || !email || !depart || !destination || !pickupDate) {
      return res.status(400).json({ error: "Champs manquants" });
    }

    if (!isValidFrenchPhone(telephone)) {
      return res.status(400).json({ error: "Numéro invalide" });
    }

    const ref = "FACT-" + Math.floor(100000 + Math.random() * 900000);

    const reservation = new Reservation({
      nom,
      telephone,
      email,
      depart,
      destination,
      pickupDate,
      price: Number(price) || 0,
      distance: Number(distance) || 0,
      paymentMethod,
      status: "pending",
      ref
    });

    await reservation.save();

    await sendReservationEmail({
      nom,
      telephone,
      email,
      depart,
      destination,
      pickupDate,
      price: Number(price) || 0,
      distance: Number(distance) || 0,
      paymentMethod,
      status: "pending",
      ref
    });

    res.json({
      success: true,
      ref,
      reservation
    });

  } catch (err) {
    console.error("RESERVATION ERROR:", err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

/* =========================
   STRIPE CHECKOUT
========================= */
app.post("/create-checkout-session", async (req, res) => {
  try {
    const { price, email } = req.body;

    const amount = Math.round(Number(price) * 100);

    if (!amount || amount <= 0) {
      return res.status(400).json({ error: "Prix invalide" });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      customer_email: email,
      line_items: [
        {
          price_data: {
            currency: "eur",
            product_data: {
              name: "Course VTC"
            },
            unit_amount: amount,
          },
          quantity: 1,
        },
      ],
      success_url: "https://my-resa.com/success.html",
      cancel_url: "https://my-resa.com/cancel.html",
    });

    res.json({ url: session.url });

  } catch (err) {
    console.error("STRIPE ERROR:", err);
    res.status(500).json({ error: "Stripe error" });
  }
});

/* =========================
   START SERVER
========================= */
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log("Server running on " + PORT);
});