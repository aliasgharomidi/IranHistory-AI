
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
    titleTranslationCache = JSON.parse(localStorage.getItem("titleTranslationCache") || "{}");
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
        thinking: "در حال پاسخ‌گویی...",
        copied: "کپی شد!"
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
        thinking: "پاسخ در دست نوشته‌شدن است...",
        copied: "رونوشت شد!"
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
        thinking: "Thinking...",
        copied: "Copied!"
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

    function resetTyping() {
        if (typingTimer) clearTimeout(typingTimer);
        typingQueue = [];
        typingTimer = null;
        typingElement = null;
        queuedFullText = "";
        typingResolvers.forEach(resolve => resolve());
        typingResolvers = [];
    }

    function finishTyping() {
        if (!typingQueue.length && !typingTimer) return Promise.resolve();
        return new Promise(resolve => typingResolvers.push(resolve));
    }

    function runTypingQueue() {
        if (!typingQueue.length) {
            typingTimer = null;
            const resolvers = typingResolvers.slice();
            typingResolvers = [];
            resolvers.forEach(resolve => resolve());
            return;
        }

        const word = typingQueue.shift();

        if (typingElement && typingElement.isConnected) {
            typingElement.textContent += word;
            if (messages) messages.scrollTop = messages.scrollHeight;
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
            typingQueue.push(...(newText.match(/\s+|[^\s]+/g) || []));
        }

        if (!typingTimer) runTypingQueue();
    }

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

    function addStyles() {
        if (document.getElementById("chatExtraStyles")) return;

        const style = document.createElement("style");
        style.id = "chatExtraStyles";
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
                opacity: .35;
                animation: iranThinking 1.2s infinite ease-in-out;
            }
            .thinking-dot:nth-child(2) { animation-delay: .18s; }
            .thinking-dot:nth-child(3) { animation-delay: .36s; }
            @keyframes iranThinking {
                0%, 60%, 100% { transform: translateY(0); opacity: .35; }
                30% { transform: translateY(-5px); opacity: 1; }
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
            .message.user-message, .message.ai-message { cursor: copy; }
            .chat-copy-toast {
                position: fixed;
                left: 50%;
                bottom: 28px;
                transform: translate(-50%, 15px);
                z-index: 99999;
                padding: 11px 20px;
                border-radius: 10px;
                background: #202b3d;
                color: #fff;
                font-size: 14px;
                opacity: 0;
                pointer-events: none;
                transition: opacity .2s ease, transform .2s ease;
            }
            .chat-copy-toast.show {
                opacity: 1;
                transform: translate(-50%, 0);
            }
        `;
        document.head.appendChild(style);
    }

    addStyles();

    let toastTimer = null;

    function showCopyToast() {
        let toast = document.getElementById("chatCopyToast");

        if (!toast) {
            toast = document.createElement("div");
            toast.id = "chatCopyToast";
            toast.className = "chat-copy-toast";
            document.body.appendChild(toast);
        }

        toast.textContent = translations[selectedLanguage].copied;
        toast.classList.add("show");

        if (toastTimer) clearTimeout(toastTimer);

        toastTimer = setTimeout(() => {
            toast.classList.remove("show");
        }, 1200);
    }

    async function copyMessageText(message) {
        if (!message || message.dataset.copyable === "false") return;

        const text = message.innerText.trim();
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
                if (!copied) throw new Error("Copy failed");
            }

            showCopyToast();
        } catch (error) {
            console.log("Copy error:", error);
        }
    }

    async function translateTitles(titles, language) {
        if (language === "fa" || !titles.length) return titles;

        const result = new Array(titles.length);
        const missingTitles = [];
        const missingIndexes = [];

        titles.forEach((title, index) => {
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
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    texts: missingTitles,
                    language: language
                })
            });

            if (!response.ok) throw new Error("Title translation failed");

            const data = await response.json();

            if (!Array.isArray(data.translations) ||
                data.translations.length !== missingTitles.length) {
                throw new Error("Invalid title translation response");
            }

            data.translations.forEach((translated, index) => {
                const originalTitle = missingTitles[index];
                result[missingIndexes[index]] = translated;
                titleTranslationCache[language + "|" + originalTitle] = translated;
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

    function addMessage(text, sender, copyable) {
        if (!messages) return null;

        const message = document.createElement("div");
        message.className = sender === "user"
            ? "message user-message"
            : "message ai-message";

        message.textContent = text;
        message.dataset.copyable = copyable === false ? "false" : "true";

        if (copyable !== false) {
            message.title = selectedLanguage === "en"
                ? "Click to copy"
                : "برای کپی کردن متن کلیک کنید";

            message.addEventListener("click", function(event) {
                if (event.target.closest("a")) return;
                copyMessageText(message);
            });
        } else {
            message.style.cursor = "default";
        }

        messages.appendChild(message);
        messages.scrollTop = messages.scrollHeight;
        return message;
    }

    function addThinkingMessage() {
        const message = addMessage("", "ai", false);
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

        return patterns.some(pattern => pattern.test(value));
    }

    async function findPreviousExportTarget(conversationId) {
        if (!conversationId) return null;

        const response = await fetch(API + "/messages/" + conversationId, {
            method: "GET",
            credentials: "include",
            cache: "no-store"
        });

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

            if (!content || isAcknowledgementMessage(content)) continue;

            return item.id;
        }

        return null;
    }

    function detectExportRequest(text) {
        if (!text) return null;

        const normalized = text.toLowerCase()
            .replace(/ي/g, "ی")
            .replace(/ك/g, "ک")
            .replace(/‌/g, " ")
            .replace(/\s+/g, " ")
            .trim();

        const hasPDF = /\bpdf\b|پی\s*دی\s*اف/i.test(normalized);
        const hasWord = /\bword\b|\bdocx\b|ورد|وُرد/i.test(normalized);

        if (!hasPDF && !hasWord) return null;

        const format = hasPDF ? "pdf" : "docx";

        const hasContentType =
            /مقاله|گزارش|تحقیق|انشا|متن|essay|article|report/i.test(normalized);

        const hasReference =
            /این\s+(پاسخ|مقاله|متن|گزارش|تحقیق)|همین\s+(پاسخ|مقاله|متن|گزارش|تحقیق)|مقاله\s+بالا|متن\s+بالا|پاسخ\s+بالا|گزارش\s+بالا|تحقیق\s+بالا|پاسخ\s+قبلی|مقاله\s+قبلی|متن\s+قبلی|جواب\s+قبلی|همین|قبلی|above|previous\s+(answer|article|text|report)/i.test(normalized);

        const hasGenerationVerb =
            /بنویس|بنویسید|بنویسم|نگارش|تألیف|تالیف|تولید|ایجاد|آماده|تهیه|بساز|برام|برایم|می\s*خوام|می\s*خواهم|میخوام|میخواهم|می\s*نویسی|بنویسه|write|generate|compose|draft|prepare|create/i.test(normalized);

        const hasExportVerb =
            /تبدیل|خروجی|دانلود|ذخیره|دریافت|بساز|بسازید|درست\s*کن|کن|کنید|export|convert|download|save/i.test(normalized);

        const onlyFormat =
            /^(ورد|وُرد|word|docx|pdf|پی\s*دی\s*اف)$/i.test(normalized);

        if (!hasReference &&
            (hasGenerationVerb ||
             (hasContentType && /درباره|راجع\s*به|پیرامون/i.test(normalized)))) {
            return {
                format: format,
                generateFirst: true
            };
        }

        if (hasReference || hasExportVerb || onlyFormat) {
            return {
                format: format,
                generateFirst: false
            };
        }

        if (hasContentType && hasGenerationVerb) {
            return {
                format: format,
                generateFirst: true
            };
        }

        return null;
    }

    function appendExportMessage(item) {
        const message = document.createElement("div");
        message.className = "message ai-message";
        message.dataset.copyable = "false";
        message.style.cursor = "default";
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

        addMessage(item.message, item.sender === "user" ? "user" : "ai");
    }

    async function exportLastAnswer(format, fromSend, messageId) {
        if (!currentConversationId ||
            messageId === null ||
            messageId === undefined ||
            String(messageId).trim() === "") {
            addMessage(translations[selectedLanguage].exportNoAnswer, "ai");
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
            "ai",
            false
        );

        try {
            const response = await fetch(API + "/export", {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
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
                    errorMessage = data.message || data.error || errorMessage;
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

            exportLinksByConversation[conversationForExport].push(exportMessage);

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
                    error.message || translations[language].exportError;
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

    function renderConversation() {
        if (!messages) return;

        messages.innerHTML = "";

        if (!currentRawMessages.length) {
            showWelcome();
            return;
        }

        currentRawMessages.forEach(appendConversationItem);
        messages.scrollTop = messages.scrollHeight;
    }

    function applyLanguage(code) {
        if (!translations[code]) code = "fa";

        selectedLanguage = code;
        localStorage.setItem("siteLanguage", code);

        const t = translations[code];

        document.querySelectorAll("[data-key]").forEach(element => {
            const key = element.dataset.key;
            if (t[key] !== undefined) element.textContent = t[key];
        });

        document.querySelectorAll("[data-placeholder]").forEach(element => {
            const key = element.dataset.placeholder;
            if (t[key] !== undefined) element.placeholder = t[key];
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

    if (languageButton && languageOptions) {
        languageButton.addEventListener("click", event => {
            event.stopPropagation();
            languageOptions.classList.toggle("show");
        });

        document.querySelectorAll(".language-option").forEach(option => {
            option.addEventListener("click", () => {
                applyLanguage(option.dataset.code);
                languageOptions.classList.remove("show");
            });
        });

        document.addEventListener("click", event => {
            if (!languageButton.contains(event.target) &&
                !languageOptions.contains(event.target)) {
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

            if (!response.ok) throw new Error("History error");

            const data = await response.json();
            const conversations = Array.isArray(data)
                ? data
                : (data.conversations || []);

            const originalTitles = conversations.map(conversation =>
                conversation.title || "گفت‌وگوی جدید"
            );

            const titles = await translateTitles(originalTitles, language);

            if (thisHistory !== historyVersion ||
                language !== selectedLanguage) return;

            if (!historyList) return;

            historyList.innerHTML = "";

            conversations.forEach((conversation, index) => {
                const item = document.createElement("div");
                item.className = "history-item";
                item.textContent = titles[index];

                if (Number(conversation.id) === Number(currentConversationId)) {
                    item.classList.add("active");
                }

                item.addEventListener("click", () =>
                    openConversation(conversation.id)
                );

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
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title: customTitle || "" })
        });

        if (!response.ok) throw new Error("Create error");

        const data = await response.json();
        currentConversationId = data.conversation_id || data.id;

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

    conversationNameInput.addEventListener("keydown", event => {
        if (event.key === "Enter") {
            event.preventDefault();
            confirmNewConversation();
        }

        if (event.key === "Escape") closeNameModal();
    });

    modalOverlay.addEventListener("click", event => {
        if (event.target === modalOverlay) closeNameModal();
    });

    async function openConversation(id) {
        resetTyping();
        currentConversationId = id;
        currentRawMessages = [];

        const thisRender = ++renderVersion;

        if (messages) messages.innerHTML = "";

        try {
            const response = await fetch(API + "/messages/" + id, {
                credentials: "include"
            });

            if (!response.ok) throw new Error("Messages error");

            const data = await response.json();

            if (Number(id) !== Number(currentConversationId) ||
                thisRender !== renderVersion) return;

            const messageList = Array.isArray(data)
                ? data
                : (data.messages || []);

            currentRawMessages = messageList.map(item => ({
                id: item.id,
                message: item.message,
                sender: item.sender
            }));

            const savedExports = exportLinksByConversation[String(id)] || [];
            savedExports.forEach(item => currentRawMessages.push(item));

            renderConversation();
            loadConversations();
        } catch (error) {
            console.log("Open conversation error:", error);
        }
    }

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
        fileButton.addEventListener("click", () => fileInput.click());
    }

    if (fileInput) {
        fileInput.addEventListener("change", event => {
            const file = event.target.files && event.target.files.item(0);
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

            if (file.type.startsWith("image/") && imagePreview) {
                imageURL = URL.createObjectURL(file);
                imagePreview.src = imageURL;
                imagePreview.style.display = "block";
            }
        });
    }

    if (removeFile) {
        removeFile.addEventListener("click", clearSelectedFile);
    }

    async function readChatResponse(response, onChunk) {
        const contentType =
            (response.headers.get("content-type") || "").toLowerCase();

        if (!response.ok) {
            let errorMessage = translations[selectedLanguage].chatError;

            try {
                const data = await response.json();
                errorMessage = data.message || data.error || errorMessage;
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
            const dataLines = lines.filter(line =>
                line.indexOf("data:") === 0
            );

            if (!dataLines.length) return;

            const payloadText = dataLines
                .map(line => line.slice(5).trim())
                .join("\n");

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

            if (payload.type === "chunk" &&
                typeof payload.content === "string") {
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

            buffer += decoder.decode(result.value, { stream: true });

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

        const exportAfterAnswer = exportRequest
            ? exportRequest.format
            : null;

        const exportUsesNewAnswer = exportRequest
            ? exportRequest.generateFirst
            : false;

        const question = originalQuestion;

        sendingMessage = true;

        if (sendButton) sendButton.disabled = true;

        try {
            if (exportAfterAnswer && !exportUsesNewAnswer) {
                if (!currentConversationId) {
                    addMessage(
                        translations[selectedLanguage].exportNoAnswer,
                        "ai"
                    );
                    return;
                }

                const targetMessageId = await findPreviousExportTarget(
                    currentConversationId
                );

                if (targetMessageId === null ||
                    targetMessageId === undefined) {
                    addMessage(
                        translations[selectedLanguage].exportNoAnswer,
                        "ai"
                    );
                    return;
                }

                if (messageInput) messageInput.value = "";

                await exportLastAnswer(
                    exportAfterAnswer,
                    true,
                    targetMessageId
                );

                return;
            }

            if (!currentConversationId) {
                await createConversation("", true);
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
                ? (originalQuestion ? originalQuestion + "\n" : "") +
                  translations[languageForDisplay].file + " " + fileToSend.name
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

                const data = await readChatResponse(response, answer => {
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
                });

                await finishTyping();

                if (Number(conversationForRequest) !==
                    Number(currentConversationId)) {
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

                if (exportAfterAnswer && exportUsesNewAnswer) {
                    await exportLastAnswer(
                        exportAfterAnswer,
                        true,
                        data.message_id
                    );
                }

            } catch (error) {
                if (loading && loading.isConnected) {
                    loading.textContent =
                        error.message ||
                        translations[selectedLanguage].chatError;

                    loading.dataset.copyable = "false";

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
            }

        } catch (error) {
            addMessage(
                error.message ||
                translations[selectedLanguage].exportError,
                "ai",
                false
            );

            console.log("Message error:", error);

        } finally {
            sendingMessage = false;

            if (sendButton) sendButton.disabled = false;
            if (messageInput) messageInput.focus();
        }
    }

    if (sendButton) {
        sendButton.addEventListener("click", sendMessage);
    }

    if (messageInput) {
        messageInput.addEventListener("keydown", event => {
            if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                sendMessage();
            }
        });
    }

    if (newChatButton) {
        newChatButton.addEventListener("click", () => {
            if (!sendingMessage) openNameModal();
        });
    }

    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener("click", event => {
            event.stopPropagation();
            sidebar.classList.toggle("hidden");
        });

        document.addEventListener("click", event => {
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

        document.addEventListener("keydown", event => {
            if (event.key === "Escape" && window.innerWidth <= 1024) {
                sidebar.classList.add("hidden");
            }
        });
    }

    if (accountButton && accountMenu) {
        accountButton.addEventListener("click", event => {
            event.stopPropagation();
            accountMenu.classList.toggle("show");
        });
    }

    document.addEventListener("click", event => {
        if (userAccount &&
            accountMenu &&
            !userAccount.contains(event.target)) {
            accountMenu.classList.remove("show");
        }
    });

    if (logoutButton) {
        logoutButton.addEventListener("click", () => {
            fetch(API + "/logout", {
                method: "POST",
                credentials: "include"
            })
            .then(response => {
                if (response.ok) {
                    sessionStorage.removeItem("pendingQuestion");
                    window.location.href = "./index.html";
                } else {
                    alert(translations[selectedLanguage].logout);
                }
            })
            .catch(() =>
                alert(translations[selectedLanguage].serverError)
            );
        });
    }

    fetch(API + "/profile", {
        method: "GET",
        credentials: "include"
    })
    .then(response => {
        if (!response.ok) {
            window.location.replace("./login.html");
            return null;
        }

        return response.json();
    })
    .then(user => {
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
            if (messageInput) messageInput.value = pendingQuestion;

            sessionStorage.removeItem("pendingQuestion");
            sendMessage();
        } else {
            showWelcome();
        }
    })
    .catch(error => console.log("Profile error:", error));
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initChat);
} else {
    initChat();
}
