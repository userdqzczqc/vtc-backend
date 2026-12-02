"use strict";

/* =========================
   CONFIG
========================= */

const API_URL =
    location.hostname === "localhost" || location.hostname === "127.0.0.1"
        ? "http://localhost:5000"
        : "https://vtc-backend-gq26.onrender.com";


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


    if(payBtn){

        payBtn.addEventListener(
            "click",
            handlePayment
        );

    }


    /* =========================
       BOUTON GPS
    ========================= */

    const locationBtn =
        document.getElementById("locationBtn");


    if(locationBtn){

        locationBtn.addEventListener(
            "click",
            useCurrentLocation
        );

    }


    console.log("✅ Booking JS chargé");

});



/* =========================
   LOCALISATION GPS
========================= */

function useCurrentLocation(){

    const locationBtn =
        document.getElementById("locationBtn");


    if(!navigator.geolocation){

        alert(
            "La géolocalisation n'est pas disponible sur votre appareil."
        );

        return;

    }


    locationBtn.disabled = true;
    locationBtn.innerHTML = "⏳";


    navigator.geolocation.getCurrentPosition(

        async (position) => {

            const lat =
                position.coords.latitude;

            const lng =
                position.coords.longitude;


            try{

                /*
                 * Google Geocoder :
                 * coordonnées GPS → adresse
                 */

                const geocoder =
                    new google.maps.Geocoder();


                const result =
                    await geocoder.geocode({

                        location: {
                            lat: lat,
                            lng: lng
                        }

                    });


                if(
                    !result.results ||
                    !result.results.length
                ){

                    throw new Error(
                        "Adresse introuvable"
                    );

                }


                const address =
                    result.results[0];


                /*
                 * Remplit le champ Départ
                 */

                departureInput.value =
                    address.formatted_address;


                /*
                 * Crée un departurePlace
                 * compatible avec ton système Google
                 */

                departurePlace = {

                    formatted_address:
                        address.formatted_address,

                    geometry: {

                        location:
                            address.geometry.location

                    }

                };


                /*
                 * Informe les autres systèmes
                 * que le champ a changé
                 */

                departureInput.dispatchEvent(
                    new Event(
                        "input",
                        {
                            bubbles: true
                        }
                    )
                );


                departureInput.dispatchEvent(
                    new Event(
                        "change",
                        {
                            bubbles: true
                        }
                    )
                );


                /*
                 * Si l'arrivée est déjà choisie,
                 * on recalcule immédiatement
                 */

                if(arrivalPlace){

                    updateEstimate();

                }


                console.log(
                    "📍 Position actuelle :",
                    address.formatted_address
                );


            }
            catch(error){

                console.error(
                    "Erreur adresse GPS :",
                    error
                );


                alert(
                    "Impossible de trouver votre adresse."
                );

            }


            locationBtn.disabled = false;
            locationBtn.innerHTML = "📍";

        },


        (error) => {

            locationBtn.disabled = false;
            locationBtn.innerHTML = "📍";


            switch(error.code){

                case error.PERMISSION_DENIED:

    alert(
        "GPS : code " +
        error.code +
        " - " +
        error.message
    );

    break;


                case error.POSITION_UNAVAILABLE:

                    alert(
                        "Votre position est actuellement indisponible."
                    );

                    break;


                case error.TIMEOUT:

                    alert(
                        "La récupération de votre position a pris trop de temps."
                    );

                    break;


                default:

                    alert(
                        "Impossible de récupérer votre position."
                    );

            }

        },


        {

            enableHighAccuracy: true,

            timeout: 10000,

            maximumAge: 0

        }

    );

}





/* =========================
   GOOGLE AUTOCOMPLETE
========================= */

function initGoogleAutocomplete(){


    if(!departureInput || !arrivalInput){

        console.log("Inputs Google absents");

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

}



window.initGoogleAutocomplete =
    initGoogleAutocomplete;





/* =========================
   DISTANCE GOOGLE
========================= */

function getDistance(){

    return new Promise(
        (resolve, reject) => {


            if(
                !departurePlace?.geometry ||
                !arrivalPlace?.geometry
            ){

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


                if(status !== "OK"){

                    reject(status);

                    return;

                }



                const element =
                    response.rows[0]
                    ?.elements[0];



                if(
                    !element ||
                    element.status !== "OK"
                ){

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

}





/* =========================
   TARIF VTC
========================= */

function calculatePrice(km){

    km = Number(km);


    if(!km || km <= 0){

        return 0;

    }


    let price;


    // Courses interdites avant 2km
    if(km < 2){

        return null;

    }


    if(km <= 5){

        price = 12;

    }


    else if(km <= 10){

        price =
            12 + ((km - 5) * 2);

    }


    else if(km <= 20){

        price =
            22 + ((km - 10) * 2);

    }


    else {

        price =
            42 + ((km - 20) * 2);

    }


    return Math.round(price);

}





/* =========================
   CALCUL PRIX
========================= */

async function updateEstimate(){


    if(
        !departurePlace ||
        !arrivalPlace
    ){

        return;

    }



    try{


        const km =
            await getDistance();


        currentKm = km;



        if(distanceInput){

            distanceInput.value =
                km.toFixed(1);

        }



        const price =
            calculatePrice(km);



        if(price === null){

            priceValue.innerText =
                "Course indisponible";


            priceValue.classList.add(
                "text-red-500"
            );


            return;

        }



        priceValue.classList.remove(
            "text-red-500"
        );



        priceValue.innerText =
            price + "€";



        console.log(
            "Distance:",
            km,
            "Prix:",
            price
        );


    }

    catch(error){

        console.log(
            "Erreur distance:",
            error
        );

    }

}





/* =========================
   PAIEMENT
========================= */

async function handlePayment(e){

    e.preventDefault();



    if(!currentKm){

        alert(
            "Veuillez sélectionner les adresses Google Maps"
        );

        return;

    }



    if(currentKm < 2){

        alert(
            "Les courses de moins de 2 km ne sont pas disponibles."
        );

        return;

    }



    const price =
        calculatePrice(currentKm);



    const nom =
        document.getElementById("nom")
        ?.value.trim();



    const telephone =
        document.getElementById("telephone")
        ?.value.trim();



    const email =
        document.getElementById("email")
        ?.value.trim();



    const pickupDate =
        document.getElementById("pickup-date")
        ?.value;



    if(!pickupDate){

        alert(
            "Choisissez une date"
        );

        return;

    }



    const depart =
        departurePlace.formatted_address;



    const destination =
        arrivalPlace.formatted_address;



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





    /* =========================
       ESPÈCES
    ========================= */

    if(paymentMethod.value === "cash"){


        const response =
            await fetch(
                `${API_URL}/api/reservations`,
                {

                    method: "POST",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body: JSON.stringify({

                        ...reservation,

                        paymentMethod:
                            "cash",

                        status:
                            "pending"

                    })

                }
            );



        if(response.ok){

            window.location.href =
                "/success.html";

        }

        else{

            alert(
                "Erreur réservation, veuillez compléter le formulaire."
            );

        }


        return;

    }





    /* =========================
       STRIPE
    ========================= */

    try{


        const response =
            await fetch(
                `${API_URL}/create-checkout-session`,
                {

                    method: "POST",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body: JSON.stringify({

                        price,

                        email

                    })

                }
            );



        const data =
            await response.json();



        if(data.url){

            window.location.href =
                data.url;

        }

        else{

            alert(
                "Erreur Stripe"
            );

        }


    }

    catch(error){

        console.log(error);


        alert(
            "Impossible de contacter le paiement"
        );

    }

}





/* =========================
   WHATSAPP
========================= */

const whatsappBtn =
    document.getElementById("whatsappBtn");


if(whatsappBtn){

    whatsappBtn.addEventListener(
        "click",
        () => {


            const nom =
                document.getElementById("nom")
                ?.value || "";



            const message =

`Bonjour, je souhaite réserver une course.

Nom :
${nom}

Départ :
${departurePlace?.formatted_address || ""}

Arrivée :
${arrivalPlace?.formatted_address || ""}

Prix estimé :
${priceValue?.innerText || ""}`;



            whatsappBtn.href =
                "https://wa.me/33634180608?text="
                +
                encodeURIComponent(message);


        }
    );

}
