const { Resend } = require("resend");
require("dotenv").config();

const resend = new Resend(process.env.RESEND_API_KEY);

const generateReceipt = require("./pdf"); // 👈 IMPORTANT

async function sendReservationEmail(data) {
  try {
    console.log("📧 EMAIL FUNCTION START");

    const {
      nom = "",
      email = "",
      telephone = "",
      depart = "",
      destination = "",
      pickupDate = "",
      price = 0,
      distance = "?",
      paymentMethod = ""
    } = data;

    if (!email) {
      console.log("❌ EMAIL CLIENT MANQUANT");
      return;
    }

    const paiementTexte =
      paymentMethod === "cash"
        ? "💵 Espèces (paiement au chauffeur)"
        : paymentMethod === "card" || paymentMethod === "stripe"
        ? "💳 Carte bancaire (Stripe déjà payé)"
        : "❓ Non renseigné";

    // =========================
    // REF FACTURE
    // =========================
    const ref = "FACT-" + Math.floor(100000 + Math.random() * 900000);

    // =========================
    // HTML CLIENT
    // =========================
    const clientHtml = `
<div style="background:#f4f6f8;padding:30px;font-family:Arial">

  <div style="max-width:600px;margin:auto;background:white;border-radius:14px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,0.1)">

    <!-- HEADER -->
    <div style="background:#111827;color:white;padding:20px;text-align:center">
      <h1 style="margin:0;font-size:20px">🚖 Réservation confirmée</h1>
      <p style="margin:5px 0 0;color:#9ca3af">Merci pour votre confiance</p>
    </div>

    <!-- BODY -->
    <div style="padding:20px">

      <p style="margin:0 0 10px">Bonjour <b>${nom}</b>,</p>

      <!-- TRAJET -->
      <div style="background:#f9fafb;padding:15px;border-radius:10px;margin:15px 0">
        <p style="margin:5px 0"><b>📍 Départ :</b><br>${depart}</p>
        <p style="margin:5px 0"><b>📍 Arrivée :</b><br>${destination}</p>
      </div>

      <!-- INFOS -->
      <p style="margin:5px 0"><b>📅 Date :</b> ${pickupDate}</p>
      <p style="margin:5px 0"><b>📞 Téléphone :</b> ${telephone}</p>

      <!-- PAIEMENT -->
      <p style="margin:5px 0"><b>💳 Paiement :</b> ${paiementTexte}</p>

      <!-- PRIX -->
      <div style="margin-top:20px;text-align:center;background:#16a34a;color:white;padding:15px;border-radius:10px">
        <h2 style="margin:0">${price} €</h2>
      </div>

    </div>

    <!-- FOOTER -->
    <div style="text-align:center;padding:10px;font-size:12px;color:#9ca3af">
      SASU AUBER - Service VTC
    </div>

  </div>
</div>
`;

    // =========================
    // ADMIN HTML
    // =========================
    const adminHtml = `
<div style="background:#0f172a;padding:30px;font-family:Arial">

  <div style="max-width:600px;margin:auto;background:white;border-radius:14px;overflow:hidden">

    <div style="background:#ef4444;color:white;padding:20px;text-align:center">
      <h1 style="margin:0">🚨 Nouvelle course</h1>
    </div>

    <div style="padding:20px">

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
      </div>

    </div>

  </div>
</div>
`;

    // =========================
    // PDF GENERATION
    // =========================
    const pdfBuffer = await generateReceipt({
      ...data,
      ref
    });

    // =========================
    // EMAIL CLIENT + PDF
    // =========================
    await resend.emails.send({
      from: process.env.EMAIL_FROM,
      to: email,
      subject: "🚖 Réservation confirmée",
      html: clientHtml,
      attachments: [
        {
          filename: `facture-${ref}.pdf`,
          content: pdfBuffer
        }
      ]
    });

    // =========================
    // EMAIL ADMIN
    // =========================
    await resend.emails.send({
      from: process.env.EMAIL_FROM,
      to: process.env.ADMIN_EMAIL,
      subject: "🚨 Nouvelle course",
      html: adminHtml
    });

    console.log("✅ EMAILS ENVOYÉS");
  } catch (err) {
    console.error("❌ EMAIL ERROR:", err);
  }
}

module.exports = sendReservationEmail;