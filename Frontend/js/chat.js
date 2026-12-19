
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
let typingTimer = null;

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
        loading: "در حال بررسی پرسش و آماده‌سازی پاسخ",
        searching: "در حال بررسی پرسش شما...",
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
        cancel: "انصراف"
    },

    parsi: {
        welcome: "به IranHistory AI خوش آمدی",
        description: "از تاریخ و فرهنگ سرزمین پارس پرسش کن.",
        question: "پرسش خویش را بنویس...",
        newChat: "گفت‌وگوی تازه",
        history: "پیشینه گفت‌وگوها",
        home: "بازگشت به خانه",
        title: "خردیار تاریخ ایران",
        loading: "پرسش تو در دست بررسی است",
        searching: "در حال بررسی پرسش...",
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
        cancel: "بازگشت"
    },

    en: {
        welcome: "Welcome to IranHistory AI",
        description: "Ask about Iranian history, civilization and culture.",
        question: "Write your message...",
        newChat: "New chat",
        history: "Chat history",
        home: "Back to home",
        title: "Iran History AI Assistant",
        loading: "Analyzing your question and preparing an answer",
        searching: "Reviewing your question...",
        createError: "Could not create a new conversation.",
        chatError: "Could not connect to AI.",
        fileTitle: "Choose file",
        file: "File:",
        logout: "Could not log out.",
        logoutText: "Log out",
        serverError: "Could not connect to the server.",
        editProfile: "Edit profile",
        profile: "Profile",
        nameTitle: "Conversation name",
        nameDescription: "Choose a name for your new conversation. If you leave it blank, your first question will become its title.",
        namePlaceholder: "Conversation name (optional)",
        create: "Start conversation",
        cancel: "Cancel"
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


    // پنجره انتخاب نام گفت‌وگو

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


    // ترجمه عنوان گفت‌وگوها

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

            if (!Array.isArray(data.translations) ||
                data.translations.length !== missingTitles.length) {
                throw new Error("Invalid translation response");
            }

            data.translations.forEach(function(translated, index) {
                const originalTitle = missingTitles[index];
                const translatedTitle = String(translated);

                result[missingIndexes[index]] = translatedTitle;

                titleTranslationCache[
                    language + "|" + originalTitle
                ] = translatedTitle;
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


    // صفحه خوش‌آمدگویی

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


    // افزودن پیام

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


    // نمایش سه‌نقطه هنگام فکر کردن

    function showThinking() {
        if (!messages) return null;

        const container = document.createElement("div");
        container.className = "message ai-message thinking-message";

        const text = document.createElement("span");
        text.textContent = translations[selectedLanguage].loading;

        const dots = document.createElement("span");
        dots.className = "thinking-dots";
        dots.textContent = ".";

        container.appendChild(text);
        container.appendChild(dots);

        let count = 1;

        container.dotsTimer = setInterval(function() {
            count = count >= 3 ? 1 : count + 1;
            dots.textContent = ".".repeat(count);
        }, 400);

        messages.appendChild(container);
        messages.scrollTop = messages.scrollHeight;

        return container;
    }


    // حذف وضعیت فکر کردن

    function removeThinking(container) {
        if (!container) return;

        if (container.dotsTimer) {
            clearInterval(container.dotsTimer);
            container.dotsTimer = null;
        }

        container.remove();
    }


    // تایپ تدریجی پاسخ

    function typeAnswer(element, text) {
        return new Promise(function(resolve) {
            if (!element) {
                resolve();
                return;
            }

            let index = 0;

            if (typingTimer) {
                clearTimeout(typingTimer);
                typingTimer = null;
            }

            const speed = 12;

            function typeNext() {
                if (index >= text.length) {
                    typingTimer = null;
                    resolve();
                    return;
                }

                const step = text.length > 3000 ? 5 : 2;

                element.textContent += text.slice(index, index + step);
                index += step;

                if (messages) {
                    messages.scrollTop = messages.scrollHeight;
                }

                typingTimer = setTimeout(typeNext, speed);
            }

            typeNext();
        });
    }


    // نمایش پیام‌های گفت‌وگو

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


    // تغییر زبان سایت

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


    // انتخاب زبان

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
            if (!languageButton.contains(event.target) &&
                !languageOptions.contains(event.target)) {
                languageOptions.classList.remove("show");
            }
        });
    }


    // دریافت تاریخچه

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

            const titles = await translateTitles(originalTitles, language);

            if (thisHistory !== historyVersion ||
                language !== selectedLanguage) {
                return;
            }

            if (!historyList) return;

            historyList.innerHTML = "";

            conversations.forEach(function(conversation, index) {
                const item = document.createElement("div");

                item.className = "history-item";
                item.textContent = titles[index];

                if (Number(conversation.id) === Number(currentConversationId)) {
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


    // ساخت گفت‌وگوی جدید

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

        currentConversationId = data.conversation_id || data.id;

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


    confirmChatName.addEventListener("click", confirmNewConversation);
    cancelChatName.addEventListener("click", closeNameModal);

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


    // باز کردن گفت‌وگوی قبلی

    async function openConversation(id) {
        if (sendingMessage) return;

        currentConversationId = id;
        currentRawMessages = [];

        const thisRender = ++renderVersion;

        if (messages) {
            messages.innerHTML = "";
        }

        try {
            const response = await fetch(API + "/messages/" + id, {
                credentials: "include"
            });

            if (!response.ok) {
                throw new Error("Messages error");
            }

            const data = await response.json();

            if (Number(id) !== Number(currentConversationId) ||
                thisRender !== renderVersion) {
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


    // پاک کردن فایل انتخاب‌شده

    function clearSelectedFile() {
        selectedFile = null;

        if (fileInput) {
            fileInput.value = "";
        }

        if (fileName) {
            fileName.textContent = "";
        }

        if (filePreview) {
            filePreview.hidden = true;
            filePreview.style.setProperty("display", "none", "important");
            filePreview.classList.remove("show");
        }

        if (imageURL) {
            URL.revokeObjectURL(imageURL);
            imageURL = null;
        }

        if (imagePreview) {
            imagePreview.src = "";
            imagePreview.hidden = true;
            imagePreview.style.setProperty("display", "none", "important");
        }
    }


    // انتخاب فایل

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
                filePreview.hidden = false;
                filePreview.style.removeProperty("display");
                filePreview.classList.add("show");
            }

            if (imagePreview) {
                imagePreview.src = "";
                imagePreview.hidden = true;
                imagePreview.style.setProperty("display", "none", "important");
            }

            if (file.type.startsWith("image/") && imagePreview) {
                imageURL = URL.createObjectURL(file);

                imagePreview.src = imageURL;
                imagePreview.hidden = false;
                imagePreview.style.removeProperty("display");
            }
        });
    }


    if (removeFile) {
        removeFile.addEventListener("click", clearSelectedFile);
    }


    // پردازش رویدادهای SSE

    function processSSEEvent(eventText, state) {
        const lines = eventText.split(/\r?\n/);

        for (const line of lines) {
            if (!line.startsWith("data:")) {
                continue;
            }

            const jsonText = line.substring(5).trim();

            if (!jsonText || jsonText === "[DONE]") {
                continue;
            }

            let eventData;

            try {
                eventData = JSON.parse(jsonText);
            } catch (error) {
                console.log("SSE parse error:", error);
                continue;
            }

            if (eventData.type === "chunk") {
                const content = String(eventData.content || "");

                if (!content) continue;

                // به محض رسیدن پاسخ، سه‌نقطه حذف می‌شود
                if (state.loading) {
                    removeThinking(state.loading);
                    state.loading = null;
                }

                state.answer += content;

                if (state.answerElement) {
                    state.answerElement.textContent = state.answer;
                } else {
                    state.answerElement = addMessage(
                        state.answer,
                        "ai"
                    );
                }

                if (messages) {
                    messages.scrollTop = messages.scrollHeight;
                }
            }

            if (eventData.type === "done") {
                state.finished = true;

                if (eventData.conversation_id) {
                    state.conversationId = eventData.conversation_id;
                }
            }

            if (eventData.type === "error") {
                throw new Error(
                    eventData.message ||
                    translations[selectedLanguage].chatError
                );
            }
        }
    }


    // ارسال پیام به هوش مصنوعی

    async function sendMessage() {
        if (sendingMessage) return;

        const question = messageInput
            ? messageInput.value.trim()
            : "";

        const fileToSend = selectedFile;

        if (!question && !fileToSend) {
            return;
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
        formData.append("conversation_id", conversationForRequest);
        formData.append("language", languageForDisplay);

        if (fileToSend) {
            formData.append("file", fileToSend);
        }

        const displayedMessage = fileToSend
            ? (question ? question + "\n" : "") +
              translations[languageForDisplay].file + " " +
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

        const state = {
            answer: "",
            answerElement: null,
            loading: showThinking(),
            finished: false,
            conversationId: conversationForRequest
        };

        try {
            const response = await fetch(API + "/chat", {
                method: "POST",
                credentials: "include",
                body: formData
            });

            if (!response.ok) {
                const errorText = await response.text();

                let errorMessage =
                    translations[languageForDisplay].chatError;

                try {
                    const errorData = JSON.parse(errorText);

                    errorMessage =
                        errorData.message ||
                        errorData.error ||
                        errorMessage;
                } catch (error) {
                    if (errorText) {
                        errorMessage = errorText;
                    }
                }

                throw new Error(errorMessage);
            }

            const contentType =
                response.headers.get("content-type") || "";

            // پشتیبانی از پاسخ JSON

            if (contentType.includes("application/json")) {
                const data = await response.json();

                removeThinking(state.loading);
                state.loading = null;

                if (Number(conversationForRequest) !==
                    Number(currentConversationId)) {
                    return;
                }

                const answer = String(data.answer || "");

                state.answerElement = addMessage("", "ai");

                await typeAnswer(state.answerElement, answer);

                if (fileToSend && selectedFile === fileToSend) {
                    clearSelectedFile();
                }

                currentRawMessages.push({
                    message: answer,
                    sender: "assistant"
                });

                await loadConversations();
                return;
            }

            // دریافت پاسخ زنده SSE

            if (!response.body) {
                throw new Error(
                    "مرورگر از دریافت پاسخ زنده پشتیبانی نمی‌کند."
                );
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder("utf-8");

            let buffer = "";

            while (true) {
                const result = await reader.read();

                if (result.done) {
                    break;
                }

                buffer += decoder.decode(result.value, {
                    stream: true
                });

                buffer = buffer.replace(/\r\n/g, "\n");

                let separatorIndex;

                while ((separatorIndex = buffer.indexOf("\n\n")) !== -1) {
                    const eventText = buffer.substring(
                        0,
                        separatorIndex
                    );

                    buffer = buffer.substring(separatorIndex + 2);

                    processSSEEvent(eventText, state);
                }
            }

            buffer += decoder.decode();

            if (buffer.trim()) {
                processSSEEvent(buffer, state);
            }

            if (!state.finished) {
                throw new Error(
                    "پاسخ سرور به‌درستی پایان نیافت."
                );
            }

            if (Number(conversationForRequest) !==
                Number(currentConversationId)) {
                return;
            }

            removeThinking(state.loading);
            state.loading = null;

            if (fileToSend && selectedFile === fileToSend) {
                clearSelectedFile();
            }

            if (state.answer) {
                currentRawMessages.push({
                    message: state.answer,
                    sender: "assistant"
                });
            }

            await loadConversations();

        } catch (error) {
            if (state.loading) {
                removeThinking(state.loading);
                state.loading = null;
            }

            if (!state.answer) {
                addMessage(
                    error.message ||
                    translations[languageForDisplay].chatError,
                    "ai"
                );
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


    // دکمه ارسال

    if (sendButton) {
        sendButton.addEventListener("click", sendMessage);
    }


    if (messageInput) {
        messageInput.addEventListener("keydown", function(event) {
            if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                sendMessage();
            }
        });
    }


    // گفت‌وگوی جدید

    if (newChatButton) {
        newChatButton.addEventListener("click", function() {
            if (!sendingMessage) {
                openNameModal();
            }
        });
    }


    // نوار کناری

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

                if (clickedOutside &&
                    !sidebar.classList.contains("hidden")) {
                    sidebar.classList.add("hidden");
                }
            }
        });

        document.addEventListener("keydown", function(event) {
            if (event.key === "Escape" &&
                window.innerWidth <= 1024) {
                sidebar.classList.add("hidden");
            }
        });
    }


    // منوی حساب کاربری

    if (accountButton && accountMenu) {
        accountButton.addEventListener("click", function(event) {
            event.stopPropagation();
            accountMenu.classList.toggle("show");
        });
    }

    document.addEventListener("click", function(event) {
        if (userAccount && accountMenu &&
            !userAccount.contains(event.target)) {
            accountMenu.classList.remove("show");
        }
    });


    // خروج از حساب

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


    // دریافت اطلاعات پروفایل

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

        const pendingQuestion =
            sessionStorage.getItem("pendingQuestion");

        if (pendingQuestion) {
            if (messageInput) {
                messageInput.value = pendingQuestion;
            }

            sessionStorage.removeItem("pendingQuestion");
            sendMessage();

        } else {
            showWelcome();
            loadConversations();
        }
    })
    .catch(function(error) {
        console.log("Profile error:", error);
    });
}


if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initChat);
} else {
    initChat();
}
