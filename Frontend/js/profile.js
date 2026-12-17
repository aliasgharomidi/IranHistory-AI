const API = "https://iranhistory-ai.ethiodeploy.xyz";

document.addEventListener("DOMContentLoaded", function() {

    const profileForm = document.getElementById("profileForm");
    const passwordForm = document.getElementById("passwordForm");

    const profileMessage = document.getElementById("profileMessage");
    const passwordMessage = document.getElementById("passwordMessage");

    const fullnameInput = document.getElementById("fullname");
    const usernameInput = document.getElementById("username");
    const emailInput = document.getElementById("email");

    const profileAvatar = document.getElementById("profileAvatar");

    fetch(PROFILE_API + "/profile", {
        method: "GET",
        credentials: "include"
    })

    .then(function(response) {

        if (!response.ok) {
            window.location.href = "./login.html";
            throw new Error("Login required");
        }

        return response.json();

    })

    .then(function(user) {

        fullnameInput.value = user.fullname;
        usernameInput.value = user.username;
        emailInput.value = user.email;

        profileAvatar.textContent =
            user.fullname.trim().charAt(0);

    })

    .catch(function(error) {
        console.log(error);
    });


   
    profileForm.addEventListener("submit", function(event) {

        event.preventDefault();

        const data = {
            fullname: fullnameInput.value.trim(),
            username: usernameInput.value.trim(),
            email: emailInput.value.trim()
        };

        fetch(PROFILE_API + "/profile", {
            method: "PUT",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        })

        .then(function(response) {

            return response.json().then(function(result) {

                if (!response.ok) {
                    throw new Error(result.message);
                }

                return result;

            });

        })

        .then(function(result) {

            profileMessage.textContent =
                "اطلاعات با موفقیت ذخیره شد.";

            profileMessage.style.color = "#7ee2a8";

          
            profileAvatar.textContent =
                data.fullname.charAt(0);

          
            fullnameInput.value = "";
            usernameInput.value = "";
            emailInput.value = "";

        })

        .catch(function(error) {

            profileMessage.textContent =
                error.message || "ذخیره اطلاعات انجام نشد.";

            profileMessage.style.color = "#ff8585";

        });

    });


    passwordForm.addEventListener("submit", function(event) {

        event.preventDefault();

        const data = {
            old_password: document.getElementById("oldPassword").value,
            new_password: document.getElementById("newPassword").value
        };

        fetch(PROFILE_API + "/change-password", {
            method: "PUT",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        })

        .then(function(response) {

            return response.json().then(function(result) {

                if (!response.ok) {
                    throw new Error(result.message);
                }

                return result;

            });

        })

        .then(function(result) {

            passwordMessage.textContent =
                "گذرواژه با موفقیت تغییر کرد.";

            passwordMessage.style.color = "#7ee2a8";

            passwordForm.reset();

        })

        .catch(function(error) {

            passwordMessage.textContent =
                error.message || "تغییر گذرواژه انجام نشد.";

            passwordMessage.style.color = "#ff8585";

        });

    });

});
