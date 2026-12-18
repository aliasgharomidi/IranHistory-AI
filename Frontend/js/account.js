
document.addEventListener("DOMContentLoaded", function () {

    // در صفحه چت، مدیریت حساب با chat.js انجام می‌شود
    if (document.getElementById("messages")) {
        return;
    }

    const guestButtons = document.getElementById("guestButtons");
    const userAccount = document.getElementById("userAccount");

    const accountButton = document.getElementById("accountButton");
    const accountMenu = document.getElementById("accountMenu");
    const logoutButton = document.getElementById("logoutButton");

    if (!userAccount) {
        document.body.classList.remove("checking-account");
        return;
    }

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

        if (guestButtons) {
            guestButtons.style.display = "none";
        }

        if (userAccount) {
            userAccount.style.display = "flex";
        }

        const avatar = document.getElementById("avatarInitial");
        const menuAvatar = document.getElementById("menuAvatarInitial");
        const username = document.getElementById("menuUsername");
        const sidebarUsername = document.getElementById("sidebarUsername");

        const fullname = user.fullname || "";
        const userName = user.username || "کاربر";

        const initial = fullname.trim()
            ? fullname.trim().charAt(0)
            : userName.trim().charAt(0);

        if (avatar) avatar.textContent = initial || "؟";
        if (menuAvatar) menuAvatar.textContent = initial || "؟";
        if (username) username.textContent = userName;
        if (sidebarUsername) sidebarUsername.textContent = userName;

    })
    .catch(function (error) {

        if (guestButtons) {
            guestButtons.style.display = "flex";
        }

        if (userAccount) {
            userAccount.style.display = "none";
        }

        console.log("وضعیت ورود:", error);

    })
    .finally(function () {
        document.body.classList.remove("checking-account");
    });

    if (accountButton && accountMenu) {

        accountButton.addEventListener("click", function (event) {
            event.stopPropagation();
            accountMenu.classList.toggle("show");
        });

    }

    document.addEventListener("click", function (event) {

        if (
            userAccount &&
            accountMenu &&
            !userAccount.contains(event.target)
        ) {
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
                    sessionStorage.removeItem("pendingQuestion");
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
