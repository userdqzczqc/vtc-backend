"use strict";

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);
const sendReservationEmail = require("./email");

const app = express();

/* =====================================================
   CONFIG
===================================================== */

const PORT = process.env.PORT || 5000;

/* =====================================================
   CORS
===================================================== */

app.use(
    cors({
        origin: [
            "http://localhost:5500",
            "http://127.0.0.1:5500",
            "https://my-resa.com",
            "https://www.my-resa.com"
        ],
        methods: ["GET", "POST", "OPTIONS"],
        allowedHeaders: ["Content-Type"]
    })
);

app.use(express.json());

/* =====================================================
   DATABASE
===================================================== */

mongoose
    .connect(process.env.MONGO_URL)
    .then(() => {
        console.log("MongoDB OK");
    })
    .catch((err) => {
        console.error("MongoDB ERROR:", err);
    });

/* =====================================================
   MODEL RESERVATION
===================================================== */

const Reservation = mongoose.model(
    "Reservation",
    {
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
    }
);

/* =====================================================
   TELEPHONE
===================================================== */

function normalizeFrenchPhone(number) {
    if (!number) {
        return "";
    }

    let phone = String(number)
        .trim()
        .replace(/[\s.\-()]/g, "");

    if (phone.startsWith("+33")) {
        phone = "0" + phone.substring(3);
    }

    if (phone.startsWith("0033")) {
        phone = "0" + phone.substring(4);
    }

    return phone;
}

function isValidFrenchPhone(number) {
    const phone = normalizeFrenchPhone(number);

    return /^0[1-9][0-9]{8}$/.test(phone);
}

/* =====================================================
   TEST SERVEUR
===================================================== */

app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "VTC Backend fonctionne"
    });
});

/* =====================================================
   TEST RESERVATIONS
===================================================== */

app.get("/api/reservations", (req, res) => {
    res.json({
        success: true,
        message: "Route reservations OK",
        method: "GET"
    });
});

/* =====================================================
   CREER RESERVATION - ESPECES
===================================================== */

app.post("/api/reservations", async (req, res) => {
    try {
        console.log("================================");
        console.log("NOUVELLE RESERVATION");
        console.log("BODY RECU :", req.body);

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

        /* ---------------------------------------------
           VERIFICATION CHAMPS
        --------------------------------------------- */

        const missingFields = [];

        if (!nom) {
            missingFields.push("nom");
        }

        if (!telephone) {
            missingFields.push("telephone");
        }

        if (!email) {
            missingFields.push("email");
        }

        if (!depart) {
            missingFields.push("depart");
        }

        if (!destination) {
            missingFields.push("destination");
        }

        if (!pickupDate) {
            missingFields.push("pickupDate");
        }

        if (missingFields.length > 0) {
            console.error(
                "CHAMPS MANQUANTS :",
                missingFields
            );

            return res.status(400).json({
                success: false,
                error: "Champs manquants",
                missing: missingFields
            });
        }

        /* ---------------------------------------------
           TELEPHONE
        --------------------------------------------- */

        const normalizedPhone =
            normalizeFrenchPhone(telephone);

        if (!isValidFrenchPhone(normalizedPhone)) {
            console.error(
                "NUMERO INVALIDE :",
                telephone
            );

            return res.status(400).json({
                success: false,
                error: "Numéro de téléphone invalide"
            });
        }

        /* ---------------------------------------------
           MOYEN DE PAIEMENT
        --------------------------------------------- */

        const finalPaymentMethod =
            paymentMethod || "cash";

        console.log(
            "PAYMENT METHOD :",
            finalPaymentMethod
        );

        /* ---------------------------------------------
           REFERENCE
        --------------------------------------------- */

        const ref =
            "FACT-" +
            Math.floor(
                100000 +
                Math.random() * 900000
            );

        /* ---------------------------------------------
           RESERVATION
        --------------------------------------------- */

        const reservation =
            new Reservation({
                nom: nom,
                telephone: normalizedPhone,
                email: email,
                depart: depart,
                destination: destination,
                pickupDate: pickupDate,
                price: Number(price) || 0,
                distance: Number(distance) || 0,
                paymentMethod: finalPaymentMethod,
                status: "pending",
                ref: ref
            });

        await reservation.save();

        console.log(
            "RESERVATION ENREGISTREE :",
            ref
        );

        /* ---------------------------------------------
           EMAIL
        --------------------------------------------- */

        try {
            await sendReservationEmail({
                nom: nom,
                telephone: normalizedPhone,
                email: email,
                depart: depart,
                destination: destination,
                pickupDate: pickupDate,
                price: Number(price) || 0,
                distance: Number(distance) || 0,
                paymentMethod: finalPaymentMethod,
                status: "pending",
                ref: ref
            });

            console.log("EMAILS ENVOYES");

        } catch (emailError) {
            console.error(
                "EMAIL ERROR :",
                emailError
            );

            /*
             La réservation reste enregistrée
             même si l'email échoue.
            */
        }

        /* ---------------------------------------------
           REPONSE
        --------------------------------------------- */

        return res.status(200).json({
            success: true,
            ref: ref,
            reservation: reservation
        });

    } catch (err) {
        console.error(
            "RESERVATION ERROR :",
            err
        );

        return res.status(500).json({
            success: false,
            error: "Erreur serveur"
        });
    }
});

/* =====================================================
   STRIPE CHECKOUT
===================================================== */

app.post(
    "/create-checkout-session",
    async (req, res) => {
        try {
            const {
                price,
                email
            } = req.body;

            console.log(
                "STRIPE REQUEST :",
                {
                    price,
                    email
                }
            );

            const amount =
                Math.round(
                    Number(price) * 100
                );

            if (!amount || amount <= 0) {
                return res.status(400).json({
                    success: false,
                    error: "Prix invalide"
                });
            }

            if (!email) {
                return res.status(400).json({
                    success: false,
                    error: "Email manquant"
                });
            }

            const session =
                await stripe.checkout.sessions.create({
                    payment_method_types: [
                        "card"
                    ],

                    mode: "payment",

                    customer_email: email,

                    line_items: [
                        {
                            price_data: {
                                currency: "eur",

                                product_data: {
                                    name: "Course VTC"
                                },

                                unit_amount: amount
                            },

                            quantity: 1
                        }
                    ],

                    success_url:
                        "https://my-resa.com/success.html",

                    cancel_url:
                        "https://my-resa.com/cancel.html"
                });

            console.log(
                "STRIPE SESSION CREEE"
            );

            return res.status(200).json({
                success: true,
                url: session.url
            });

        } catch (err) {
            console.error(
                "STRIPE ERROR :",
                err
            );

            return res.status(500).json({
                success: false,
                error: "Stripe error"
            });
        }
    }
);

/* =====================================================
   START SERVER
===================================================== */

app.listen(PORT, () => {
    console.log(
        "Server running on port " + PORT
    );
});
