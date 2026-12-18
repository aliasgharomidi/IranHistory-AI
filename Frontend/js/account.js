
document.addEventListener("DOMContentLoaded", function () {

    const guestButtons = document.getElementById("guestButtons");
    const userAccount = document.getElementById("userAccount");

    const accountButton = document.getElementById("accountButton");
    const accountMenu = document.getElementById("accountMenu");

    const logoutButton = document.getElementById("logoutButton");

    if (!userAccount) return;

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

        if (guestButtons) guestButtons.style.display = "none";
        userAccount.style.display = "block";

        const avatar = document.getElementById("avatarInitial");
        const username = document.getElementById("menuUsername");
        const menuAvatar = document.getElementById("menuAvatar");

        if (avatar) avatar.textContent = user.fullname.trim().charAt(0);
        if (username) username.textContent = user.username;
        if (menuAvatar) menuAvatar.textContent = user.fullname.trim().charAt(0);

    })
    .catch(function (error) {

        if (guestButtons) guestButtons.style.display = "flex";
        userAccount.style.display = "none";

        console.log("وضعیت ورود:", error);

    })
    .finally(function () {
        document.body.classList.remove("checking-account");
    });

    if (accountButton && accountMenu) {
        accountButton.addEventListener("click", function () {
            accountMenu.classList.toggle("show");
        });
    }

    document.addEventListener("click", function (event) {
        if (userAccount && accountMenu && !userAccount.contains(event.target)) {
            accountMenu.classList.remove("show");
        }
    });

    if (logoutButton) {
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
    }

});
