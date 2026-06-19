"use strict";

// =====================
// GLOBALS
// =====================
let departureInput, arrivalInput;
let distanceInput, priceValue, paymentMethod;
let currentKm = 0;

// =====================
// CLEAN PHONE + INIT
// =====================
document.addEventListener("DOMContentLoaded", () => {
  const payBtn = document.getElementById("payBtn");
  const whatsappBtn = document.getElementById("whatsappBtn");

  if (payBtn && whatsappBtn) {
    payBtn.addEventListener("click", () => {
      const nom = document.getElementById("nom")?.value || "";
      const depart = departureInput?.value || "";
      const arrival = arrivalInput?.value || "";
      const price = priceValue?.innerText || "";

      const message = `Bonjour, je suis ${nom}. Réservation : ${depart} → ${arrival} pour ${price}`;

      whatsappBtn.href = `https://wa.me/33634180608?text=${encodeURIComponent(message)}`;
    });
  }

  // INIT DOM
  departureInput = document.getElementById("departure-input");
  arrivalInput = document.getElementById("arrival-input");
  distanceInput = document.getElementById("trip-distance");
  priceValue = document.getElementById("price-estimate-value");
  paymentMethod = document.getElementById("payment-method");

  const payBtn = document.getElementById("payBtn");
  if (payBtn) payBtn.addEventListener("click", handlePayment);

  if (departureInput && arrivalInput) {
    departureInput.addEventListener("input", updateEstimate);
    arrivalInput.addEventListener("input", updateEstimate);
  }

  // 🔥 DATE MIN (interdit passé)
  const dateInput = document.getElementById("pickup-date");

  if (dateInput) {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    dateInput.min = now.toISOString().slice(0, 16);
  }

  console.log("Booking form OK");
});

// =====================
// GOOGLE AUTOCOMPLETE
// =====================
function initGoogleAutocomplete() {
  departureInput = document.getElementById("departure-input");
  arrivalInput = document.getElementById("arrival-input");

  if (!departureInput || !arrivalInput) return;

  new google.maps.places.Autocomplete(departureInput, {
    componentRestrictions: { country: "fr" }
  });

  new google.maps.places.Autocomplete(arrivalInput, {
    componentRestrictions: { country: "fr" }
  });
}

window.initGoogleAutocomplete = initGoogleAutocomplete;

// =====================
  // WHATSAPP
  // =====================
 const whatsappBtn = document.getElementById("whatsappBtn");

if (payBtn && whatsappBtn) {
  payBtn.addEventListener("click", () => {

    const nom = document.getElementById("nom")?.value || "";
    const depart = departureInput?.value || "";
    const arrival = arrivalInput?.value || "";
    const price = priceValue?.innerText || "";

    const message = `Bonjour, je suis ${nom}. Réservation : ${depart} → ${arrival} pour ${price}`;

    const url = `https://wa.me/33634180608?text=${encodeURIComponent(message)}`;

    whatsappBtn.href = url;
  });
}

// =====================
// CHAMP ROUGE
// =====================
function setError(el) {
  if (!el) return;
  el.classList.add("border-red-500", "ring-2", "ring-red-400");
}

function clearError(el) {
  if (!el) return;
  el.classList.remove("border-red-500", "ring-2", "ring-red-400");
}

// =====================
// VALIDATION
// =====================
function validate() {
  const fields = [
    "nom",
    "telephone",
    "email",
    "departure-input",
    "arrival-input",
    "pickup-date"
  ];

  let ok = true;

  fields.forEach(id => {
    const el = document.getElementById(id);

    if (!el || !el.value.trim()) {
      ok = false;
      setError(el);
    } else {
      clearError(el);
    }
  });

  return ok;
}

// =====================
// DISTANCE
// =====================
async function getDistance(depart, arrival) {
  return new Promise((resolve, reject) => {
    const service = new google.maps.DistanceMatrixService();

    service.getDistanceMatrix(
      {
        origins: [depart],
        destinations: [arrival],
        travelMode: google.maps.TravelMode.DRIVING,
        unitSystem: google.maps.UnitSystem.METRIC
      },
      (res, status) => {
        if (status !== "OK") return reject(status);

        const el = res.rows?.[0]?.elements?.[0];

        if (!el || el.status !== "OK" || !el.distance) {
          return reject("No distance");
        }

        resolve(el.distance.value / 1000);
      }
    );
  });
}

// =====================
// PRICE
// =====================
function calculatePrice(km) {
  const base = 5;
  const perKm = 2;

  if (!km || km <= 0) return 0;
  if (km > 200) return 0;

  return Math.round(base + km * perKm);
}

// =====================
// UPDATE ESTIMATE
// =====================
async function updateEstimate() {
  const dep = departureInput?.value?.trim();
  const arr = arrivalInput?.value?.trim();

  if (!dep || !arr) return;

  try {
    const km = await getDistance(dep, arr);

    if (!km || km <= 0) throw new Error("Invalid distance");

    currentKm = km;

    const price = calculatePrice(km);

    if (distanceInput) distanceInput.value = km.toFixed(1);
    if (priceValue) priceValue.textContent = price + "€";

  } catch (err) {
    console.log("Distance error:", err);

    currentKm = 0;
    if (distanceInput) distanceInput.value = "";
    if (priceValue) priceValue.textContent = "Calcul impossible";
  }
}
// =====================
// HANDLE PAYMENT
// =====================
async function handlePayment(e) {
  e.preventDefault();

  const nomEl = document.getElementById("nom");
  const telEl = document.getElementById("telephone");
  const emailEl = document.getElementById("email");
  const depEl = document.getElementById("departure-input");
  const arrEl = document.getElementById("arrival-input");
  const dateEl = document.getElementById("pickup-date");
  
  const km = currentKm;

if (!km || km < 0.05) {
  alert("Distance non calculée, veuillez réessayer");
  return;
}
const price = calculatePrice(km);

  // 🔴 RESET ERREURS (DATE INCLUSE)
  [nomEl, telEl, emailEl, depEl, arrEl, dateEl].forEach(clearError);

  if (!validate()) {
    alert("Champs manquants");
    return;
  }

  const nom = nomEl.value.trim();
  const telephone = telEl.value.trim();
  const email = emailEl.value.trim();
  const dep = depEl.value.trim();
  const arr = arrEl.value.trim();
  const pickupDate = dateEl.value;

  // 🔥 DATE CHECK + CHAMP ROUGE
  const now = new Date();
  now.setSeconds(0, 0);

  if (!pickupDate || selected < now) {
    setError(dateEl);
    alert("Date invalide");
    return;
  }

  const km = currentKm;

  if (!km || km < 0.05 || km > 200) {
    setError(depEl);
    setError(arrEl);
    alert("Distance invalide");
    return;
  }

  const price = calculatePrice(km);

  // 💰 CASH
  if (paymentMethod?.value === "cash") {
    const res = await fetch("https://mon-backend-vtc.onrender.com/api/reservations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nom,
        telephone,
        email,
        depart: dep,
        destination: arr,
        distance: km,
        pickupDate,
        price,
        paymentMethod: "cash",
        status: "pending"
      })
    });

    if (!res.ok) {
      alert("Erreur réservation");
      return;
    }

    window.location.href = "/success.html";
    return;
  }

  // 💳 STRIPE
  const resStripe = await fetch(
    "https://mon-backend-vtc.onrender.com/create-checkout-session",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nom,
        email,
        distance: km,
        pickupDate,
        price
      })
    }
  );

  if (!resStripe.ok) {
    alert("Erreur Stripe");
    return;
  }

  const data = await resStripe.json();

  if (data.url) {
    window.location.href = data.url;
  } else {
    alert("Erreur paiement");
  }
}