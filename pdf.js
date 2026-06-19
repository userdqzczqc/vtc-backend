const PDFDocument = require("pdfkit");
const path = require("path");

function generateReceipt(data) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 40 });

    const buffers = [];
    doc.on("data", buffers.push.bind(buffers));
    doc.on("end", () => resolve(Buffer.concat(buffers)));
    doc.on("error", reject);

    const {
      nom = "",
      email = "",
      telephone = "",
      depart = "",
      destination = "",
      pickupDate = "",
      price = 0,
      ref = "FACT-XXXX"
    } = data;

    const totalHT = Number(price) || 0;
    const tva = totalHT * 0.1;
    const totalTTC = totalHT + tva;

    // =========================
    // LOGO
    // =========================
    doc.image(
      path.join(__dirname, "public", "sasuauber.png"),
      40,
      30,
      { width: 90 }
    );

    // =========================
    // HEADER DROITE
    // =========================
    doc
      .fontSize(12)
      .fillColor("#111827")
      .text("SASU AUBER", 350, 40, { align: "right" });

    doc
      .fontSize(9)
      .fillColor("#6b7280")
      .text("28 rue du Maréchal Foch", 350, 55, { align: "right" })
      .text("78112 Saint-Germain-en-Laye", 350, 68, { align: "right" })
      .text("France", 350, 81, { align: "right" })
      .text("SIRET : 83364164000018", 350, 95, { align: "right" })
      .text("TVA : FR25833641640", 350, 108, { align: "right" })
      .text("contact@my-resa.com", 350, 121, { align: "right" });

    // =========================
    // TITRE
    // =========================
    doc
      .fontSize(18)
      .fillColor("#111827")
      .text("FACTURE", 40, 150);

    doc
      .fontSize(10)
      .fillColor("#6b7280")
      .text(`N° ${ref}`, 40, 175)
      .text(`Date : ${pickupDate}`, 40, 190);

    // =========================
    // CLIENT
    // =========================
    doc
      .fontSize(11)
      .fillColor("#111827")
      .text("CLIENT", 40, 230);

    doc
      .fontSize(10)
      .fillColor("#374151")
      .text(nom, 40, 250)
      .text(telephone, 40, 265)
      .text(email, 40, 280);

    // =========================
    // TRAJET
    // =========================
    doc
      .fontSize(11)
      .fillColor("#111827")
      .text("TRAJET", 300, 230);

    doc
      .fontSize(10)
      .fillColor("#374151")
      .text(depart, 300, 250)
      .text("↓", 300, 265)
      .text(destination, 300, 280);

    // =========================
    // LIGNE
    // =========================
    doc
      .moveTo(40, 320)
      .lineTo(550, 320)
      .stroke("#e5e7eb");

    // =========================
    // TABLE HEADER
    // =========================
    doc
      .fontSize(10)
      .fillColor("#111827")
      .text("SERVICE", 40, 340)
      .text("QTÉ", 300, 340)
      .text("PRIX", 380, 340)
      .text("TOTAL", 460, 340);

    doc
      .moveTo(40, 360)
      .lineTo(550, 360)
      .stroke("#e5e7eb");

    // =========================
    // SERVICE
    // =========================
    doc
      .fillColor("#374151")
      .text("Course VTC avec chauffeur", 40, 380);

    doc.text("1", 300, 380);
    doc.text(`${totalHT.toFixed(2)} €`, 380, 380);
    doc.text(`${totalHT.toFixed(2)} €`, 460, 380);

    // =========================
    // TOTALS
    // =========================
    doc
      .moveTo(40, 420)
      .lineTo(550, 420)
      .stroke("#e5e7eb");

    doc
      .fontSize(10)
      .fillColor("#6b7280")
      .text("Sous-total", 380, 440)
      .text(`${totalHT.toFixed(2)} €`, 460, 440);

    doc.text("TVA (10%)", 380, 460);
    doc.text(`${tva.toFixed(2)} €`, 460, 460);

    doc
      .fontSize(12)
      .fillColor("#111827")
      .text("TOTAL TTC", 380, 490);

    doc.text(`${totalTTC.toFixed(2)} €`, 460, 490);

    // =========================
    // FOOTER BOX
    // =========================
    doc
      .rect(40, 540, 510, 50)
      .fill("#111827");

    doc
      .fillColor("white")
      .fontSize(14)
      .text("SOLDE À PAYER", 60, 555);

    doc
      .fontSize(20)
      .text(`${totalTTC.toFixed(2)} €`, 380, 550);

    doc.end();
  });
}

module.exports = generateReceipt;