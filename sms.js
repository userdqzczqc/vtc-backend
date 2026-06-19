// sms.js
const twilio = require("twilio");

// Remplace par tes identifiants Twilio
const accountSid = "TON_ACCOUNT_SID";
const authToken = "TON_AUTH_TOKEN";
const client = new twilio(accountSid, authToken);

/**
 * Envoie un SMS à un client
 * @param {string} to - numéro du client (+33XXXXXXXXX)
 * @param {string} nom - nom du client
 * @param {string} dep - départ
 * @param {string} arr - destination
 * @param {string} pickupDate - date et heure
 * @param {number} price - prix
 */
function sendReservationSMS(to, nom, dep, arr, pickupDate, price) {
  const message = `
Bonjour ${nom}, votre réservation a bien été prise en compte ✅
Date et heure : ${pickupDate}
Trajet : ${dep} → ${arr}
Prix : ${price}€
Merci pour votre confiance !
  `;

  return client.messages.create({
    body: message,
    from: "+1XXXXXXXXXX", // ton numéro Twilio
    to: to
  });
}

module.exports = sendReservationSMS;