const { Resend } = require("resend");
require("dotenv").config();

console.log("🆕 email.js V2 chargé");

const resend = new Resend(process.env.RESEND_API_KEY);
const generateReceipt = require("./pdf");

const isCard = (m) => m === "card" || m === "stripe";

// "2026-12-10T14:57" -> "10/12/2026 à 14:57"
function formatDate(value) {
  const m = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (!m) return value || "";
  return `${m[3]}/${m[2]}/${m[1]} à ${m[4]}:${m[5]}`;
}

function wrap(headerColor, title, body, beforeFooter = "") {
  return `
<div style="background:#f4f6f8;padding:30px;font-family:Arial">
  <div style="max-width:600px;margin:auto;background:white;border-radius:14px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,0.1)">
    <div style="background:${headerColor};color:white;padding:20px;text-align:center">
      <h1 style="margin:0;font-size:20px">${title}</h1>
    </div>
    <div style="padding:20px">${body}</div>
    ${beforeFooter}
    <div style="text-align:center;padding:10px;font-size:12px;color:#9ca3af">SASU AUBER - Service VTC</div>
  </div>
</div>`;
}

async function sendReservationEmail(data) {
  try {
    console.log("📧 EMAIL FUNCTION START");

    const {
      nom = "",
      email = "",
      telephone = "",
      depart = "",
      destination = "",
      pickupDate: rawPickupDate = "",
      price = 0,
      distance = "?",
      paymentMethod = ""
    } = data;

    const pickupDate = formatDate(rawPickupDate);

    if (!email) {
      console.log("❌ EMAIL CLIENT MANQUANT");
      return;
    }

    const paiementTexte =
      paymentMethod === "cash"
        ? "💵 Espèces (paiement au chauffeur)"
        : isCard(paymentMethod)
        ? "💳 Carte bancaire (déjà payé)"
        : "❓ Non renseigné";

    const ref = "FACT-" + Math.floor(100000 + Math.random() * 900000);

    // =========================
    // HTML CLIENT
    // =========================
    const clientHtml = wrap(
      "#111827",
      "🚖 Réservation confirmée",
      `
      <p style="margin:0 0 10px">Bonjour <b>${nom}</b>,</p>
      <div style="background:#f9fafb;padding:15px;border-radius:10px;margin:15px 0">
        <p style="margin:5px 0"><b>📍 Départ :</b><br>${depart}</p>
        <p style="margin:5px 0"><b>📍 Arrivée :</b><br>${destination}</p>
      </div>
      <p style="margin:5px 0"><b>📅 Date :</b> ${pickupDate}</p>
      <p style="margin:5px 0"><b>📞 Téléphone :</b> ${telephone}</p>
      <p style="margin:5px 0"><b>💳 Paiement :</b> ${paiementTexte}</p>
      <div style="margin-top:20px;text-align:center;background:#16a34a;color:white;padding:15px;border-radius:10px">
        <h2 style="margin:0">${price} €</h2>
      </div>
      <p style="font-size:12px;color:#6b7280;text-align:center">Votre facture est jointe à cet email.</p>`,
      `<div style="text-align:center;padding:10px 20px;font-size:13px;color:#374151">
        En cas de problème, veuillez contacter ce numéro : <b>06 34 18 06 08</b>
      </div>`
    );

    // =========================
    // HTML CHAUFFEUR
    // =========================
    const driverHtml = wrap(
      "#1d4ed8",
      "🚖 Nouvelle course à effectuer",
      `
      <p style="margin:5px 0"><b>📅 Date :</b> ${pickupDate}</p>
      <p style="margin:5px 0"><b>👤 Client :</b> ${nom}</p>
      <p style="margin:5px 0"><b>📞 Téléphone :</b> ${telephone}</p>
      <div style="background:#f9fafb;padding:15px;border-radius:10px;margin:15px 0">
        <p style="margin:5px 0"><b>📍 Départ :</b><br>${depart}</p>
        <p style="margin:5px 0"><b>📍 Arrivée :</b><br>${destination}</p>
        <p style="margin:5px 0"><b>📏 Distance :</b> ${distance} km</p>
      </div>
      <p style="margin:5px 0"><b>💳 Paiement :</b> ${paiementTexte}</p>
      <div style="margin-top:20px;text-align:center;background:${
        isCard(paymentMethod) ? "#16a34a" : "#f59e0b"
      };color:white;padding:15px;border-radius:10px">
        <h2 style="margin:0">${
          isCard(paymentMethod) ? "Déjà payé - rien à encaisser" : "À encaisser : " + price + " €"
        }</h2>
      </div>
      <p style="font-size:12px;color:#6b7280;text-align:center">Le bon de course est joint à cet email.</p>`
    );

    // =========================
    // ADMIN HTML
    // =========================
    const adminHtml = wrap(
      "#ef4444",
      "🚨 Nouvelle course",
      `
      <p><b>👤 Client :</b> ${nom}</p>
      <p><b>📞 Téléphone :</b> ${telephone}</p>
      <p><b>📧 Email :</b> ${email}</p>
      <hr>
      <p><b>📍 Trajet :</b></p>
      <p>${depart} → ${destination}</p>
      <hr>
      <p><b>💳 Paiement :</b> ${paiementTexte}</p>
      <div style="margin-top:15px;background:#16a34a;color:white;padding:12px;text-align:center;border-radius:10px">
        <h2 style="margin:0">${price} €</h2>
      </div>`
    );

    // =========================
    // PDF (client + chauffeur)
    // =========================
    const [clientPdf, driverPdf] = await Promise.all([
      generateReceipt({ ...data, pickupDate, ref, type: "client" }),
      generateReceipt({ ...data, pickupDate, ref, type: "driver" })
    ]);

    // =========================
    // ENVOIS (un échec n'empêche pas les autres)
    // =========================
    const jobs = [
      {
        name: "client",
        payload: {
          from: process.env.EMAIL_FROM,
          to: email,
          subject: "🚖 Réservation confirmée",
          html: clientHtml,
          attachments: [{ filename: `facture-${ref}.pdf`, content: clientPdf }]
        }
      },
      {
        name: "chauffeur",
        payload: {
          from: process.env.EMAIL_FROM,
          to: process.env.DRIVER_EMAIL || process.env.ADMIN_EMAIL,
          subject: `🚖 Nouvelle course - ${pickupDate}`,
          html: driverHtml,
          attachments: [{ filename: `bon-de-course-${ref}.pdf`, content: driverPdf }]
        }
      },
      {
        name: "admin",
        payload: {
          from: process.env.EMAIL_FROM,
          to: process.env.ADMIN_EMAIL,
          subject: "🚨 Nouvelle course",
          html: adminHtml
        }
      }
    ];

    // Envoi l'un après l'autre (Resend limite à ~2 requêtes/seconde)
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    for (const job of jobs) {
      let sent = false;

      for (let attempt = 1; attempt <= 3 && !sent; attempt++) {
        try {
          const res = await resend.emails.send(job.payload);

          if (res?.error) {
            console.error(
              `❌ EMAIL ${job.name} (essai ${attempt}) :`,
              res.error
            );
            await sleep(1200);
          } else {
            console.log(`✅ EMAIL ${job.name} envoyé → ${job.payload.to}`);
            sent = true;
          }
        } catch (e) {
          console.error(`❌ EMAIL ${job.name} (essai ${attempt}) :`, e);
          await sleep(1200);
        }
      }

      await sleep(700);
    }
  } catch (err) {
    console.error("❌ EMAIL ERROR:", err);
  }
}

module.exports = sendReservationEmail;
