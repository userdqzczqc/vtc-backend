"use strict";

/* =========================
CONFIG
========================= */

const API_URL = "https://vtc-backend-gq26.onrender.com";

/* =========================
VARIABLES
========================= */

let departureInput;
let arrivalInput;

let distanceInput;
let priceValue;
let paymentMethod;

let departurePlace = null;
let arrivalPlace = null;

let currentKm = 0;

/* =========================
INIT
========================= */

document.addEventListener("DOMContentLoaded", () => {

```
departureInput =
    document.getElementById("departure-input");

arrivalInput =
    document.getElementById("arrival-input");

distanceInput =
    document.getElementById("trip-distance");

priceValue =
    document.getElementById("price-estimate-value");

paymentMethod =
    document.getElementById("payment-method");


const payBtn =
    document.getElementById("payBtn");


if (payBtn) {

    payBtn.addEventListener(
        "click",
        handlePayment
    );

}


console.log("✅ Booking JS chargé");
```

});

/* =========================
GOOGLE AUTOCOMPLETE
========================= */

function initGoogleAutocomplete() {

```
if (!departureInput || !arrivalInput) {

    console.log(
        "Inputs Google absents"
    );

    return;
}


const options = {

    componentRestrictions: {
        country: "fr"
    },

    fields: [
        "formatted_address",
        "geometry"
    ]

};


const departureAutocomplete =
    new google.maps.places.Autocomplete(
        departureInput,
        options
    );


const arrivalAutocomplete =
    new google.maps.places.Autocomplete(
        arrivalInput,
        options
    );


departureAutocomplete.addListener(
    "place_changed",
    () => {

        departurePlace =
            departureAutocomplete.getPlace();

        updateEstimate();

    }
);


arrivalAutocomplete.addListener(
    "place_changed",
    () => {

        arrivalPlace =
            arrivalAutocomplete.getPlace();

        updateEstimate();

    }
);
```

}

window.initGoogleAutocomplete =
initGoogleAutocomplete;

/* =========================
DISTANCE GOOGLE
========================= */

function getDistance() {

```
return new Promise(
    (resolve, reject) => {

        if (
            !departurePlace?.geometry ||
            !arrivalPlace?.geometry
        ) {

            reject(
                "Adresse Google invalide"
            );

            return;
        }


        const service =
            new google.maps.DistanceMatrixService();


        service.getDistanceMatrix({

            origins: [
                departurePlace.geometry.location
            ],

            destinations: [
                arrivalPlace.geometry.location
            ],

            travelMode:
                google.maps.TravelMode.DRIVING,

            unitSystem:
                google.maps.UnitSystem.METRIC

        },

        (response, status) => {

            if (status !== "OK") {

                reject(status);

                return;
            }


            const element =
                response.rows[0]
                    ?.elements[0];


            if (
                !element ||
                element.status !== "OK"
            ) {

                reject(
                    "Distance impossible"
                );

                return;
            }


            resolve(
                element.distance.value / 1000
            );

        });

    }
);
```

}

/* =========================
TARIF VTC
========================= */

function calculatePrice(km) {

```
km = Number(km);


if (!km || km <= 0) {

    return 0;

}


// Course interdite avant 2 km

if (km < 2) {

    return null;

}


let price;


if (km <= 5) {

    price = 12;

}

else if (km <= 10) {

    price =
        12 + ((km - 5) * 2);

}

else if (km <= 20) {

    price =
        22 + ((km - 10) * 2);

}

else {

    price =
        42 + ((km - 20) * 2);

}


return Math.round(price);
```

}

/* =========================
CALCUL PRIX
========================= */

async function updateEstimate() {

```
if (
    !departurePlace ||
    !arrivalPlace
) {

    return;

}


try {

    const km =
        await getDistance();


    currentKm = km;


    if (distanceInput) {

        distanceInput.value =
            km.toFixed(1);

    }


    const price =
        calculatePrice(km);


    if (price === null) {

        if (priceValue) {

            priceValue.innerText =
                "Course indisponible";

            priceValue.classList.add(
                "text-red-500"
            );

        }

        return;

    }


    if (priceValue) {

        priceValue.classList.remove(
            "text-red-500"
        );

        priceValue.innerText =
            price + "€";

    }


    console.log(
        "Distance:",
        km,
        "Prix:",
        price
    );

}

catch (error) {

    console.error(
        "Erreur distance:",
        error
    );

}
```

}

/* =========================
TELEPHONE
========================= */

function normalizeFrenchPhone(phone) {

```
if (!phone) {

    return "";

}


let normalized =
    String(phone)
        .trim()
        .replace(/[\s.\-()]/g, "");


// +33 6xxxxxxxx
// devient 06xxxxxxxx

if (normalized.startsWith("+33")) {

    normalized =
        "0" +
        normalized.substring(3);

}


// 0033 6xxxxxxxx
// devient 06xxxxxxxx

else if (
    normalized.startsWith("0033")
) {

    normalized =
        "0" +
        normalized.substring(4);

}


return normalized;
```

}

function isValidFrenchPhone(phone) {

```
const normalized =
    normalizeFrenchPhone(phone);


return /^(0[1-9])[0-9]{8}$/
    .test(normalized);
```

}

/* =========================
PAIEMENT
========================= */

async function handlePayment(e) {

```
e.preventDefault();


/* =========================
   ADRESSES
========================= */

if (!currentKm) {

    alert(
        "Veuillez sélectionner les adresses Google Maps."
    );

    return;

}


if (
    !departurePlace?.formatted_address ||
    !arrivalPlace?.formatted_address
) {

    alert(
        "Veuillez sélectionner une adresse valide dans les suggestions Google Maps."
    );

    return;

}


if (currentKm < 2) {

    alert(
        "Les courses de moins de 2 km ne sont pas disponibles."
    );

    return;

}


/* =========================
   PRIX
========================= */

const price =
    calculatePrice(currentKm);


if (
    price === null ||
    !price ||
    price <= 0
) {

    alert(
        "Impossible de calculer le prix de la course."
    );

    return;

}


/* =========================
   CLIENT
========================= */

const nom =
    document.getElementById("nom")
        ?.value.trim();


const telephoneInput =
    document.getElementById("telephone")
        ?.value.trim();


const email =
    document.getElementById("email")
        ?.value.trim();


const pickupDate =
    document.getElementById("pickup-date")
        ?.value;


if (!nom) {

    alert(
        "Veuillez renseigner votre nom."
    );

    return;

}


if (!telephoneInput) {

    alert(
        "Veuillez renseigner votre numéro de téléphone."
    );

    return;

}


const telephone =
    normalizeFrenchPhone(
        telephoneInput
    );


if (
    !isValidFrenchPhone(
        telephone
    )
) {

    alert(
        "Veuillez renseigner un numéro de téléphone français valide.\n\nExemple : 06 12 34 56 78"
    );

    return;

}


if (!email) {

    alert(
        "Veuillez renseigner votre adresse email."
    );

    return;

}


if (!pickupDate) {

    alert(
        "Choisissez une date."
    );

    return;

}


/* =========================
   MOYEN DE PAIEMENT
========================= */

if (!paymentMethod) {

    alert(
        "Le moyen de paiement est introuvable."
    );

    console.error(
        "❌ #payment-method introuvable"
    );

    return;

}


const selectedPayment =
    paymentMethod.value;


console.log(
    "💳 Moyen de paiement :",
    selectedPayment
);


if (!selectedPayment) {

    alert(
        "Veuillez choisir un moyen de paiement."
    );

    return;

}


/* =========================
   ADRESSES
========================= */

const depart =
    departurePlace.formatted_address;


const destination =
    arrivalPlace.formatted_address;


/* =========================
   RESERVATION
========================= */

const reservation = {

    nom,

    telephone,

    email,

    depart,

    destination,

    distance:
        Math.ceil(currentKm),

    pickupDate,

    price

};


console.log(
    "📦 Données réservation :",
    reservation
);


/* =====================================================
   ESPÈCES
===================================================== */

if (selectedPayment === "cash") {

    console.log(
        "💶 Envoi réservation espèces vers Render..."
    );


    try {

        const response =
            await fetch(
                `${API_URL}/api/reservations`,
                {

                    method: "POST",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body:
                        JSON.stringify({

                            ...reservation,

                            paymentMethod:
                                "cash",

                            status:
                                "pending"

                        })

                }
            );


        const data =
            await response
                .json()
                .catch(
                    () => ({})
                );


        console.log(
            "📥 Réponse Render :",
            response.status,
            data
        );


        /* =========================
           SUCCÈS
        ========================= */

        if (response.ok) {

            console.log(
                "✅ Réservation espèces enregistrée"
            );


            window.location.href =
                "/success.html";


            return;

        }


        /* =========================
           ERREUR
        ========================= */

        console.error(
            "❌ Render refuse la réservation :",
            data
        );


        alert(
            data.error ||
            `Erreur réservation (${response.status})`
        );


    }

    catch (error) {

        console.error(
            "❌ Erreur connexion Render :",
            error
        );


        alert(
            "Impossible de contacter le serveur de réservation."
        );

    }


    return;

}


/* =====================================================
   STRIPE
===================================================== */

if (selectedPayment === "card") {

    console.log(
        "💳 Ouverture de Stripe..."
    );


    try {

        const response =
            await fetch(
                `${API_URL}/create-checkout-session`,
                {

                    method: "POST",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body:
                        JSON.stringify({

                            price,

                            email

                        })

                }
            );


        const data =
            await response
                .json()
                .catch(
                    () => ({})
                );


        console.log(
            "📥 Réponse Stripe :",
            response.status,
            data
        );


        if (
            response.ok &&
            data.url
        ) {

            window.location.href =
                data.url;

            return;

        }


        console.error(
            "❌ Erreur Stripe :",
            data
        );


        alert(
            data.error ||
            "Erreur lors de l'ouverture du paiement Stripe."
        );

    }

    catch (error) {

        console.error(
            "❌ Erreur Stripe :",
            error
        );


        alert(
            "Impossible de contacter Stripe."
        );

    }


    return;

}


/* =========================
   PAIEMENT INCONNU
========================= */

alert(
    "Moyen de paiement non reconnu."
);
```

}

/* =========================
WHATSAPP
========================= */

document.addEventListener(
"DOMContentLoaded",
() => {

```
    const whatsappBtn =
        document.getElementById(
            "whatsappBtn"
        );


    if (!whatsappBtn) {

        return;

    }


    whatsappBtn.addEventListener(
        "click",
        () => {

            const nom =
                document.getElementById(
                    "nom"
                )?.value || "";


            const message =
```

`Bonjour, je souhaite réserver une course.

Nom :
${nom}

Départ :
${departurePlace?.formatted_address || ""}

Arrivée :
${arrivalPlace?.formatted_address || ""}

Prix estimé :
${priceValue?.innerText || ""}`;

```
            whatsappBtn.href =
                "https://wa.me/33634180608?text=" +
                encodeURIComponent(
                    message
                );

        }
    );

}
```

);
