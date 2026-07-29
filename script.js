"use strict";

/* =====================
   CONFIG
===================== */

const API_URL = "https://vtc-backend-gq26.onrender.com";


/* =====================
   GLOBALS
===================== */

let departureInput;
let arrivalInput;

let distanceInput;
let priceValue;
let paymentMethod;

let departurePlace = null;
let arrivalPlace = null;

let currentKm = 0;


/* =====================
   INIT
===================== */

document.addEventListener("DOMContentLoaded", () => {


    departureInput = document.getElementById("departure-input");
    arrivalInput = document.getElementById("arrival-input");

    distanceInput = document.getElementById("trip-distance");
    priceValue = document.getElementById("price-estimate-value");

    paymentMethod = document.getElementById("payment-method");


    const payBtn = document.getElementById("payBtn");


    if(payBtn){
        payBtn.addEventListener("click", handlePayment);
    }


    console.log("Booking OK");

});



/* =====================
 GOOGLE AUTOCOMPLETE
===================== */


function initGoogleAutocomplete(){


    if(!departureInput || !arrivalInput){
        console.log("Google input absent");
        return;
    }



    const options = {

        componentRestrictions:{
            country:"fr"
        },

        fields:[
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
        ()=>{

            departurePlace =
            departureAutocomplete.getPlace();


            updateEstimate();

        }
    );



    arrivalAutocomplete.addListener(
        "place_changed",
        ()=>{

            arrivalPlace =
            arrivalAutocomplete.getPlace();


            updateEstimate();

        }
    );

}


window.initGoogleAutocomplete =
initGoogleAutocomplete;





/* =====================
 DISTANCE GOOGLE
===================== */


function getDistance(){


    return new Promise((resolve,reject)=>{


        if(
            !departurePlace?.geometry ||
            !arrivalPlace?.geometry
        ){

            reject("Adresse invalide");
            return;

        }



        const service =
        new google.maps.DistanceMatrixService();



        service.getDistanceMatrix({

            origins:[
                departurePlace.geometry.location
            ],

            destinations:[
                arrivalPlace.geometry.location
            ],

            travelMode:
            google.maps.TravelMode.DRIVING,


            unitSystem:
            google.maps.UnitSystem.METRIC


        },

        (response,status)=>{


            if(status !== "OK"){

                reject(status);
                return;

            }



            const element =
            response.rows[0]
            ?.elements[0];



            if(!element ||
               element.status !== "OK"){

                reject("Distance impossible");
                return;

            }



            resolve(
                element.distance.value / 1000
            );


        });


    });


}





/* =====================
 PRIX VTC
===================== */


function calculatePrice(km){

    km = Number(km);

    if(!km || km <= 0){
        return 0;
    }


    let price;


    if(km <= 3){

        price = 10;

    } 
    else if(km <= 10){

        price = 10 + ((km - 3) * 2);

    }
    else if(km <= 20){

        price = 24 + ((km - 10) * 2);

    }
    else {

        price = 44 + ((km - 20) * 2);

    }


    return Math.round(price);

}







/* =====================
 UPDATE ESTIMATION
===================== */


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



        const price =
        calculatePrice(km);



        if(distanceInput){

            distanceInput.value =
            Math.ceil(km);

        }



        if(priceValue){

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


    catch(error){

        console.log(error);

    }


}







/* =====================
 PAYMENT
===================== */


async function handlePayment(e){


    e.preventDefault();

const payBtn = document.getElementById("payBtn");
const payText = document.getElementById("payText");
const loader = document.getElementById("loader");


if(payBtn){
    payBtn.disabled = true;
    payText.textContent = "Connexion paiement...";
    loader.classList.remove("hidden");
}

    if(!currentKm){

        alert(
        "Veuillez sélectionner les adresses dans Google"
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



    const depart =
    departurePlace.formatted_address;



    const destination =
    arrivalPlace.formatted_address;



    const pickupDate =
    document.getElementById("pickup-date")
    ?.value;




    if(!pickupDate){

        alert(
        "Choisissez une date"
        );

        return;

    }




    const dataReservation = {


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





    // ESPÈCES

    if(paymentMethod.value === "cash"){



        const response =
        await fetch(
            `${API_URL}/api/reservations`,
            {

            method:"POST",

            headers:{
                "Content-Type":
                "application/json"
            },


            body:JSON.stringify({

                ...dataReservation,

                paymentMethod:"cash",

                status:"pending"

            })


        });



        if(response.ok){

            window.location.href =
            "/success.html";

        }

        else{

            alert(
            "Erreur réservation"
            );

        }


        return;

    }







    // STRIPE


    const response =
    await fetch(
        `${API_URL}/create-checkout-session`,
        {

        method:"POST",

        headers:{
            "Content-Type":
            "application/json"
        },


        body:JSON.stringify({

            price,

            email

        })


    });



    const data =
    await response.json();



    if(data.url){

    payText.textContent = "Ouverture du paiement...";

    window.location.href = data.url;

}

    else{

        alert(
        "Erreur Stripe"
        );

    }



}






/* =====================
 WHATSAPP
===================== */


const whatsappBtn =
document.getElementById("whatsappBtn");


if(whatsappBtn){


whatsappBtn.addEventListener("click",()=>{


const nom =
document.getElementById("nom")?.value || "";


const message = 
`Bonjour, je souhaite réserver une course.

Nom : ${nom}

Départ :
${departurePlace?.formatted_address || ""}

Arrivée :
${arrivalPlace?.formatted_address || ""}

Prix estimé :
${priceValue?.innerText || "0€"}`;



whatsappBtn.href =
"https://wa.me/33634180608?text="
+
encodeURIComponent(message);



});


}
