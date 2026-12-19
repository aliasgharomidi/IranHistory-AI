const API = "https://iranhistory-ai.onrender.com";

let currentConversationId = null;
let selectedLanguage = localStorage.getItem("siteLanguage") || "fa";
let selectedFile = null;
let imageURL = null;
let sendingMessage = false;

let currentRawMessages = [];
let titleTranslationCache = {};
let renderVersion = 0;
let historyVersion = 0;

try {
    titleTranslationCache = JSON.parse(
        localStorage.getItem("titleTranslationCache") || "{}"
    );
} catch (error) {
    titleTranslationCache = {};
}

const translations = {
    fa: {
        welcome: "به IranHistory AI خوش آمدید",
        description: "درباره تاریخ، تمدن و فرهنگ ایران سؤال کنید.",
        question: "پیام خود را بنویسید...",
        newChat: "گفت‌وگوی جدید",
        history: "تاریخچه گفت‌وگوها",
        home: "بازگشت به صفحه اصلی",
        title: "دستیار هوشمند تاریخ ایران",
        loading: "در حال دریافت پاسخ...",
        createError: "ساخت گفت‌وگوی جدید انجام نشد.",
        chatError: "ارتباط با هوش مصنوعی برقرار نشد.",
        fileTitle: "انتخاب فایل",
        file: "فایل:",
        logout: "خروج انجام نشد.",
        serverError: "ارتباط با سرور برقرار نشد.",
        editProfile: "ویرایش اطلاعات",
        logoutText: "خروج از حساب",
        profile: "پروفایل",
        nameTitle: "نام گفت‌وگو",
        nameDescription: "برای گفت‌وگوی جدید یک نام انتخاب کن. اگر خالی بگذاری، اولین پرسشت عنوان گفت‌وگو می‌شود.",
        namePlaceholder: "نام گفت‌وگو (اختیاری)",
        create: "شروع گفت‌وگو",
        cancel: "انصراف",
        exportSuccess: "فایل شما آماده دانلود است.",
        exportError: "ساخت فایل انجام نشد.",
        exportNoAnswer: "برای ساخت فایل، ابتدا باید در این گفت‌وگو پاسخی دریافت کنید."
    },

    parsi: {
        welcome: "به IranHistory AI خوش آمدی",
        description: "از تاریخ و فرهنگ سرزمین پارس پرسش کن.",
        question: "پرسش خویش را بنویس...",
        newChat: "گفت‌وگوی تازه",
        history: "پیشینه گفت‌وگوها",
        home: "بازگشت به خانه",
        title: "خردیار تاریخ ایران",
        loading: "پاسخ در دست آماده‌شدن است...",
        createError: "ساخت گفت‌وگوی تازه انجام نشد.",
        chatError: "پیوند با هوش مصنوعی برقرار نشد.",
        fileTitle: "گزینش پرونده",
        file: "پرونده:",
        logout: "بیرون رفتن انجام نشد.",
        serverError: "پیوند با کارساز برقرار نشد.",
        editProfile: "ویرایش داده‌ها",
        logoutText: "بیرون رفتن از حساب",
        profile: "نمایه",
        nameTitle: "نام گفت‌وگو",
        nameDescription: "برای گفت‌وگوی تازه نامی برگزین. اگر نامی ننویسی، نخستین پرسشت نام گفت‌وگو خواهد شد.",
        namePlaceholder: "نام گفت‌وگو (دلخواه)",
        create: "آغاز گفت‌وگو",
        cancel: "بازگشت",
        exportSuccess: "پرونده شما آماده دریافت است.",
        exportError: "ساخت پرونده انجام نشد.",
        exportNoAnswer: "برای ساخت پرونده، نخست باید در این گفت‌وگو پاسخی دریافت کنی."
    },

    en: {
        welcome: "Welcome to IranHistory AI",
        description: "Ask about Iranian history, civilization and culture.",
        question: "Write your message...",
        newChat: "New chat",
        history: "Chat history",
        home: "Back to home",
        title: "Iran History AI Assistant",
        loading: "Getting an answer...",
        createError: "Could not create a new conversation.",
        chatError: "Could not connect to AI.",
        fileTitle: "Choose file",
        file: "File:",
        logout: "Could not log out.",
        serverError: "Could not connect to the server.",
        editProfile: "Edit profile",
        logoutText: "Log out",
        profile: "Profile",
        nameTitle: "Conversation name",
        nameDescription: "Choose a name for your new conversation. If you leave it blank, your first question will become its title.",
        namePlaceholder: "Conversation name (optional)",
        create: "Start conversation",
        cancel: "Cancel",
        exportSuccess: "Your file is ready to download.",
        exportError: "Could not create the file.",
        exportNoAnswer: "Please get an answer in this conversation before exporting."
    }
};

function initChat() {

    const messages = document.getElementById("messages");
    const messageInput = document.getElementById("messageInput");
    const sendButton = document.getElementById("sendButton");
    const newChatButton = document.getElementById("newChat");
    const historyList = document.getElementById("historyList");

    const sidebarToggle = document.getElementById("sidebarToggle");
    const sidebar = document.querySelector(".sidebar");

    const languageButton = document.getElementById("languageButton");
    const languageOptions = document.getElementById("languageOptions");
    const selectedLanguageText = document.getElementById("selectedLanguage");

    const fileInput = document.getElementById("fileInput");
    const fileButton = document.getElementById("fileButton");
    const filePreview = document.getElementById("filePreview");
    const fileName = document.getElementById("fileName");
    const imagePreview = document.getElementById("imagePreview");
    const removeFile = document.getElementById("removeFile");

    const userAccount = document.getElementById("userAccount");
    const accountButton = document.getElementById("accountButton");
    const accountMenu = document.getElementById("accountMenu");
    const logoutButton = document.getElementById("logoutButton");

    const avatarInitial = document.getElementById("avatarInitial");
    const menuAvatarInitial = document.getElementById("menuAvatarInitial");
    const menuUsername = document.getElementById("menuUsername");
    const sidebarUsername = document.getElementById("sidebarUsername");

    const modalOverlay = document.createElement("div");

    modalOverlay.className = "modal-overlay";

    modalOverlay.innerHTML = `
        <div class="chat-name-modal">
            <h2 id="modalTitle"></h2>
            <p id="modalDescription"></p>
            <input type="text" id="conversationNameInput" maxlength="200">
            <div class="chat-name-actions">
                <button type="button" id="confirmChatName"></button>
                <button type="button" id="cancelChatName"></button>
            </div>
        </div>
    `;

    document.body.appendChild(modalOverlay);

    const modalTitle = document.getElementById("modalTitle");
    const modalDescription = document.getElementById("modalDescription");
    const conversationNameInput = document.getElementById("conversationNameInput");
    const confirmChatName = document.getElementById("confirmChatName");
    const cancelChatName = document.getElementById("cancelChatName");

    async function translateTitles(titles, language) {

        if (language === "fa" || !titles.length) {
            return titles;
        }

        const result = new Array(titles.length);
        const missingTitles = [];
        const missingIndexes = [];

        titles.forEach(function(title, index) {

            const key = language + "|" + title;

            if (titleTranslationCache[key] !== undefined) {
                result[index] = titleTranslationCache[key];
            } else {
                missingTitles.push(title);
                missingIndexes.push(index);
            }
        });

        if (!missingTitles.length) {
            return result;
        }

        try {

            const response = await fetch(API + "/translate-titles", {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    texts: missingTitles,
                    language: language
                })
            });

            if (!response.ok) {
                throw new Error("Title translation failed");
            }

            const data = await response.json();

            if (
                !Array.isArray(data.translations) ||
                data.translations.length !== missingTitles.length
            ) {
                throw new Error("Invalid title translation response");
            }

            data.translations.forEach(function(translated, index) {

                const originalTitle = missingTitles[index];

                result[missingIndexes[index]] = translated;

                titleTranslationCache[
                    language + "|" + originalTitle
                ] = translated;

            });

            localStorage.setItem(
                "titleTranslationCache",
                JSON.stringify(titleTranslationCache)
            );

            return result;

        } catch (error) {

            console.log("Title translation error:", error);

            return titles;
        }
    }

    function showWelcome() {

        if (!messages) return;

        messages.innerHTML = "";

        const welcome = document.createElement("div");
        welcome.className = "welcome";

        const heading = document.createElement("h1");
        heading.textContent = translations[selectedLanguage].welcome;

        const description = document.createElement("p");
        description.textContent = translations[selectedLanguage].description;

        welcome.appendChild(heading);
        welcome.appendChild(description);

        messages.appendChild(welcome);
    }

    function addMessage(text, sender) {

        if (!messages) return null;

        const message = document.createElement("div");

        message.className = sender === "user"
            ? "message user-message"
            : "message ai-message";

        message.textContent = text;

        messages.appendChild(message);

        messages.scrollTop = messages.scrollHeight;

        return message;
    }

    function typeMessage(element, text) {

        return new Promise(function(resolve) {

            if (!element) {
                resolve();
                return;
            }

            const fullText = String(text || "");

            let position = 0;

            const step = 5;
            const delay = 10;

            function writePart() {

                if (!element.isConnected) {
                    resolve();
                    return;
                }

                position += step;

                element.textContent = fullText.slice(0, position);

                if (messages) {
                    messages.scrollTop = messages.scrollHeight;
                }

                if (position < fullText.length) {

                    setTimeout(writePart, delay);

                } else {

                    element.textContent = fullText;
                    resolve();

                }
            }

            writePart();
        });
    }

    function detectExportRequest(text) {

        if (!text) return null;

        const normalized = text.toLowerCase()
            .replace(/ي/g, "ی")
            .replace(/ك/g, "ک")
            .replace(/‌/g, " ")
            .replace(/\s+/g, " ")
            .trim();

        const hasIntent = /کن|کنید|تبدیل|بساز|بسازید|تهیه|درست|خروجی|دانلود|ذخیره|دریافت|export|convert|make|download|save/i.test(normalized);

        if (!hasIntent) return null;

        if (/\bpdf\b|پی\s*دی\s*اف|پی دی اف/i.test(normalized)) {
            return "pdf";
        }

        if (/\bword\b|\bdocx\b|ورد|وُرد/i.test(normalized)) {
            return "docx";
        }

        return null;
    }

    async function exportLastAnswer(format) {

        if (!currentConversationId) {

            addMessage(
                translations[selectedLanguage].exportNoAnswer,
                "ai"
            );

            return;
        }

        const hasAssistantAnswer = currentRawMessages.some(function(item) {

            return item.sender === "assistant" &&
                String(item.message || "").trim();

        });

        if (!hasAssistantAnswer) {

            addMessage(
                translations[selectedLanguage].exportNoAnswer,
                "ai"
            );

            return;
        }

        sendingMessage = true;

        if (sendButton) {
            sendButton.disabled = true;
        }

        const language = selectedLanguage;

        const loading = addMessage(
            language === "en"
                ? "Preparing your file..."
                : (
                    language === "parsi"
                        ? "پرونده در دست آماده‌شدن است..."
                        : "در حال آماده‌سازی فایل..."
                ),
            "ai"
        );

        try {

            const response = await fetch(API + "/export", {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    conversation_id: currentConversationId,
                    format: format,
                    language: language
                })
            });

            if (!response.ok) {

                let errorMessage = translations[language].exportError;

                try {

                    const data = await response.json();

                    errorMessage =
                        data.message ||
                        data.error ||
                        errorMessage;

                } catch (error) {}

                throw new Error(errorMessage);
            }

            const blob = await response.blob();

            const expectedType = format === "pdf"
                ? "application/pdf"
                : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

            if (
                !blob.size ||
                (
                    blob.type &&
                    blob.type !== expectedType &&
                    blob.type !== "application/octet-stream"
                )
            ) {
                throw new Error(translations[language].exportError);
            }

            const fileURL = URL.createObjectURL(blob);

            const link = document.createElement("a");

            link.href = fileURL;

            link.download = format === "pdf"
                ? "IranHistory-AI.pdf"
                : "IranHistory-AI.docx";

            document.body.appendChild(link);

            link.click();

            link.remove();

            setTimeout(function() {
                URL.revokeObjectURL(fileURL);
            }, 1500);

            if (loading) {
                loading.textContent = translations[language].exportSuccess;
            }

        } catch (error) {

            if (loading) {
                loading.textContent =
                    error.message ||
                    translations[language].exportError;
            }

            console.log("Export error:", error);

        } finally {

            sendingMessage = false;

            if (sendButton) {
                sendButton.disabled = false;
            }

            if (messageInput) {
                messageInput.focus();
            }
        }
    }




        function renderConversation() {

        if (!messages) return;

        messages.innerHTML = "";

        if (!currentRawMessages.length) {
            showWelcome();
            return;
        }

        currentRawMessages.forEach(function(item) {

            addMessage(
                item.message,
                item.sender === "user" ? "user" : "ai"
            );

        });

        messages.scrollTop = messages.scrollHeight;
    }

    function applyLanguage(code) {

        if (!translations[code]) {
            code = "fa";
        }

        selectedLanguage = code;

        localStorage.setItem("siteLanguage", code);

        const t = translations[code];

        document.querySelectorAll("[data-key]").forEach(function(element) {

            const key = element.dataset.key;

            if (t[key] !== undefined) {
                element.textContent = t[key];
            }

        });

        document.querySelectorAll("[data-placeholder]").forEach(function(element) {

            const key = element.dataset.placeholder;

            if (t[key] !== undefined) {
                element.placeholder = t[key];
            }

        });

        if (selectedLanguageText) {

            selectedLanguageText.textContent = {
                fa: "فارسی",
                parsi: "پارسی",
                en: "English"
            }[code];

        }

        if (fileButton) {
            fileButton.title = t.fileTitle;
        }

        modalTitle.textContent = t.nameTitle;
        modalDescription.textContent = t.nameDescription;
        conversationNameInput.placeholder = t.namePlaceholder;

        confirmChatName.textContent = t.create;
        cancelChatName.textContent = t.cancel;

        document.documentElement.dir = code === "en" ? "ltr" : "rtl";
        document.documentElement.lang = code === "en" ? "en" : "fa";

        document.body.classList.toggle("english", code === "en");

        if (!currentRawMessages.length) {
            showWelcome();
        }

        loadConversations();
    }

    function openNameModal() {

        conversationNameInput.value = "";

        modalOverlay.classList.add("show");

        conversationNameInput.focus();
    }

    function closeNameModal() {

        modalOverlay.classList.remove("show");
    }

    if (languageButton && languageOptions) {

        languageButton.addEventListener("click", function(event) {

            event.stopPropagation();

            languageOptions.classList.toggle("show");

        });

        document.querySelectorAll(".language-option").forEach(function(option) {

            option.addEventListener("click", function() {

                applyLanguage(option.dataset.code);

                languageOptions.classList.remove("show");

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

    async function loadConversations() {

        const thisHistory = ++historyVersion;

        const language = selectedLanguage;

        try {

            const response = await fetch(API + "/conversations", {
                credentials: "include"
            });

            if (!response.ok) {
                throw new Error("History error");
            }

            const data = await response.json();

            const conversations = Array.isArray(data)
                ? data
                : (data.conversations || []);

            const originalTitles = conversations.map(function(conversation) {

                return conversation.title || "گفت‌وگوی جدید";

            });

            const titles = await translateTitles(
                originalTitles,
                language
            );

            if (
                thisHistory !== historyVersion ||
                language !== selectedLanguage
            ) {
                return;
            }

            if (!historyList) return;

            historyList.innerHTML = "";

            conversations.forEach(function(conversation, index) {

                const item = document.createElement("div");

                item.className = "history-item";

                item.textContent = titles[index];

                if (
                    Number(conversation.id) ===
                    Number(currentConversationId)
                ) {
                    item.classList.add("active");
                }

                item.addEventListener("click", function() {

                    openConversation(conversation.id);

                });

                historyList.appendChild(item);

            });

        } catch (error) {

            console.log("History error:", error);

        }
    }

    async function createConversation(customTitle, keepSelectedFile) {

        const response = await fetch(API + "/conversations", {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                title: customTitle || ""
            })
        });

        if (!response.ok) {
            throw new Error("Create error");
        }

        const data = await response.json();

        currentConversationId =
            data.conversation_id || data.id;

        if (!currentConversationId) {
            throw new Error("Conversation ID missing");
        }

        currentRawMessages = [];

        renderVersion++;

        if (!keepSelectedFile) {
            clearSelectedFile();
        }

        showWelcome();

        await loadConversations();

        return currentConversationId;
    }

    async function confirmNewConversation() {

        if (sendingMessage) return;

        const customTitle = conversationNameInput.value.trim();

        confirmChatName.disabled = true;

        try {

            await createConversation(customTitle, false);

            closeNameModal();

            if (messageInput) {
                messageInput.focus();
            }

        } catch (error) {

            console.log("Create conversation error:", error);

            alert(translations[selectedLanguage].createError);

        } finally {

            confirmChatName.disabled = false;

        }
    }

    confirmChatName.addEventListener(
        "click",
        confirmNewConversation
    );

    cancelChatName.addEventListener(
        "click",
        closeNameModal
    );

    conversationNameInput.addEventListener("keydown", function(event) {

        if (event.key === "Enter") {

            event.preventDefault();

            confirmNewConversation();

        }

        if (event.key === "Escape") {
            closeNameModal();
        }

    });

    modalOverlay.addEventListener("click", function(event) {

        if (event.target === modalOverlay) {
            closeNameModal();
        }

    });

    async function openConversation(id) {

        currentConversationId = id;

        currentRawMessages = [];

        const thisRender = ++renderVersion;

        if (messages) {
            messages.innerHTML = "";
        }

        try {

            const response = await fetch(
                API + "/messages/" + id,
                {
                    credentials: "include"
                }
            );

            if (!response.ok) {
                throw new Error("Messages error");
            }

            const data = await response.json();

            if (
                Number(id) !== Number(currentConversationId) ||
                thisRender !== renderVersion
            ) {
                return;
            }

            const messageList = Array.isArray(data)
                ? data
                : (data.messages || []);

            currentRawMessages = messageList.map(function(item) {

                return {
                    message: item.message,
                    sender: item.sender
                };

            });

            renderConversation();

            loadConversations();

        } catch (error) {

            console.log("Open conversation error:", error);

        }
    }

    function clearSelectedFile() {

        selectedFile = null;

        if (fileInput) {
            fileInput.value = "";
        }

        if (fileName) {
            fileName.textContent = "";
        }

        if (filePreview) {
            filePreview.style.display = "none";
        }

        if (imageURL) {

            URL.revokeObjectURL(imageURL);

            imageURL = null;

        }

        if (imagePreview) {

            imagePreview.src = "";

            imagePreview.style.display = "none";

        }
    }

    if (fileButton && fileInput) {

        fileButton.addEventListener("click", function() {

            fileInput.click();

        });

    }

    if (fileInput) {

        fileInput.addEventListener("change", function(event) {

            const file = event.target.files &&
                event.target.files.item(0);

            if (!file) return;

            if (imageURL) {

                URL.revokeObjectURL(imageURL);

                imageURL = null;

            }

            selectedFile = file;

            if (fileName) {
                fileName.textContent = file.name;
            }

            if (filePreview) {
                filePreview.style.display = "flex";
            }

            if (imagePreview) {

                imagePreview.src = "";

                imagePreview.style.display = "none";

            }

            if (
                file.type.startsWith("image/") &&
                imagePreview
            ) {

                imageURL = URL.createObjectURL(file);

                imagePreview.src = imageURL;

                imagePreview.style.display = "block";

            }

        });

    }

    if (removeFile) {

        removeFile.addEventListener(
            "click",
            clearSelectedFile
        );

    }



        async function readChatResponse(response) {

        const contentType = (
            response.headers.get("content-type") || ""
        ).toLowerCase();

        if (contentType.includes("application/json")) {

            const data = await response.json();

            if (!response.ok) {

                throw new Error(
                    data.message ||
                    data.error ||
                    translations[selectedLanguage].chatError
                );

            }

            return data;
        }

        const rawText = await response.text();

        if (!response.ok) {

            let errorMessage = rawText;

            try {

                const errorData = JSON.parse(rawText);

                errorMessage =
                    errorData.message ||
                    errorData.error ||
                    rawText;

            } catch (error) {

                const dataLine = rawText
                    .split(/\r?\n/)
                    .find(function(line) {
                        return line.indexOf("data:") === 0;
                    });

                if (dataLine) {

                    try {

                        const errorData = JSON.parse(
                            dataLine.slice(5).trim()
                        );

                        errorMessage =
                            errorData.message ||
                            errorData.error ||
                            rawText;

                    } catch (ignored) {}

                }
            }

            throw new Error(
                errorMessage ||
                translations[selectedLanguage].chatError
            );
        }

        let answer = "";

        let finalData = {};

        const events = rawText.split(/\r?\n\r?\n/);

        events.forEach(function(eventText) {

            const dataLines = eventText
                .split(/\r?\n/)
                .filter(function(line) {
                    return line.indexOf("data:") === 0;
                });

            if (!dataLines.length) return;

            const payloadText = dataLines.map(function(line) {

                return line.slice(5).trim();

            }).join("\n");

            if (
                !payloadText ||
                payloadText === "[DONE]"
            ) {
                return;
            }

            let payload;

            try {

                payload = JSON.parse(payloadText);

            } catch (error) {

                answer += payloadText;

                return;
            }

            if (typeof payload === "string") {

                answer += payload;

                return;
            }

            if (!payload || typeof payload !== "object") {
                return;
            }

            finalData = Object.assign(finalData, payload);

            if (payload.type === "error" || payload.error) {

                throw new Error(
                    payload.message ||
                    payload.error ||
                    translations[selectedLanguage].chatError
                );

            }

            if (typeof payload.answer === "string") {

                answer = payload.answer;

            } else if (typeof payload.content === "string") {

                answer += payload.content;

            } else if (typeof payload.token === "string") {

                answer += payload.token;

            } else if (typeof payload.text === "string") {

                answer += payload.text;

            } else if (
                payload.delta &&
                typeof payload.delta.content === "string"
            ) {

                answer += payload.delta.content;

            } else if (
                payload.choices &&
                payload.choices[0] &&
                payload.choices[0].delta &&
                typeof payload.choices[0].delta.content === "string"
            ) {

                answer += payload.choices[0].delta.content;

            }

        });

        if (
            !answer &&
            typeof finalData.answer === "string"
        ) {
            answer = finalData.answer;
        }

        if (!answer) {

            throw new Error(
                finalData.message ||
                finalData.error ||
                translations[selectedLanguage].chatError
            );

        }

        finalData.answer = answer;

        return finalData;
    }

    async function sendMessage() {

        if (sendingMessage) return;

        const question = messageInput
            ? messageInput.value.trim()
            : "";

        const fileToSend = selectedFile;

        if (!question && !fileToSend) return;

        if (!fileToSend) {

            const exportFormat = detectExportRequest(question);

            if (exportFormat) {

                await exportLastAnswer(exportFormat);

                if (messageInput) {
                    messageInput.value = "";
                }

                return;
            }
        }

        sendingMessage = true;

        if (sendButton) {
            sendButton.disabled = true;
        }

        try {

            if (!currentConversationId) {

                await createConversation("", true);

            }

        } catch (error) {

            console.log(error);

            alert(translations[selectedLanguage].createError);

            sendingMessage = false;

            if (sendButton) {
                sendButton.disabled = false;
            }

            return;
        }

        const conversationForRequest = currentConversationId;

        const languageForDisplay = selectedLanguage;

        const formData = new FormData();

        formData.append("question", question);

        formData.append(
            "conversation_id",
            conversationForRequest
        );

        formData.append(
            "language",
            languageForDisplay
        );

        if (fileToSend) {
            formData.append("file", fileToSend);
        }

        const displayedMessage = fileToSend
            ? (
                question ? question + "\n" : ""
            ) +
            translations[languageForDisplay].file +
            " " +
            fileToSend.name
            : question;

        if (messageInput) {
            messageInput.value = "";
        }

        if (displayedMessage) {

            currentRawMessages.push({
                message: displayedMessage,
                sender: "user"
            });

        }

        renderConversation();

        const loading = addMessage(
            translations[languageForDisplay].loading,
            "ai"
        );

        try {

            const response = await fetch(API + "/chat", {
                method: "POST",
                credentials: "include",
                body: formData
            });

            const data = await readChatResponse(response);

            if (
                Number(conversationForRequest) !==
                Number(currentConversationId)
            ) {
                return;
            }

            if (loading) {
                loading.remove();
            }

            const answerElement = addMessage("", "ai");

            await typeMessage(
                answerElement,
                data.answer || ""
            );

            currentRawMessages.push({
                message: data.answer,
                sender: "assistant"
            });

            if (selectedFile === fileToSend) {
                clearSelectedFile();
            }

            renderConversation();

            await loadConversations();

        } catch (error) {

            if (loading) {

                loading.textContent =
                    error.message ||
                    translations[selectedLanguage].chatError;

            }

            console.log("Chat error:", error);

        } finally {

            sendingMessage = false;

            if (sendButton) {
                sendButton.disabled = false;
            }

            if (messageInput) {
                messageInput.focus();
            }

        }
    }

    if (sendButton) {

        sendButton.addEventListener(
            "click",
            sendMessage
        );

    }

    if (messageInput) {

        messageInput.addEventListener("keydown", function(event) {

            if (
                event.key === "Enter" &&
                !event.shiftKey
            ) {

                event.preventDefault();

                sendMessage();

            }

        });

    }

    if (newChatButton) {

        newChatButton.addEventListener("click", function() {

            if (!sendingMessage) {
                openNameModal();
            }

        });

    }

    if (sidebarToggle && sidebar) {

        sidebarToggle.addEventListener("click", function(event) {

            event.stopPropagation();

            sidebar.classList.toggle("hidden");

        });

        document.addEventListener("click", function(event) {

            if (window.innerWidth <= 1024) {

                const clickedOutside =
                    !sidebar.contains(event.target) &&
                    !sidebarToggle.contains(event.target);

                if (
                    clickedOutside &&
                    !sidebar.classList.contains("hidden")
                ) {

                    sidebar.classList.add("hidden");

                }

            }

        });

        document.addEventListener("keydown", function(event) {

            if (
                event.key === "Escape" &&
                window.innerWidth <= 1024
            ) {

                sidebar.classList.add("hidden");

            }

        });

    }

    if (accountButton && accountMenu) {

        accountButton.addEventListener("click", function(event) {

            event.stopPropagation();

            accountMenu.classList.toggle("show");

        });

    }

    document.addEventListener("click", function(event) {

        if (
            userAccount &&
            accountMenu &&
            !userAccount.contains(event.target)
        ) {

            accountMenu.classList.remove("show");

        }

    });

    if (logoutButton) {

        logoutButton.addEventListener("click", function() {

            fetch(API + "/logout", {
                method: "POST",
                credentials: "include"
            })

            .then(function(response) {

                if (response.ok) {

                    sessionStorage.removeItem("pendingQuestion");

                    window.location.href = "./index.html";

                } else {

                    alert(translations[selectedLanguage].logout);

                }

            })

            .catch(function() {

                alert(translations[selectedLanguage].serverError);

            });

        });

    }

    fetch(API + "/profile", {
        method: "GET",
        credentials: "include"
    })

    .then(function(response) {

        if (!response.ok) {

            window.location.replace("./login.html");

            return null;

        }

        return response.json();

    })

    .then(function(user) {

        if (!user) return;

        const fullname = user.fullname || "";

        const username = user.username || "کاربر";

        const initial = fullname.trim()
            ? fullname.trim().charAt(0)
            : username.trim().charAt(0);

        if (avatarInitial) {
            avatarInitial.textContent = initial || "؟";
        }

        if (menuAvatarInitial) {
            menuAvatarInitial.textContent = initial || "؟";
        }

        if (menuUsername) {
            menuUsername.textContent = username;
        }

        if (sidebarUsername) {
            sidebarUsername.textContent = username;
        }

        applyLanguage(selectedLanguage);

        const pendingQuestion = sessionStorage.getItem("pendingQuestion");

        if (pendingQuestion) {

            if (messageInput) {
                messageInput.value = pendingQuestion;
            }

            sessionStorage.removeItem("pendingQuestion");

            sendMessage();

        } else {

            showWelcome();

        }

    })

    .catch(function(error) {

        console.log("Profile error:", error);

    });

}

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initChat
    );

} else {

    initChat();

}
