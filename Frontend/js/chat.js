const API = "https://iranhistory-ai.onrender.com";
const TYPING_SPEED = 100;

let currentConversationId = null;
let selectedLanguage = localStorage.getItem("siteLanguage") || "fa";
let selectedFile = null;
let imageURL = null;
let sendingMessage = false;

let currentRawMessages = [];
let titleTranslationCache = {};
let renderVersion = 0;
let historyVersion = 0;
let exportLinksByConversation = {};

let typingQueue = [];
let typingTimer = null;
let typingElement = null;
let queuedFullText = "";
let typingResolvers = [];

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
        exportSuccess: "فایل شما آماده است:",
        exportError: "ساخت فایل انجام نشد.",
        exportNoAnswer: "برای ساخت فایل، پاسخ موردنظر پیدا نشد.",
        downloadPDF: "دانلود PDF",
        downloadWord: "دانلود Word",
        preparingFile: "در حال آماده‌سازی فایل...",
        thinking: "در حال پاسخ‌گویی..."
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
        exportSuccess: "پرونده شما آماده دریافت است:",
        exportError: "ساخت پرونده انجام نشد.",
        exportNoAnswer: "برای ساخت پرونده، پاسخ موردنظر پیدا نشد.",
        downloadPDF: "دریافت PDF",
        downloadWord: "دریافت Word",
        preparingFile: "پرونده در دست آماده‌شدن است...",
        thinking: "پاسخ در دست نوشته‌شدن است..."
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
        exportSuccess: "Your file is ready:",
        exportError: "Could not create the file.",
        exportNoAnswer: "The requested answer could not be found.",
        downloadPDF: "Download PDF",
        downloadWord: "Download Word",
        preparingFile: "Preparing your file...",
        thinking: "Thinking..."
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

    // -------------------------------
    // سیستم نمایش کلمه‌به‌کلمه پاسخ
    // -------------------------------

    function resetTyping() {

        if (typingTimer) clearTimeout(typingTimer);

        typingQueue = [];
        typingTimer = null;
        typingElement = null;
        queuedFullText = "";

        typingResolvers.forEach(function(resolve) {
            resolve();
        });

        typingResolvers = [];
    }

    function finishTyping() {

        if (!typingQueue.length && !typingTimer) {
            return Promise.resolve();
        }

        return new Promise(function(resolve) {
            typingResolvers.push(resolve);
        });
    }

    function runTypingQueue() {

        if (!typingQueue.length) {

            typingTimer = null;

            const resolvers = typingResolvers.slice();
            typingResolvers = [];

            resolvers.forEach(function(resolve) {
                resolve();
            });

            return;
        }

        const word = typingQueue.shift();

        if (typingElement && typingElement.isConnected) {
            typingElement.textContent += word;

            if (messages) {
                messages.scrollTop = messages.scrollHeight;
            }
        }

        typingTimer = setTimeout(
            runTypingQueue,
            /^\s+$/.test(word) ? 0 : TYPING_SPEED
        );
    }

    function enqueueTyping(element, fullText) {

        if (!element) return;

        if (typingElement !== element) {
            resetTyping();
            typingElement = element;
            queuedFullText = "";
        }

        fullText = String(fullText || "");

        if (fullText.length > queuedFullText.length) {

            const newText = fullText.slice(queuedFullText.length);
            queuedFullText = fullText;

            const parts = newText.match(/\s+|[^\s]+/g) || [];
            typingQueue.push(...parts);
        }

        if (!typingTimer) runTypingQueue();
    }

    // -------------------------------
    // پنجره نام گفت‌وگو
    // -------------------------------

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

    // -------------------------------
    // استایل‌ها
    // -------------------------------

    function addThinkingStyles() {

        if (document.getElementById("thinkingAnimationStyles")) return;

        const style = document.createElement("style");
        style.id = "thinkingAnimationStyles";

        style.textContent = `
            .thinking-indicator {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                min-height: 24px;
            }

            .thinking-dot {
                display: inline-block;
                width: 7px;
                height: 7px;
                border-radius: 50%;
                background: currentColor;
                opacity: 0.35;
                animation: iranThinking 1.2s infinite ease-in-out;
            }

            .thinking-dot:nth-child(2) {
                animation-delay: 0.18s;
            }

            .thinking-dot:nth-child(3) {
                animation-delay: 0.36s;
            }

            @keyframes iranThinking {
                0%, 60%, 100% {
                    transform: translateY(0);
                    opacity: 0.35;
                }
                30% {
                    transform: translateY(-5px);
                    opacity: 1;
                }
            }

            .export-download-link {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                margin-top: 10px;
                margin-left: 5px;
                padding: 9px 16px;
                border-radius: 9px;
                text-decoration: none;
                font-weight: 600;
                cursor: pointer;
                border: 1px solid currentColor;
            }

            .message.user-message,
            .message.ai-message {
                cursor: copy;
            }
        `;

        document.head.appendChild(style);
    }

    addThinkingStyles();

    // -------------------------------
    // کپی متن پیام
    // -------------------------------

    async function copyMessageText(message) {

        if (!message) return;

        const text = message.textContent.trim();

        if (!text) return;

        try {

            if (navigator.clipboard && window.isSecureContext) {

                await navigator.clipboard.writeText(text);

            } else {

                const textarea = document.createElement("textarea");

                textarea.value = text;
                textarea.style.position = "fixed";
                textarea.style.opacity = "0";

                document.body.appendChild(textarea);
                textarea.select();

                const copied = document.execCommand("copy");

                textarea.remove();

                if (!copied) {
                    throw new Error("Copy failed");
                }
            }

            const oldTitle = message.title;
            message.title = "کپی شد!";

            setTimeout(function() {
                message.title = oldTitle;
            }, 1200);

        } catch (error) {
            console.log("Copy error:", error);
        }
    }

    // -------------------------------
    // ترجمه عنوان گفت‌وگوها
    // -------------------------------

    async function translateTitles(titles, language) {

        if (language === "fa" || !titles.length) return titles;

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

        if (!missingTitles.length) return result;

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

            if (!response.ok) throw new Error("Title translation failed");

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

    // -------------------------------
    // نمایش پیام‌ها
    // -------------------------------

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
        message.style.cursor = "copy";
        message.title = "برای کپی کردن متن کلیک کنید";

        message.addEventListener("click", function() {
            copyMessageText(message);
        });

        messages.appendChild(message);
        messages.scrollTop = messages.scrollHeight;

        return message;
    }

    function addThinkingMessage() {

        const message = addMessage("", "ai");

        if (!message) return null;

        const indicator = document.createElement("span");
        indicator.className = "thinking-indicator";

        for (let i = 0; i < 3; i++) {
            const dot = document.createElement("span");
            dot.className = "thinking-dot";
            indicator.appendChild(dot);
        }

        message.appendChild(indicator);

        return message;
    }

    // -------------------------------
    // تشخیص پاسخ‌های تأییدی
    // -------------------------------

    function isAcknowledgementMessage(text) {

        const value = String(text || "")
            .replace(/\s+/g, " ")
            .trim()
            .toLowerCase();

        if (!value) return true;

        const patterns = [
            /^حتماً[.!؟، ]*$/,
            /^بله[.!؟، ]*$/,
            /^انجام می.?دهم[.!؟، ]*$/,
            /^فایل شما آماده است[.!؟، ]*$/,
            /^مقاله را آماده می.?کنم[.!؟، ]*$/,
            /^در حال آماده.?سازی فایل[.!؟، ]*$/,
            /^your file is ready[.!? ]*$/,
            /^sure[.!? ]*$/,
            /^i will prepare it[.!? ]*$/
        ];

        return patterns.some(function(pattern) {
            return pattern.test(value);
        });
    }

    // -------------------------------
    // دریافت آخرین پاسخ واقعی از سرور
    // -------------------------------

    async function findPreviousExportTarget(conversationId) {

        if (!conversationId) return null;

        const response = await fetch(
            API + "/messages/" + conversationId,
            {
                method: "GET",
                credentials: "include",
                cache: "no-store"
            }
        );

        if (!response.ok) {
            throw new Error("دریافت تاریخچه برای ساخت فایل ناموفق بود.");
        }

        const data = await response.json();

        const messageList = Array.isArray(data)
            ? data
            : (data.messages || []);

        for (let i = messageList.length - 1; i >= 0; i--) {

            const item = messageList[i];

            if (item.sender !== "assistant") continue;
            if (item.id === null || item.id === undefined) continue;

            const content = String(item.message || "").trim();

            if (!content) continue;
            if (isAcknowledgementMessage(content)) continue;

            return item.id;
        }

        return null;
    }

    // -------------------------------
    // تشخیص درخواست PDF و Word
    // -------------------------------

    function detectExportRequest(text) {

        if (!text) return null;

        const normalized = text.toLowerCase()
            .replace(/ي/g, "ی")
            .replace(/ك/g, "ک")
            .replace(/‌/g, " ")
            .replace(/\s+/g, " ")
            .trim();

        const hasPDF =
            /\bpdf\b|پی\s*دی\s*اف/i.test(normalized);

        const hasWord =
            /\bword\b|\bdocx\b|ورد|وُرد/i.test(normalized);

        if (!hasPDF && !hasWord) return null;

        const format = hasPDF ? "pdf" : "docx";

        const hasContentType =
            /مقاله|گزارش|تحقیق|انشا|متن|essay|article|report/i.test(normalized);

        const hasReference =
            /این\s+(پاسخ|مقاله|متن|گزارش|تحقیق)|همین\s+(پاسخ|مقاله|متن|گزارش|تحقیق)|مقاله\s+بالا|متن\s+بالا|پاسخ\s+بالا|گزارش\s+بالا|تحقیق\s+بالا|پاسخ\s+قبلی|مقاله\s+قبلی|متن\s+قبلی|جواب\s+قبلی|above|previous\s+(answer|article|text|report)/i.test(normalized);

        const hasGenerationVerb =
            /بنویس|بنویسید|بنویسم|نگارش\s+کن|تألیف\s+کن|تالیف\s+کن|تولید\s+کن|ایجاد\s+کن|generate|write|compose|draft/i.test(normalized);

        const generateFirst =
            hasContentType &&
            hasGenerationVerb &&
            !hasReference;

        const exportIntent =
            /کن|کنید|تبدیل|بساز|بسازید|تهیه|درست|خروجی|دانلود|ذخیره|دریافت|export|convert|make|download|save/i.test(normalized);

        if (!exportIntent) return null;

        return {
            format: format,
            generateFirst: generateFirst
        };
    }

    // -------------------------------
    // پیام دانلود فایل
    // -------------------------------

    function appendExportMessage(item) {

        const message = document.createElement("div");

        message.className = "message ai-message";
        message.textContent = item.message;

        const link = document.createElement("a");

        link.href = item.exportURL;
        link.download = item.fileName;
        link.className = "export-download-link";

        link.textContent = item.format === "pdf"
            ? translations[selectedLanguage].downloadPDF
            : translations[selectedLanguage].downloadWord;

        message.appendChild(document.createElement("br"));
        message.appendChild(link);

        messages.appendChild(message);

        return message;
    }

    function appendConversationItem(item) {

        if (item.exportURL) {
            appendExportMessage(item);
            return;
        }

        addMessage(
            item.message,
            item.sender === "user" ? "user" : "ai"
        );
    }

    // -------------------------------
    // ساخت PDF و Word
    // -------------------------------

    async function exportLastAnswer(format, fromSend, messageId) {

        if (
            !currentConversationId ||
            messageId === null ||
            messageId === undefined ||
            String(messageId).trim() === ""
        ) {

            addMessage(
                translations[selectedLanguage].exportNoAnswer,
                "ai"
            );

            return;
        }

        const matchingMessage = currentRawMessages.some(function(item) {

            return item.sender === "assistant" &&
                item.id !== undefined &&
                item.id !== null &&
                String(item.id) === String(messageId) &&
                String(item.message || "").trim() &&
                !item.exportURL;
        });

        if (!matchingMessage) {

            addMessage(
                translations[selectedLanguage].exportNoAnswer,
                "ai"
            );

            return;
        }

        if (!fromSend) {
            sendingMessage = true;
            if (sendButton) sendButton.disabled = true;
        }

        const language = selectedLanguage;
        const conversationForExport = currentConversationId;

        const loading = addMessage(
            translations[language].preparingFile,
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
                    conversation_id: conversationForExport,
                    message_id: messageId,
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

            if (!blob.size) {
                throw new Error(translations[language].exportError);
            }

            const fileURL = URL.createObjectURL(blob);

            const fileName = format === "pdf"
                ? "IranHistory-AI.pdf"
                : "IranHistory-AI.docx";

            const exportMessage = {
                id: null,
                sender: "assistant",
                message: translations[language].exportSuccess,
                exportURL: fileURL,
                fileName: fileName,
                format: format
            };

            currentRawMessages.push(exportMessage);

            if (!exportLinksByConversation[conversationForExport]) {
                exportLinksByConversation[conversationForExport] = [];
            }

            exportLinksByConversation[conversationForExport].push(
                exportMessage
            );

            if (loading && loading.isConnected) {

                loading.textContent = exportMessage.message;

                const link = document.createElement("a");

                link.href = fileURL;
                link.download = fileName;
                link.className = "export-download-link";

                link.textContent = format === "pdf"
                    ? translations[language].downloadPDF
                    : translations[language].downloadWord;

                loading.appendChild(document.createElement("br"));
                loading.appendChild(link);
            }

        } catch (error) {

            if (loading) {
                loading.textContent =
                    error.message ||
                    translations[language].exportError;
            }

            console.log("Export error:", error);

        } finally {

            if (!fromSend) {
                sendingMessage = false;

                if (sendButton) sendButton.disabled = false;
                if (messageInput) messageInput.focus();
            }
        }
    }

    // -------------------------------
    // نمایش تاریخچه گفت‌وگو
    // -------------------------------

    function renderConversation() {

        if (!messages) return;

        messages.innerHTML = "";

        if (!currentRawMessages.length) {
            showWelcome();
            return;
        }

        currentRawMessages.forEach(function(item) {
            appendConversationItem(item);
        });

        messages.scrollTop = messages.scrollHeight;
    }

    // -------------------------------
    // تغییر زبان
    // -------------------------------

    function applyLanguage(code) {

        if (!translations[code]) code = "fa";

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

        if (fileButton) fileButton.title = t.fileTitle;

        modalTitle.textContent = t.nameTitle;
        modalDescription.textContent = t.nameDescription;
        conversationNameInput.placeholder = t.namePlaceholder;

        confirmChatName.textContent = t.create;
        cancelChatName.textContent = t.cancel;

        document.documentElement.dir = code === "en" ? "ltr" : "rtl";
        document.documentElement.lang = code === "en" ? "en" : "fa";

        document.body.classList.toggle("english", code === "en");

        renderConversation();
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

    // -------------------------------
    // انتخاب زبان
    // -------------------------------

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

    // -------------------------------
    // دریافت فهرست گفت‌وگوها
    // -------------------------------

    async function loadConversations() {

        const thisHistory = ++historyVersion;
        const language = selectedLanguage;

        try {

            const response = await fetch(API + "/conversations", {
                credentials: "include"
            });

            if (!response.ok) throw new Error("History error");

            const data = await response.json();

            const conversations = Array.isArray(data)
                ? data
                : (data.conversations || []);

            const originalTitles = conversations.map(function(conversation) {
                return conversation.title || "گفت‌وگوی جدید";
            });

            const titles = await translateTitles(originalTitles, language);

            if (
                thisHistory !== historyVersion ||
                language !== selectedLanguage
            ) return;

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

    // -------------------------------
    // ساخت گفت‌وگوی جدید
    // -------------------------------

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

        if (!response.ok) throw new Error("Create error");

        const data = await response.json();

        currentConversationId =
            data.conversation_id || data.id;

        if (!currentConversationId) {
            throw new Error("Conversation ID missing");
        }

        resetTyping();

        currentRawMessages = [];
        renderVersion++;

        if (!keepSelectedFile) clearSelectedFile();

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

            if (messageInput) messageInput.focus();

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

        if (event.key === "Escape") closeNameModal();
    });

    modalOverlay.addEventListener("click", function(event) {
        if (event.target === modalOverlay) closeNameModal();
    });

    // -------------------------------
    // باز کردن گفت‌وگوی قبلی
    // -------------------------------

    async function openConversation(id) {

        resetTyping();

        currentConversationId = id;
        currentRawMessages = [];

        const thisRender = ++renderVersion;

        if (messages) messages.innerHTML = "";

        try {

            const response = await fetch(
                API + "/messages/" + id,
                { credentials: "include" }
            );

            if (!response.ok) throw new Error("Messages error");

            const data = await response.json();

            if (
                Number(id) !== Number(currentConversationId) ||
                thisRender !== renderVersion
            ) return;

            const messageList = Array.isArray(data)
                ? data
                : (data.messages || []);

            currentRawMessages = messageList.map(function(item) {
                return {
                    id: item.id,
                    message: item.message,
                    sender: item.sender
                };
            });

            const savedExports =
                exportLinksByConversation[String(id)] || [];

            savedExports.forEach(function(item) {
                currentRawMessages.push(item);
            });

            renderConversation();
            loadConversations();

        } catch (error) {
            console.log("Open conversation error:", error);
        }
    }

    // -------------------------------
    // مدیریت فایل
    // -------------------------------

    function clearSelectedFile() {

        selectedFile = null;

        if (fileInput) fileInput.value = "";
        if (fileName) fileName.textContent = "";
        if (filePreview) filePreview.style.display = "none";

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

            if (fileName) fileName.textContent = file.name;
            if (filePreview) filePreview.style.display = "flex";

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
        removeFile.addEventListener("click", clearSelectedFile);
    }

    // -------------------------------
    // خواندن پاسخ سرور و SSE
    // -------------------------------

    async function readChatResponse(response, onChunk) {

        const contentType = (
            response.headers.get("content-type") || ""
        ).toLowerCase();

        if (!response.ok) {

            let errorMessage = translations[selectedLanguage].chatError;

            try {

                const data = await response.json();

                errorMessage =
                    data.message ||
                    data.error ||
                    errorMessage;

            } catch (error) {}

            throw new Error(errorMessage);
        }

        if (contentType.includes("application/json")) {

            const data = await response.json();

            if (data.answer && onChunk) onChunk(data.answer);

            return data;
        }

        if (!response.body || !response.body.getReader) {
            throw new Error(translations[selectedLanguage].chatError);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8");

        let buffer = "";
        let answer = "";
        let finalData = {};

        function processEvent(eventText) {

            const lines = eventText.split(/\r?\n/);

            const dataLines = lines.filter(function(line) {
                return line.indexOf("data:") === 0;
            });

            if (!dataLines.length) return;

            const payloadText = dataLines.map(function(line) {
                return line.slice(5).trim();
            }).join("\n");

            if (!payloadText || payloadText === "[DONE]") return;

            let payload;

            try {
                payload = JSON.parse(payloadText);
            } catch (error) {

                answer += payloadText;

                if (onChunk) onChunk(answer);

                return;
            }

            if (!payload || typeof payload !== "object") return;

            finalData = Object.assign(finalData, payload);

            if (payload.type === "error" || payload.error) {
                throw new Error(
                    payload.message ||
                    payload.error ||
                    translations[selectedLanguage].chatError
                );
            }

            if (
                payload.type === "chunk" &&
                typeof payload.content === "string"
            ) {

                answer += payload.content;

                if (onChunk) onChunk(answer);

            } else if (typeof payload.answer === "string") {

                answer = payload.answer;

                if (onChunk) onChunk(answer);
            }
        }

        while (true) {

            const result = await reader.read();

            if (result.done) {
                buffer += decoder.decode();
                break;
            }

            buffer += decoder.decode(
                result.value,
                { stream: true }
            );

            const events = buffer.split(/\r?\n\r?\n/);
            buffer = events.pop() || "";

            events.forEach(processEvent);
        }

        if (buffer.trim()) processEvent(buffer);

        if (!answer && typeof finalData.answer === "string") {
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

    // -------------------------------
    // ارسال پیام
    // -------------------------------

    async function sendMessage() {

        if (sendingMessage) return;

        const originalQuestion = messageInput
            ? messageInput.value.trim()
            : "";

        const fileToSend = selectedFile;

        if (!originalQuestion && !fileToSend) return;

        const exportRequest = !fileToSend
            ? detectExportRequest(originalQuestion)
            : null;

        let exportAfterAnswer = null;
        let exportTargetMessageId = null;
        let exportUsesNewAnswer = false;

        if (exportRequest) {
            exportAfterAnswer = exportRequest.format;
            exportUsesNewAnswer = exportRequest.generateFirst;
        }

        const question = originalQuestion;

        sendingMessage = true;

        if (sendButton) sendButton.disabled = true;

        try {

            if (!currentConversationId) {
                await createConversation("", true);
            }

        } catch (error) {

            console.log(error);
            alert(translations[selectedLanguage].createError);

            sendingMessage = false;

            if (sendButton) sendButton.disabled = false;

            return;
        }

        const conversationForRequest = currentConversationId;
        const languageForDisplay = selectedLanguage;

        // مهم: قبل از ارسال درخواست جدید، پاسخ قبلی از دیتابیس خوانده می‌شود.
        // بنابراین پیام جدید هنوز وارد تاریخچه نشده و نمی‌تواند اشتباهاً انتخاب شود.
        if (exportAfterAnswer && !exportUsesNewAnswer) {

            try {

                exportTargetMessageId =
                    await findPreviousExportTarget(conversationForRequest);

            } catch (error) {

                console.log("Find export target error:", error);

                addMessage(
                    translations[selectedLanguage].exportNoAnswer,
                    "ai"
                );

                sendingMessage = false;

                if (sendButton) sendButton.disabled = false;

                return;
            }
        }

        const formData = new FormData();

        formData.append("question", question);
        formData.append("conversation_id", conversationForRequest);
        formData.append("language", languageForDisplay);

        if (fileToSend) {
            formData.append("file", fileToSend);
        }

        const displayedMessage = fileToSend
            ? (
                originalQuestion ? originalQuestion + "\n" : ""
            ) +
            translations[languageForDisplay].file +
            " " +
            fileToSend.name
            : originalQuestion;

        if (messageInput) messageInput.value = "";

        if (displayedMessage) {
            currentRawMessages.push({
                id: null,
                message: displayedMessage,
                sender: "user"
            });
        }

        renderConversation();

        const loading = addThinkingMessage();

        let answerElement = null;
        let latestAnswer = "";

        try {

            const response = await fetch(API + "/chat", {
                method: "POST",
                credentials: "include",
                body: formData
            });

            const data = await readChatResponse(
                response,
                function(answer) {

                    latestAnswer = answer;

                    if (loading && loading.isConnected) {
                        loading.remove();
                    }

                    if (!answerElement) {
                        answerElement = addMessage("", "ai");
                    }

                    if (answerElement) {
                        enqueueTyping(answerElement, latestAnswer);
                    }
                }
            );

            await finishTyping();

            if (
                Number(conversationForRequest) !==
                Number(currentConversationId)
            ) {
                return;
            }

            if (loading) loading.remove();

            if (!data.message_id) {
                throw new Error(
                    "شناسه پاسخ از سرور دریافت نشد. لطفاً دوباره تلاش کن."
                );
            }

            if (!answerElement) {
                answerElement = addMessage(data.answer || "", "ai");
            }

            currentRawMessages.push({
                id: data.message_id,
                message: data.answer,
                sender: "assistant"
            });

            if (selectedFile === fileToSend) {
                clearSelectedFile();
            }

            renderConversation();
            await loadConversations();

            // -------------------------------
            // خروجی گرفتن از پاسخ موردنظر
            // -------------------------------

            if (exportAfterAnswer) {

                let targetMessageId = null;

                if (exportUsesNewAnswer) {

                    // اگر کاربر مقاله جدید خواسته، پاسخ تازه خروجی گرفته می‌شود.
                    targetMessageId = data.message_id;

                } else {

                    // در غیر این صورت آخرین پاسخ قبلی انتخاب می‌شود.
                    targetMessageId = exportTargetMessageId;
                }

                if (
                    targetMessageId !== null &&
                    targetMessageId !== undefined
                ) {

                    await exportLastAnswer(
                        exportAfterAnswer,
                        true,
                        targetMessageId
                    );

                } else {

                    addMessage(
                        translations[selectedLanguage].exportNoAnswer,
                        "ai"
                    );
                }
            }

        } catch (error) {

            if (loading && loading.isConnected) {

                loading.textContent =
                    error.message ||
                    translations[selectedLanguage].chatError;

            } else if (answerElement && !latestAnswer) {

                answerElement.textContent =
                    error.message ||
                    translations[selectedLanguage].chatError;

            } else if (!loading && !answerElement) {

                addMessage(
                    error.message ||
                    translations[selectedLanguage].chatError,
                    "ai"
                );
            }

            console.log("Chat error:", error);

        } finally {

            sendingMessage = false;

            if (sendButton) sendButton.disabled = false;
            if (messageInput) messageInput.focus();
        }
    }

    // -------------------------------
    // دکمه ارسال و Enter
    // -------------------------------

    if (sendButton) {
        sendButton.addEventListener("click", sendMessage);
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

    // -------------------------------
    // گفت‌وگوی جدید
    // -------------------------------

    if (newChatButton) {

        newChatButton.addEventListener("click", function() {

            if (!sendingMessage) openNameModal();
        });
    }

    // -------------------------------
    // باز و بسته کردن سایدبار
    // -------------------------------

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

    // -------------------------------
    // منوی حساب کاربری
    // -------------------------------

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

    // -------------------------------
    // خروج از حساب
    // -------------------------------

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

    // -------------------------------
    // دریافت اطلاعات پروفایل
    // -------------------------------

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

        if (avatarInitial) avatarInitial.textContent = initial || "؟";
        if (menuAvatarInitial) menuAvatarInitial.textContent = initial || "؟";
        if (menuUsername) menuUsername.textContent = username;
        if (sidebarUsername) sidebarUsername.textContent = username;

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

// -------------------------------
// راه‌اندازی
// -------------------------------

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initChat);
} else {
    initChat();
}
