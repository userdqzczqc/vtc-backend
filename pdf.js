const PDFDocument = require("pdfkit");
const path = require("path");
const fs = require("fs");

// =========================
// INFOS SOCIÉTÉ / CHAUFFEUR (à modifier ici si besoin)
// =========================
const COMPANY = {
  name: "SASU AUBER",
  address: "28 rue du Maréchal FOCH",
  city: "78112 SAINT-GERMAIN-EN-LAYE",
  evtc: "EVTC078170600",
  siret: "83364164000018",
  tva: "FR25833641640",
  email: "contact@my-resa.com",
  via: "my-resa.com"
};

const DRIVER = {
  name: "Mohamed Radi",
  plate: "HE141FA"
};

// =========================
// STYLE
// =========================
const C = {
  dark: "#111827",
  text: "#374151",
  muted: "#6b7280",
  line: "#e5e7eb",
  bg: "#f3f4f6",
  green: "#16a34a",
  blue: "#1d4ed8"
};

const M = 40; // marge
const W = 595.28 - M * 2; // largeur utile A4
const TVA_RATE = 0.1;

const eur = (n) => Number(n || 0).toFixed(2).replace(".", ",") + " €";
const isCard = (m) => m === "card" || m === "stripe";

function paymentLabel(m) {
  if (m === "cash") return "Espèces (au chauffeur)";
  if (isCard(m)) return "Carte bancaire (payé en ligne)";
  return "Non renseigné";
}

function nowParis() {
  const p = new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  })
    .formatToParts(new Date())
    .reduce((a, x) => ((a[x.type] = x.value), a), {});
  return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`;
}

// =========================
// BLOCS RÉUTILISABLES
// =========================
function header(doc, title, subtitle, ref, date) {
  const logo = path.join(__dirname, "public", "sasuauber.png");
  if (fs.existsSync(logo)) {
    doc.image(logo, M, 35, { width: 80 });
  }

  doc
    .font("Helvetica-Bold").fontSize(11).fillColor(C.dark)
    .text(COMPANY.name, M, 38, { width: W, align: "right" })
    .font("Helvetica").fontSize(8.5).fillColor(C.muted)
    .text(COMPANY.address, { width: W, align: "right" })
    .text(`${COMPANY.city}, France`, { width: W, align: "right" })
    .text(`SIRET : ${COMPANY.siret}`, { width: W, align: "right" })
    .text(`TVA : ${COMPANY.tva}`, { width: W, align: "right" })
    .text(COMPANY.email, { width: W, align: "right" });

  doc.rect(M, 135, W, 50).fill(C.dark);
  doc
    .font("Helvetica-Bold").fontSize(18).fillColor("white")
    .text(title, M + 18, subtitle ? 147 : 158, { width: W / 2, lineBreak: false });
  if (subtitle) {
    doc
      .font("Helvetica").fontSize(9).fillColor("#d1d5db")
      .text(subtitle, M + 18, 168, { width: W / 2, lineBreak: false });
  }
  doc
    .font("Helvetica-Bold").fontSize(10).fillColor("white")
    .text(`N° ${ref}`, M, 148, { width: W - 18, align: "right", lineBreak: false })
    .font("Helvetica").fontSize(9).fillColor("#d1d5db")
    .text(`Date : ${date}`, M, 166, { width: W - 18, align: "right", lineBreak: false });
}

// Carte avec lignes [{label, value, bold}] - hauteur calculée (adresses complètes)
function measureCard(doc, w, items) {
  let h = 36;
  items.forEach((it) => {
    doc.font("Helvetica").fontSize(9.5);
    if (it.label) h += 12;
    h += doc.heightOfString(it.value || "-", { width: w - 28 }) + 6;
  });
  return h + 6;
}

function drawCard(doc, x, y, w, h, title, items) {
  doc.roundedRect(x, y, w, h, 6).fill(C.bg);
  doc
    .font("Helvetica-Bold").fontSize(8).fillColor(C.muted)
    .text(title.toUpperCase(), x + 14, y + 12, { characterSpacing: 1, lineBreak: false });
  let ly = y + 30;
  items.forEach((it) => {
    if (it.label) {
      doc
        .font("Helvetica-Bold").fontSize(8).fillColor(C.muted)
        .text(it.label, x + 14, ly, { lineBreak: false });
      ly += 12;
    }
    doc
      .font(it.bold ? "Helvetica-Bold" : "Helvetica")
      .fontSize(it.bold ? 11 : 9.5)
      .fillColor(it.bold ? C.dark : C.text)
      .text(it.value || "-", x + 14, ly, { width: w - 28 });
    ly = doc.y + 6;
  });
}

function tableHeader(doc, y, cols) {
  doc.rect(M, y, W, 26).fill(C.dark);
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("white");
  cols.forEach((c) =>
    doc.text(c.label, c.x, y + 9, { width: c.w, align: c.align || "left", lineBreak: false })
  );
}

function row(doc, y, cols, values) {
  doc.font("Helvetica").fontSize(10).fillColor(C.text);
  cols.forEach((c, i) =>
    doc.text(values[i], c.x, y, { width: c.w, align: c.align || "left", lineBreak: false })
  );
  doc.moveTo(M, y + 30).lineTo(M + W, y + 30).lineWidth(0.7).stroke(C.line);
}

function footer(doc, text) {
  doc
    .font("Helvetica").fontSize(8).fillColor(C.muted)
    .text(text, M, 786, { width: W, align: "center", lineBreak: false })
    .text(
      `${COMPANY.name} - SIRET ${COMPANY.siret} - TVA ${COMPANY.tva} - ${COMPANY.evtc}`,
      M,
      799,
      { width: W, align: "center", lineBreak: false }
    );
}

// =========================
// PAGE 2 : INFORMATIONS (justification de réservation préalable)
// =========================
function infoSection(doc, y, title, rows) {
  doc.rect(M, y, W, 22).fill(C.bg);
  doc
    .font("Helvetica-Bold").fontSize(9).fillColor(C.dark)
    .text(title.toUpperCase(), M + 12, y + 7, { lineBreak: false, characterSpacing: 0.8 });
  y += 30;

  rows.forEach(([label, value]) => {
    const lw = 170;
    const vw = W - lw - 24;
    doc.font("Helvetica").fontSize(9.5);
    const h = Math.max(
      doc.heightOfString(label, { width: lw }),
      doc.heightOfString(value || "-", { width: vw })
    );
    doc
      .font("Helvetica").fontSize(9.5).fillColor(C.muted)
      .text(label, M + 12, y, { width: lw });
    doc
      .font("Helvetica-Bold").fontSize(9.5).fillColor(C.dark)
      .text(value || "-", M + 12 + lw + 12, y, { width: vw });
    y += h + 8;
    doc.moveTo(M + 12, y - 4).lineTo(M + W - 12, y - 4).lineWidth(0.5).stroke(C.line);
  });

  return y + 12;
}

function infoPage(doc, d) {
  doc.addPage();

  doc.rect(M, 40, W, 50).fill(C.dark);
  doc
    .font("Helvetica-Bold").fontSize(18).fillColor("white")
    .text("INFORMATION", M + 18, 55, { lineBreak: false });
  doc
    .font("Helvetica").fontSize(9).fillColor("#d1d5db")
    .text(`N° ${d.ref}`, M, 58, { width: W - 18, align: "right", lineBreak: false });

  let y = 110;

  y = infoSection(doc, y, "Tarification", [
    ["Montant brut (EUR, TVA 10 % incl.)", d.ttc.toFixed(2)],
    ["Montant net (EUR)", d.ht.toFixed(2)]
  ]);

  y = infoSection(doc, y, "Service de voiture de transport avec chauffeur", [
    ["Justification de la réservation préalable", "Article R3120-2 du Code des transports - Arrêté du 6 août 2025"]
  ]);

  y = infoSection(doc, y, "Exploitant de véhicules de transport avec chauffeur", [
    ["Société", COMPANY.name],
    ["Adresse", `${COMPANY.address}, ${COMPANY.city}`],
    ["N° EVTC", COMPANY.evtc]
  ]);

  y = infoSection(doc, y, "Voyage", [
    ["Conducteur", DRIVER.name],
    ["Passager", d.nom],
    ["Commande", d.commande],
    ["Prise en charge", d.pickupDate],
    ["Lieu de prise en charge", d.depart],
    ["Destination", d.destination],
    ["Distance", d.distance && d.distance !== "?" ? `${d.distance} km` : "-"]
  ]);

  y = infoSection(doc, y, "Tarifs", [
    ["Prix", "Prix communiqué avant la réservation."],
    ["Via", COMPANY.via]
  ]);

  infoSection(doc, y, "Chauffeur", [
    ["Nom", DRIVER.name],
    ["Plaque", DRIVER.plate]
  ]);

  footer(doc, "Document justificatif de réservation préalable");
}

// =========================
// GÉNÉRATION
// =========================
// data.type = "client" (facture) | "driver" (bon de commande)
function generateReceipt(data) {
  return new Promise((resolve, reject) => {
    // marge basse à 0 : évite qu'un texte du pied de page crée une page vide
    const doc = new PDFDocument({
      size: "A4",
      margins: { top: M, left: M, right: M, bottom: 0 }
    });
    const buffers = [];
    doc.on("data", (b) => buffers.push(b));
    doc.on("end", () => resolve(Buffer.concat(buffers)));
    doc.on("error", reject);

    try {
      const {
        type = "client",
        nom = "",
        email = "",
        telephone = "",
        depart = "",
        destination = "",
        pickupDate = "",
        price = 0,
        distance = "",
        paymentMethod = "",
        ref = "FACT-XXXX"
      } = data;

      // Le prix payé par le client est un prix TTC
      const ttc = Number(price) || 0;
      const ht = ttc / (1 + TVA_RATE);
      const tva = ttc - ht;
      const paid = isCard(paymentMethod);
      const driver = type === "driver";

      header(
        doc,
        driver ? "BON DE COMMANDE" : "FACTURE",
        driver ? "Document chauffeur" : "",
        ref,
        pickupDate
      );

      // ---- Cartes client / trajet (adresses complètes)
      const gap = 15;
      const cw = (W - gap) / 2;
      const clientItems = [
        { value: nom, bold: true },
        { value: telephone },
        { value: email }
      ];
      const tripItems = [
        { label: "DÉPART", value: depart },
        { label: "ARRIVÉE", value: destination }
      ];
      if (distance && distance !== "?") {
        tripItems.push({ label: "DISTANCE", value: `${distance} km` });
      }
      const ch = Math.max(
        measureCard(doc, cw, clientItems),
        measureCard(doc, cw, tripItems)
      );
      drawCard(doc, M, 205, cw, ch, "Client", clientItems);
      drawCard(doc, M + cw + gap, 205, cw, ch, "Trajet", tripItems);

      // ---- Tableau
      let y = 205 + ch + 22;
      if (driver) {
        const cols = [
          { label: "DÉTAIL", x: M + 12, w: 240 },
          { label: "PAIEMENT", x: 300, w: 150 },
          { label: "MONTANT TTC", x: 450, w: W - 410 - 12, align: "right" }
        ];
        tableHeader(doc, y, cols);
        row(doc, y + 40, cols, ["Course VTC", paymentLabel(paymentMethod), eur(ttc)]);
        y += 100;
      } else {
        const cols = [
          { label: "DESCRIPTION", x: M + 12, w: 240 },
          { label: "QTÉ", x: 300, w: 40, align: "center" },
          { label: "PRIX HT", x: 350, w: 80, align: "right" },
          { label: "TOTAL HT", x: 440, w: W - 400 - 12, align: "right" }
        ];
        tableHeader(doc, y, cols);
        row(doc, y + 40, cols, ["Course VTC avec chauffeur", "1", eur(ht), eur(ht)]);

        let ty = y + 95;
        const lx = 340;
        const lw = 120;
        const vx = 460;
        const vw = W - (vx - M);
        doc.font("Helvetica").fontSize(10).fillColor(C.muted);
        doc.text("Total HT", lx, ty, { width: lw, lineBreak: false });
        doc.text(eur(ht), vx, ty, { width: vw, align: "right", lineBreak: false });
        ty += 20;
        doc.text(`TVA (${TVA_RATE * 100} %)`, lx, ty, { width: lw, lineBreak: false });
        doc.text(eur(tva), vx, ty, { width: vw, align: "right", lineBreak: false });
        ty += 14;
        doc.moveTo(lx, ty + 4).lineTo(M + W, ty + 4).lineWidth(0.7).stroke(C.line);
        ty += 14;
        doc.font("Helvetica-Bold").fontSize(12).fillColor(C.dark);
        doc.text("Total TTC", lx, ty, { width: lw, lineBreak: false });
        doc.text(eur(ttc), vx, ty, { width: vw, align: "right", lineBreak: false });
        y = ty + 35;
      }

      // ---- Bloc statut / montant
      const boxColor = driver ? C.blue : paid ? C.green : C.dark;
      doc.roundedRect(M, y, W, 70, 8).fill(boxColor);

      let label, amount, sub;
      if (driver) {
        label = paid ? "DÉJÀ PAYÉ EN LIGNE" : "MONTANT À ENCAISSER";
        amount = paid ? eur(0) : eur(ttc);
        sub = paid
          ? `Course réglée par carte (${eur(ttc)}). Rien à encaisser.`
          : "À régler par le client en espèces à la fin de la course.";
      } else {
        label = paid ? "FACTURE ACQUITTÉE" : "SOLDE À RÉGLER";
        amount = paid ? eur(0) : eur(ttc);
        sub = paid
          ? "Payée par carte bancaire. Merci pour votre confiance."
          : "À régler en espèces auprès du chauffeur.";
      }

      doc
        .font("Helvetica-Bold").fontSize(11).fillColor("white")
        .text(label, M + 20, y + 16, { width: 300, lineBreak: false });
      doc
        .font("Helvetica").fontSize(9).fillColor("#e5e7eb")
        .text(sub, M + 20, y + 38, { width: 330, lineBreak: false });
      doc
        .font("Helvetica-Bold").fontSize(24).fillColor("white")
        .text(amount, M, y + 22, { width: W - 20, align: "right", lineBreak: false });

      footer(
        doc,
        driver
          ? "Document interne - à usage du chauffeur"
          : "Merci d'avoir choisi nos services."
      );

      // ---- Page 2 : informations
      infoPage(doc, {
        ref,
        nom,
        depart,
        destination,
        pickupDate,
        distance,
        ttc,
        ht,
        commande: data.commande || nowParis()
      });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = generateReceipt;
