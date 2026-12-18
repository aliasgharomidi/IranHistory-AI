
const API = "https://iranhistory-ai.ethiodeploy.xyz";


let translations = {

    fa: {
        home: "خانه",
        about: "درباره ما",
        guide: "راهنما",
        features: "ویژگی‌ها",
        login: "ورود به حساب",
        register: "ساخت حساب کاربری",
        welcome: "از تاریخ ایران بپرس!",
        description: "هر سوالی درباره تاریخ ایران داری بپرس...",
        question: "سوال خود را بپرسید...",

        registerTitle: "ساخت حساب کاربری",
        registerWelcome: "به سفر در تاریخ ایران خوش آمدید",
        fullname: "نام و نام خانوادگی",
        username: "نام کاربری",
        email: "ایمیل",
        password: "رمز عبور",
        confirmPassword: "تکرار رمز عبور",
        registerButton: "ساخت حساب کاربری",

        haveAccount: "قبلاً حساب ساخته‌اید؟",
        loginLink: "ورود به حساب",

        empty: "لطفاً تمام فیلدها را کامل کنید.",
        passwordError: "رمزهای عبور یکسان نیستند.",
        passwordLength: "رمز عبور باید حداقل ۸ کاراکتر باشد.",
        success: "حساب کاربری با موفقیت ساخته شد.",
        duplicate: "این نام کاربری یا ایمیل قبلاً ثبت شده است.",
        error: "ثبت‌نام انجام نشد. دوباره تلاش کنید."
    },

    parsi: {
        home: "خانه",
        about: "درباره ما",
        guide: "راهنمایی",
        features: "ویژگی‌ها",
        login: "به درگاه خویش آیید",
        register: "بنیاد حساب نو",
        welcome: "درود بر تو، ای دوستدار ایران‌زمین!",
        description: "بپرس تا تو را در گذر روزگاران همراهی کنم...",
        question: "پرسش خویش را بنویسید...",

        registerTitle: "بنیاد حساب نو",
        registerWelcome: "به گشت‌وگذار در تاریخ ایران خوش آمدید",
        fullname: "نام و نام خانوادگی",
        username: "نام کاربری",
        email: "رایانامه",
        password: "گذرواژه",
        confirmPassword: "بازگویی گذرواژه",
        registerButton: "بنیاد حساب نو",

        haveAccount: "پیش‌تر حساب ساخته‌ای؟",
        loginLink: "به درگاه آیید",

        empty: "خواهشمندیم همه بخش‌ها را کامل کنید.",
        passwordError: "گذرواژه‌ها یکسان نیستند.",
        passwordLength: "گذرواژه باید دست‌کم ۸ نویسه داشته باشد.",
        success: "حساب کاربری با کامیابی ساخته شد.",
        duplicate: "این نام کاربری یا رایانامه پیش‌تر ثبت شده است.",
        error: "نام‌نویسی انجام نشد. دوباره تلاش کنید."
    },

    en: {
        home: "Home",
        about: "About Us",
        guide: "Guide",
        features: "Features",
        login: "Login",
        register: "Create Account",
        welcome: "Welcome, History Enthusiast!",
        description: "Ask me anything and explore the past...",
        question: "Write your question...",

        registerTitle: "Create Account",
        registerWelcome: "Welcome to the journey through Iranian history",
        fullname: "Full Name",
        username: "Username",
        email: "Email",
        password: "Password",
        confirmPassword: "Confirm Password",
        registerButton: "Create Account",

        haveAccount: "Already have an account?",
        loginLink: "Login",

        empty: "Please complete all fields.",
        passwordError: "Passwords do not match.",
        passwordLength: "Password must be at least 8 characters.",
        success: "Account created successfully.",
        duplicate: "This username or email is already registered.",
        error: "Registration failed. Please try again."
    }

};



let currentLanguage = localStorage.getItem("siteLanguage") || "fa";



function translate(key) {

    return translations[currentLanguage][key] || key;

}



let languageButton = document.getElementById("languageButton");
let languageOptions = document.getElementById("languageOptions");



if (languageButton && languageOptions) {

    languageButton.addEventListener("click", function() {

        languageOptions.classList.toggle("show");

    });

}



document.addEventListener("click", function(event) {

    if (!event.target.closest(".language-dropdown")) {

        if (languageOptions) {
            languageOptions.classList.remove("show");
        }

    }

});



function selectLanguage(selectedLanguage, name) {

    let texts = translations[selectedLanguage];

    if (!texts) {
        return;
    }

    currentLanguage = selectedLanguage;

    let selectedLanguageElement =
        document.getElementById("selectedLanguage");

    if (selectedLanguageElement) {
        selectedLanguageElement.innerText = name;
    }

   
    document.querySelectorAll("[data-key]").forEach(function(element) {

        let key = element.getAttribute("data-key");

        if (texts[key] != null) {
            element.textContent = texts[key];
        }

    });

    
    document.querySelectorAll("[data-placeholder]").forEach(function(element) {

        let key = element.getAttribute("data-placeholder");

        if (texts[key] != null) {
            element.placeholder = texts[key];
        }

    });

   
    if (selectedLanguage === "en") {

        document.documentElement.dir = "ltr";
        document.documentElement.lang = "en";

    } else {

        document.documentElement.dir = "rtl";
        document.documentElement.lang = "fa";

    }

    if (languageOptions) {
        languageOptions.classList.remove("show");
    }

    localStorage.setItem("siteLanguage", selectedLanguage);

}



let languageName = "فارسی";

if (currentLanguage === "parsi") {

    languageName = "پارسی";

} else if (currentLanguage === "en") {

    languageName = "English";

}

selectLanguage(currentLanguage, languageName);



document.addEventListener("DOMContentLoaded", function() {

    const registerForm = document.getElementById("registerForm");

    if (!registerForm) {

        console.error("Register form not found!");
        return;

    }

    registerForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        alert("فرم ثبت‌نام اجرا شد.");

       
        const fullname = document.getElementById("fullname").value.trim();
        const username = document.getElementById("username").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

      
        if (!fullname || !username || !email || !password || !confirmPassword) {

            alert(translate("empty"));
            return;

        }

        if (password !== confirmPassword) {

            alert(translate("passwordError"));
            return;

        }

        if (password.length < 8) {

            alert(translate("passwordLength"));
            return;

        }

        const registerButton =
            registerForm.querySelector("button[type='submit']");

        if (registerButton) {
            registerButton.disabled = true;
        }

        try {

         
            const response = await fetch(API + "/register", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                credentials: "include",

                body: JSON.stringify({

                    fullname: fullname,
                    username: username,
                    email: email,
                    password: password

                })

            });

            const data = await response.json();

            if (response.ok) {

                alert(translate("success"));

                window.location.href = "./login.html";

            } else {

                alert(data.message || translate("error"));

            }

        } catch (error) {

            console.error("Register Error:", error);

            alert("ارتباط با سرور برقرار نشد. اجرای Flask و اتصال را بررسی کن.");

        } finally {

            if (registerButton) {
                registerButton.disabled = false;
            }

        }

    });

});
