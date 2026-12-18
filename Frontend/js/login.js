
const API = "https://iranhistory-ai.ethiodeploy.xyz";

let translations = {
    fa: {
        loginTitle: "ورود به حساب کاربری",
        loginWelcome: "به سفر دوباره در تاریخ ایران خوش آمدید",
        loginUsername: "نام کاربری",
        password: "رمز عبور",
        loginButton: "ورود به حساب",
        noAccount: "هنوز حساب کاربری نداری؟",
        registerLink: "ساخت حساب",
        emptyText: "نام کاربری و گذرواژه را وارد کن.",
        successText: "با موفقیت وارد حساب کاربری شدی.",
        errorText: "نام کاربری یا رمز عبور اشتباه است.",
        serverText: "ارتباط با سرور برقرار نشد."
    },

    parsi: {
        loginTitle: "به درگاه خویش آیید",
        loginWelcome: "بار دیگر به گشت‌وگذار در تاریخ ایران خوش آمدید",
        loginUsername: "نام کاربری",
        password: "گذرواژه",
        loginButton: "ورود به درگاه",
        noAccount: "هنوز حسابی بنیاد ننهاده‌ای؟",
        registerLink: "بنیاد حساب نو",
        emptyText: "نام کاربری و گذرواژه را وارد کن.",
        successText: "با کامیابی به حساب کاربری خود وارد شدی.",
        errorText: "نام کاربری یا گذرواژه نادرست است.",
        serverText: "پیوند با کارساز برقرار نشد."
    },

    en: {
        loginTitle: "Login to Account",
        loginWelcome: "Welcome Back",
        loginUsername: "Username or Email",
        password: "Password",
        loginButton: "Login",
        noAccount: "Don't have an account?",
        registerLink: "Create Account",
        emptyText: "Enter your username and password.",
        successText: "You have logged in successfully.",
        errorText: "Incorrect username or password.",
        serverText: "Could not connect to the server."
    }
};

let currentLanguage = localStorage.getItem("siteLanguage") || "fa";

function translate(key) {
    return translations[currentLanguage][key] || key;
}

function selectLanguage(language, name) {

    if (!translations[language]) return;

    currentLanguage = language;

    document.querySelectorAll("[data-key]").forEach(function(element) {

        let key = element.getAttribute("data-key");

        if (translations[language][key]) {
            element.textContent = translations[language][key];
        }
    });

    document.querySelectorAll("[data-placeholder]").forEach(function(element) {

        let key = element.getAttribute("data-placeholder");

        if (translations[language][key]) {
            element.placeholder = translations[language][key];
        }
    });

    document.documentElement.dir = language === "en" ? "ltr" : "rtl";
    document.documentElement.lang = language === "en" ? "en" : "fa";

    let selected = document.getElementById("selectedLanguage");

    if (selected) {
        selected.textContent = name;
    }

    localStorage.setItem("siteLanguage", language);

    let options = document.querySelector(".login-language-options");

    if (options) {
        options.classList.remove("show");
    }
}

document.addEventListener("DOMContentLoaded", function() {

    const languageButton = document.querySelector(".login-language-button");
    const languageOptions = document.querySelector(".login-language-options");

    if (languageButton && languageOptions) {

        languageButton.addEventListener("click", function(event) {
            event.stopPropagation();
            languageOptions.classList.toggle("show");
        });

        document.querySelectorAll(".login-language-option").forEach(function(option) {

            option.addEventListener("click", function() {

                selectLanguage(
                    this.dataset.code,
                    this.dataset.name
                );

            });
        });

        document.addEventListener("click", function(event) {

            if (
                !languageButton.contains(event.target) &&
                !languageOptions.contains(event.target)
            ) {
                languageOptions.classList.remove("show");
            }
        });
    }

    let languageName = "فارسی";

    if (currentLanguage === "parsi") {
        languageName = "پارسی";
    } else if (currentLanguage === "en") {
        languageName = "English";
    }

    selectLanguage(currentLanguage, languageName);


    const loginForm = document.getElementById("loginForm");

    if (!loginForm) return;

    loginForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const username = document.getElementById("loginUsername").value.trim();
        const password = document.getElementById("loginPassword").value;

        if (username === "" || password === "") {
            alert(translate("emptyText"));
            return;
        }

        const loginButton = loginForm.querySelector("button[type='submit']");

        if (loginButton) {
            loginButton.disabled = true;
        }

        try {

            const response = await fetch(API + "/login", {

                method: "POST",
                credentials: "include",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    username: username,
                    password: password
                })

            });

            const data = await response.json();

            if (!response.ok) {
                alert(data.message || translate("errorText"));
                return;
            }

            localStorage.setItem("fullname", data.fullname || "");
            localStorage.setItem("username", data.username || "");

           
            const firstQuestion = localStorage.getItem("firstQuestion");

            if (firstQuestion) {

                localStorage.setItem(
                    "chatLanguage",
                    localStorage.getItem("siteLanguage") || "fa"
                );

                window.location.href = "./chat.html";

            } else {

                window.location.href = "./index.html";

            }

        } catch (error) {

            console.error(error);
            alert(translate("serverText"));

        } finally {

            if (loginButton) {
                loginButton.disabled = false;
            }

        }

    });

});
