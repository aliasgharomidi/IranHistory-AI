const API = "https://iranhistory-ai.onrender.com";
document.addEventListener("DOMContentLoaded", function () {

    const guestButtons = document.getElementById("guestButtons");
    const userAccount = document.getElementById("userAccount");

    const accountButton = document.getElementById("accountButton");
    const accountMenu = document.getElementById("accountMenu");

    const logoutButton = document.getElementById("logoutButton");

   
    fetch(API + "/profile", {
        method: "GET",
        credentials: "include"
    })

    .then(function (response) {

        if (!response.ok) {
            throw new Error("Not logged in");
        }

        return response.json();

    })

    .then(function (user) {

        guestButtons.style.display = "none";


        userAccount.style.display = "block";


        document.getElementById("avatarInitial").textContent =
            user.fullname.trim().charAt(0);

   
        document.getElementById("menuUsername").textContent =
            user.username;


        document.getElementById("menuAvatar").textContent =
            user.fullname.trim().charAt(0);

    })

    .catch(function (error) {

        guestButtons.style.display = "flex";
        userAccount.style.display = "none";

        console.log("وضعیت ورود:", error);

    })

    .finally(function () {

        document.body.classList.remove("checking-account");

    });



    accountButton.addEventListener("click", function () {
        accountMenu.classList.toggle("show");
    });



    document.addEventListener("click", function (event) {

        if (!userAccount.contains(event.target)) {
            accountMenu.classList.remove("show");
        }

    });



    logoutButton.addEventListener("click", function () {

        fetch(API + "/logout", {
            method: "POST",
            credentials: "include"
        })

        .then(function (response) {

            if (response.ok) {
                window.location.href = "./index.html";
            } else {
                alert("خروج انجام نشد.");
            }

        })

        .catch(function () {
            alert("ارتباط با سرور برقرار نشد.");
        });

    });

});
