
const API = "https://iranhistory-ai.ethiodeploy.xyz";

document.addEventListener("DOMContentLoaded", function () {

    const languageButton = document.getElementById("languageButton");
    const languageOptions = document.getElementById("languageOptions");
    const selectedLanguageText = document.getElementById("selectedLanguage");

    const questionInput = document.getElementById("questionInput");
    const sendButton = document.getElementById("newChatButton");
    const chatbotLink = document.getElementById("chatbotLink");

    const translations = {
        fa: {
            home: "خانه",
            chatbot: "چت‌بات",
            login: "ورود به حساب",
            register: "ساخت حساب کاربری",
            editProfile: "ویرایش اطلاعات",
            logout: "خروج از حساب",
            welcome: "از تاریخ ایران بپرس!",
            description: "در تاریخ و تمدن ایران سفر کن...",
            question: "هر سوالی درباره تاریخ ایران داری بپرس..."
        },

        parsi: {
            home: "خانه",
            chatbot: "گفت‌وگوی هوشمند",
            login: "درآمد به حساب",
            register: "ساخت حساب کاربری",
            editProfile: "ویرایش شناسه",
            logout: "بیرون رفتن از حساب",
            welcome: "از تاریخ ایران بپرس!",
            description: "در تاریخ و تمدن ایران سفر کن...",
            question: "پرسش خویش درباره تاریخ ایران را بنویس..."
        },

        en: {
            home: "Home",
            chatbot: "AI Chatbot",
            login: "Login",
            register: "Create Account",
            editProfile: "Edit Profile",
            logout: "Logout",
            welcome: "Ask About Iranian History!",
            description: "Explore the history and civilization of Iran...",
            question: "Ask anything about Iranian history..."
        }
    };


    function changeLanguage(language) {

        if (!translations[language]) {
            language = "fa";
        }

        localStorage.setItem("siteLanguage", language);
        localStorage.setItem("chatLanguage", language);

        document.documentElement.lang =
            language === "en" ? "en" : "fa";

        document.documentElement.dir =
            language === "en" ? "ltr" : "rtl";

        document.body.classList.toggle(
            "english",
            language === "en"
        );

        document.querySelectorAll("[data-key]").forEach(function (element) {

            const key = element.getAttribute("data-key");

            if (translations[language][key] !== undefined) {
                element.textContent = translations[language][key];
            }

        });

        document.querySelectorAll("[data-placeholder]").forEach(function (element) {

            const key = element.getAttribute("data-placeholder");

            if (translations[language][key] !== undefined) {
                element.placeholder = translations[language][key];
            }

        });

        if (selectedLanguageText) {

            selectedLanguageText.textContent = {
                fa: "فارسی",
                parsi: "پارسی",
                en: "English"
            }[language];

        }
    }


  
    if (languageButton && languageOptions) {

        languageButton.addEventListener("click", function (event) {

            event.stopPropagation();
            languageOptions.classList.toggle("show");

        });

        document.querySelectorAll(".language-option").forEach(function (option) {

            option.addEventListener("click", function () {

                changeLanguage(this.getAttribute("data-code"));

                languageOptions.classList.remove("show");

            });

        });

        document.addEventListener("click", function (event) {

            if (
                !languageButton.contains(event.target) &&
                !languageOptions.contains(event.target)
            ) {
                languageOptions.classList.remove("show");
            }

        });
    }


   
    const savedLanguage =
        localStorage.getItem("siteLanguage") || "fa";

    changeLanguage(savedLanguage);

    function checkLogin() {

        fetch(API + "/profile", {
            method: "GET",
            credentials: "include"
        })

        .then(function (response) {

            if (response.ok) {
                window.location.href = "./chat.html";
            } else {
                window.location.href = "./login.html";
            }

        })

        .catch(function () {
            alert("ارتباط با سرور برقرار نشد.");
        });

    }



    if (chatbotLink) {

        chatbotLink.addEventListener("click", function (event) {

            event.preventDefault();
            checkLogin();

        });

    }



    function sendQuestion() {

        const question = questionInput.value.trim();

        if (!question) {
            alert("لطفاً سؤال خود را بنویسید.");
            return;
        }

        sessionStorage.setItem("pendingQuestion", question);

        const language =
            localStorage.getItem("siteLanguage") || "fa";

        localStorage.setItem("chatLanguage", language);

        checkLogin();

    }


    if (sendButton && questionInput) {

        sendButton.addEventListener("click", sendQuestion);

    }


    if (questionInput) {

        questionInput.addEventListener("keydown", function (event) {

            if (event.key === "Enter" && !event.shiftKey) {

                event.preventDefault();
                sendQuestion();

            }

        });

    }


    


});
