const API = "https://iranhistory-ai.onrender.com";
const TYPING_SPEED = 100;
const DB_NAME = "IranHistoryAI";
const DB_STORE = "selectedFiles";

let currentConversationId = null;
let selectedLanguage = localStorage.getItem("siteLanguage") || "fa";
let selectedFile = null;
let imageURL = null;
let activeRequest = null;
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
let retryData = null;
let retryRequestsByConversation = {};
let isRestoringFile = false;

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
        copied: "کپی شد!",
        stop: "توقف",
        retry: "اجرای مجدد",
        stopped: "پاسخ متوقف شد.",
        retryError: "اجرای مجدد انجام نشد.",
        scrollDown: "رفتن به آخرین پیام"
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
        copied: "رونوشت شد!",
        stop: "ایست",
        retry: "اجرای دوباره",
        stopped: "پاسخ متوقف شد.",
        retryError: "اجرای دوباره انجام نشد.",
        scrollDown: "رفتن به واپسین پیام"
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
        copied: "Copied!",
        stop: "Stop",
        retry: "Retry",
        stopped: "Response stopped.",
        retryError: "Could not retry the response.",
        scrollDown: "Go to latest message"
    }
};

function openFileDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 1);

        request.onupgradeneeded = event => {
            const database = event.target.result;

            if (!database.objectStoreNames.contains(DB_STORE)) {
                database.createObjectStore(DB_STORE, { keyPath: "id" });
            }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function saveFileToDatabase(file) {
    const database = await openFileDatabase();

    return new Promise((resolve, reject) => {
        const transaction = database.transaction(DB_STORE, "readwrite");
        const store = transaction.objectStore(DB_STORE);

        store.put({
            id: "selectedFile",
            file: file,
            name: file.name,
            type: file.type,
            lastModified: file.lastModified
        });

        transaction.oncomplete = () => {
            database.close();
            resolve();
        };

        transaction.onerror = () => {
            database.close();
            reject(transaction.error);
        };
    });
}

async function getFileFromDatabase() {
    const database = await openFileDatabase();

    return new Promise((resolve, reject) => {
        const transaction = database.transaction(DB_STORE, "readonly");
        const request = transaction.objectStore(DB_STORE).get("selectedFile");

        request.onsuccess = () => {
            database.close();
            resolve(request.result ? request.result.file : null);
        };

        request.onerror = () => {
            database.close();
            reject(request.error);
        };
    });
}

async function deleteFileFromDatabase() {
    const database = await openFileDatabase();

    return new Promise((resolve, reject) => {
        const transaction = database.transaction(DB_STORE, "readwrite");
        transaction.objectStore(DB_STORE).delete("selectedFile");

        transaction.oncomplete = () => {
            database.close();
            resolve();
        };

        transaction.onerror = () => {
            database.close();
            reject(transaction.error);
        };
    });
}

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

    let scrollDownButton = document.getElementById("scrollToBottom");

    if (!scrollDownButton) {
        scrollDownButton = document.createElement("button");
        scrollDownButton.type = "button";
        scrollDownButton.id = "scrollToBottom";
        scrollDownButton.className = "scroll-to-bottom";
        scrollDownButton.textContent = "↓";
        document.body.appendChild(scrollDownButton);
    } else if (scrollDownButton.parentElement !== document.body) {
        document.body.appendChild(scrollDownButton);
    }

    scrollDownButton.style.setProperty("position", "fixed", "important");
    scrollDownButton.style.setProperty("left", "50vw", "important");
    scrollDownButton.style.setProperty("right", "auto", "important");
    scrollDownButton.style.setProperty("margin-left", "0", "important");
    scrollDownButton.style.setProperty("margin-right", "0", "important");
    scrollDownButton.style.setProperty("transform", "translateX(-50%)", "important");
    scrollDownButton.style.setProperty("z-index", "99999", "important");

    function positionScrollButton() {
        scrollDownButton.style.setProperty("position", "fixed", "important");
        scrollDownButton.style.setProperty("left", "50vw", "important");
        scrollDownButton.style.setProperty("right", "auto", "important");
        scrollDownButton.style.setProperty("transform", "translateX(-50%)", "important");
        scrollDownButton.style.setProperty("z-index", "99999", "important");
    }

    window.addEventListener("resize", positionScrollButton);
    positionScrollButton();

    function resetTyping() {
        if (typingTimer) {
            clearTimeout(typingTimer);
        }

        typingQueue = [];
        typingTimer = null;
        typingElement = null;
        queuedFullText = "";

        const resolvers = typingResolvers.slice();
        typingResolvers = [];

        resolvers.forEach(resolve => resolve());
    }

    function finishTyping() {
        if (!typingQueue.length && !typingTimer) {
            return Promise.resolve();
        }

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

            if (
                messages &&
                messages.scrollHeight - messages.scrollTop - messages.clientHeight < 100
            ) {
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

            typingQueue.push(...(newText.match(/\s+|[^\s]+/g) || []));
        }

        if (!typingTimer) {
            runTypingQueue();
        }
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

    const extraStyles = document.createElement("style");

    extraStyles.textContent = `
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
        .message.user-message, .message.ai-message {
            cursor: copy;
        }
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
        .chat-stop-button {
            background: #b83232 !important;
            color: white !important;
        }
        .chat-retry-button {
            margin-top: 10px;
            padding: 9px 16px;
            border: none;
            border-radius: 9px;
            background: #263d59;
            color: white;
            cursor: pointer;
        }
        .chat-retry-button:disabled {
            opacity: .5;
            cursor: not-allowed;
        }
    `;

    document.head.appendChild(extraStyles);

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

            if (
                !Array.isArray(data.translations) ||
                data.translations.length !== missingTitles.length
            ) {
                throw new Error("Invalid title translation response");
            }

            data.translations.forEach((translated, index) => {
                const originalTitle = missingTitles[index];

                result[missingIndexes[index]] = translated;
                titleTranslationCache[language + "|" + originalTitle] = translated;
            });

            localStorage.setItem("titleTranslationCache", JSON.stringify(titleTranslationCache));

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
                if (event.target.closest("a, button")) return;
                copyMessageText(message);
            });
        } else {
            message.style.cursor = "default";
        }

        messages.appendChild(message);
        scrollToBottomIfNeeded();

        return message;
    }

    function scrollToBottomIfNeeded() {
        if (!messages) return;

        const distance = messages.scrollHeight -
            messages.scrollTop -
            messages.clientHeight;

        if (distance < 120) {
            messages.scrollTop = messages.scrollHeight;
        }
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

    // اصلاح‌شده: در صورت پیدا نشدن پیام قبلی، false برمی‌گرداند
    // تا درخواست از مسیر عادی /chat دوباره ارسال شود.
    async function retryPreviousRequest(requestData) {
        if (!requestData || !requestData.userMessageId) {
            return false;
        }

        const response = await fetch(API + "/chat/retry", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                conversation_id: requestData.conversationId,
                user_message_id: requestData.userMessageId
            })
        });

        if (response.ok) {
            return true;
        }

        let data = {};

        try {
            data = await response.json();
        } catch (error) {}

        const errorText = String(
            data.message || data.error || ""
        ).toLowerCase();

        const missingMessage =
            response.status === 404 &&
            (
                errorText.includes("not found") ||
                errorText.includes("یافت نشد") ||
                errorText.includes("پیدا نشد") ||
                errorText.includes("وجود ندارد") ||
                errorText.includes("message")
            );

        if (missingMessage) {
            return false;
        }

        throw new Error(
            data.message ||
            data.error ||
            translations[selectedLanguage].retryError
        );
    }

    function addRetryButton(container, requestData) {
        if (!container || !requestData) return;
        if (container.querySelector(".chat-retry-button")) return;

        const retryButton = document.createElement("button");
        retryButton.type = "button";
        retryButton.className = "chat-retry-button";
        retryButton.textContent = translations[selectedLanguage].retry;

        retryButton.addEventListener("click", async event => {
            event.stopPropagation();

            if (activeRequest) return;

            retryButton.disabled = true;

            try {
                const conversationId = requestData.conversationId;

                if (Number(conversationId) !== Number(currentConversationId)) {
                    await openConversation(conversationId);
                }

                if (Number(conversationId) !== Number(currentConversationId)) {
                    throw new Error(translations[selectedLanguage].retryError);
                }

                // اگر پیام در دیتابیس موجود نباشد، درخواست جدید ساخته می‌شود.
                const retryAvailable = await retryPreviousRequest(requestData);

                if (!retryAvailable) {
                    requestData.userMessageId = null;
                }

                const userExists = currentRawMessages.some(item =>
                    item.localRequestId === requestData.localRequestId ||
                    (
                        item.sender === "user" &&
                        item.message === requestData.displayedMessage
                    )
                );

                if (!userExists) {
                    currentRawMessages.push({
                        id: null,
                        localRequestId: requestData.localRequestId,
                        message: requestData.displayedMessage,
                        sender: "user"
                    });
                }

                retryData = requestData;
                retryRequestsByConversation[String(conversationId)] = requestData;

                renderConversation();

                if (messageInput) {
                    messageInput.value = requestData.question;
                }

                if (requestData.file) {
                    selectedFile = requestData.file;
                    updateFilePreview(requestData.file);
                }

                await sendMessage(true, requestData);
            } catch (error) {
                retryButton.disabled = false;
                alert(error.message || translations[selectedLanguage].retryError);
            }
        });

        container.appendChild(document.createElement("br"));
        container.appendChild(retryButton);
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

        const hasWord =
            /\bword\b|\bdocx\b|ورد|وُرد|ورود(?=\s*(کن|کنید|بساز|بسازید|تبدیل|تهیه|دانلود))/i.test(normalized);

        if (!hasPDF && !hasWord) return null;

        const format = hasPDF ? "pdf" : "docx";

        const hasContentType =
            /مقاله|گزارش|تحقیق|انشا|متن|essay|article|report/i.test(normalized);

        const hasReference =
            /این\s+(پاسخ|مقاله|متن|گزارش|تحقیق)|همین\s+(پاسخ|مقاله|متن|گزارش|تحقیق)|مقاله\s+بالا|متن\s+بالا|پاسخ\s+بالا|گزارش\s+بالا|تحقیق\s+بالا|پاسخ\s+قبلی|مقاله\s+قبلی|متن\s+قبلی|جواب\s+قبلی|above|previous\s+(answer|article|text|report)/i.test(normalized);

        const hasGenerationVerb =
            /بنویس|بنویسید|بنویسم|نگارش|تألیف|تالیف|تولید|ایجاد|آماده|تهیه|بساز|برام|برایم|می\s*خوام|می\s*خواهم|میخوام|میخواهم|write|generate|compose|draft|prepare|create/i.test(normalized);

        const hasTopic =
            /درباره|در مورد|راجع به|پیرامون|موضوع|about|regarding/i.test(normalized);

        const generateFirst = hasContentType &&
            !hasReference &&
            (hasGenerationVerb || hasTopic);

        const exportIntent =
            /کن|کنید|تبدیل|بساز|بسازید|تهیه|درست|خروجی|دانلود|ذخیره|دریافت|می\s*خوام|می\s*خواهم|میخوام|میخواهم|export|convert|make|download|save/i.test(normalized) ||
            (hasContentType && hasGenerationVerb);

        if (!exportIntent) return null;

        return {
            format: format,
            generateFirst: generateFirst
        };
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

        const message = addMessage(
            item.message,
            item.sender === "user" ? "user" : "ai"
        );

        if (
            item.localRequestId &&
            retryRequestsByConversation[String(currentConversationId)] &&
            item.sender === "assistant"
        ) {
            addRetryButton(
                message,
                retryRequestsByConversation[String(currentConversationId)]
            );
        }
    }

    async function exportLastAnswer(format, fromSend, messageId) {
        if (
            !currentConversationId ||
            messageId === null ||
            messageId === undefined ||
            String(messageId).trim() === ""
        ) {
            addMessage(translations[selectedLanguage].exportNoAnswer, "ai");
            return;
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

            if (Number(conversationForExport) === Number(currentConversationId)) {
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
            }
        } catch (error) {
            if (loading && loading.isConnected) {
                loading.textContent = error.message ||
                    translations[language].exportError;
            }

            console.log("Export error:", error);
        }
    }

    async function sendExportCommand(question, exportRequest) {
        if (!question || !exportRequest) return;

        if (!currentConversationId) {
            try {
                await createConversation("", true);
            } catch (error) {
                addMessage(translations[selectedLanguage].createError, "ai");
                return;
            }
        }

        const conversationId = currentConversationId;

        const userMessage = {
            id: null,
            message: question,
            sender: "user",
            localRequestId: "export-" + Date.now()
        };

        currentRawMessages.push(userMessage);
        renderConversation();

        if (messageInput) {
            messageInput.value = "";
        }

        try {
            const saveResponse = await fetch(API + "/messages", {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    conversation_id: conversationId,
                    message: question,
                    sender: "user"
                })
            });

            let savedData = {};

            try {
                savedData = await saveResponse.json();
            } catch (error) {}

            if (!saveResponse.ok) {
                throw new Error(
                    savedData.message ||
                    savedData.error ||
                    translations[selectedLanguage].serverError
                );
            }

            userMessage.id = savedData.message_id || savedData.id || null;

            if (!userMessage.id) {
                throw new Error("پیام شما در سرور ذخیره نشد. لطفاً دوباره تلاش کنید.");
            }

            if (Number(conversationId) !== Number(currentConversationId)) {
                return;
            }

            const targetMessageId = await findPreviousExportTarget(conversationId);

            if (Number(conversationId) !== Number(currentConversationId)) {
                return;
            }

            if (!targetMessageId) {
                addMessage(translations[selectedLanguage].exportNoAnswer, "ai");
                return;
            }

            await exportLastAnswer(
                exportRequest.format,
                true,
                targetMessageId
            );

            loadConversations();
        } catch (error) {
            console.log("Export command error:", error);

            if (Number(conversationId) === Number(currentConversationId)) {
                addMessage(
                    error.message || translations[selectedLanguage].exportError,
                    "ai"
                );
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

            if (t[key] !== undefined) {
                element.textContent = t[key];
            }
        });

        document.querySelectorAll("[data-placeholder]").forEach(element => {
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

        scrollDownButton.title = t.scrollDown;

        document.documentElement.dir = code === "en" ? "ltr" : "rtl";
        document.documentElement.lang = code === "en" ? "en" : "fa";
        document.body.classList.toggle("english", code === "en");

        updateSendButton();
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

    function updateSendButton() {
        if (!sendButton) return;

        if (
            activeRequest &&
            Number(activeRequest.conversationId) === Number(currentConversationId)
        ) {
            sendButton.disabled = false;
            sendButton.classList.add("chat-stop-button");
            sendButton.textContent = "■";
            sendButton.title = translations[selectedLanguage].stop;
        } else {
            sendButton.classList.remove("chat-stop-button");
            sendButton.textContent = "➤";
            sendButton.title = translations[selectedLanguage].question;
            sendButton.disabled = false;
        }
    }

    async function stopCurrentRequest() {
        if (!activeRequest) return;

        const request = activeRequest;

        request.stopped = true;
        activeRequest = null;

        if (request.controller) {
            request.controller.abort();
        }

        const isCurrentConversation =
            Number(request.conversationId) === Number(currentConversationId);

        retryData = request.retryData;

        if (request.retryData) {
            retryRequestsByConversation[String(request.conversationId)] =
                request.retryData;
        }

        resetTyping();

        if (request.loading && request.loading.isConnected) {
            request.loading.remove();
        }

        if (isCurrentConversation) {
            if (request.answerElement && request.answerElement.isConnected) {
                request.answerElement.textContent =
                    request.latestAnswer || translations[selectedLanguage].stopped;

                request.answerElement.dataset.copyable = "true";

                addRetryButton(request.answerElement, request.retryData);
            } else {
                const stoppedMessage = addMessage(
                    request.latestAnswer || translations[selectedLanguage].stopped,
                    "ai",
                    true
                );

                addRetryButton(stoppedMessage, request.retryData);
            }
        }

        updateSendButton();

        if (request.generationId) {
            fetch(API + "/chat/cancel", {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    generation_id: request.generationId
                })
            }).catch(error => {
                console.log("Cancel request error:", error);
            });
        }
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

            if (!response.ok) throw new Error("History error");

            const data = await response.json();

            const conversations = Array.isArray(data)
                ? data
                : (data.conversations || []);

            const originalTitles = conversations.map(conversation =>
                conversation.title || "گفت‌وگوی جدید"
            );

            const titles = await translateTitles(originalTitles, language);

            if (
                thisHistory !== historyVersion ||
                language !== selectedLanguage
            ) return;

            if (!historyList) return;

            historyList.innerHTML = "";

            conversations.forEach((conversation, index) => {
                const item = document.createElement("div");
                item.className = "history-item";
                item.textContent = titles[index];

                if (Number(conversation.id) === Number(currentConversationId)) {
                    item.classList.add("active");
                }

                item.addEventListener("click", () => {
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

        if (!keepSelectedFile) {
            await clearSelectedFile();
        }

        showWelcome();
        await loadConversations();

        return currentConversationId;
    }

    async function confirmNewConversation() {
        const customTitle = conversationNameInput.value.trim();

        confirmChatName.disabled = true;

        try {
            if (activeRequest) {
                await stopCurrentRequest();
            }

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

        if (event.key === "Escape") {
            closeNameModal();
        }
    });

    modalOverlay.addEventListener("click", event => {
        if (event.target === modalOverlay) {
            closeNameModal();
        }
    });

    async function openConversation(id) {
        if (activeRequest) {
            await stopCurrentRequest();
        }

        resetTyping();

        currentConversationId = id;
        currentRawMessages = [];

        const thisRender = ++renderVersion;

        if (messages) messages.innerHTML = "";

        updateSendButton();

        try {
            const response = await fetch(API + "/messages/" + id, {
                credentials: "include",
                cache: "no-store"
            });

            if (!response.ok) throw new Error("Messages error");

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

            const pendingRetry = retryRequestsByConversation[String(id)];

            // اصلاح‌شده: شناسه محلی درخواست برای پیام‌های بازیابی‌شده
            // نیز حفظ می‌شود تا پیام تکراری ساخته نشود.
            currentRawMessages = messageList.map(item => {
                const restoredMessage = {
                    id: item.id,
                    message: item.message,
                    sender: item.sender
                };

                if (pendingRetry && item.sender === "user") {
                    if (
                        item.message === pendingRetry.displayedMessage ||
                        Number(item.id) === Number(pendingRetry.userMessageId)
                    ) {
                        restoredMessage.localRequestId =
                            pendingRetry.localRequestId;
                    }
                }

                if (
                    pendingRetry &&
                    item.sender === "assistant" &&
                    item.message === pendingRetry.latestAnswer
                ) {
                    restoredMessage.localRequestId =
                        pendingRetry.localRequestId;
                }

                return restoredMessage;
            });

            if (pendingRetry) {
                const userExists = currentRawMessages.some(item =>
                    item.localRequestId === pendingRetry.localRequestId ||
                    (
                        item.message === pendingRetry.displayedMessage &&
                        item.sender === "user"
                    )
                );

                if (!userExists) {
                    currentRawMessages.push({
                        id: null,
                        localRequestId: pendingRetry.localRequestId,
                        message: pendingRetry.displayedMessage,
                        sender: "user"
                    });
                } else {
                    const existingUser = currentRawMessages.find(item =>
                        item.message === pendingRetry.displayedMessage &&
                        item.sender === "user"
                    );

                    if (existingUser) {
                        existingUser.localRequestId =
                            pendingRetry.localRequestId;
                    }
                }

                const assistantExists = currentRawMessages.some(item =>
                    item.localRequestId === pendingRetry.localRequestId &&
                    item.sender === "assistant"
                );

                if (!assistantExists && pendingRetry.latestAnswer) {
                    currentRawMessages.push({
                        id: null,
                        localRequestId: pendingRetry.localRequestId,
                        message: pendingRetry.latestAnswer,
                        sender: "assistant"
                    });
                }
            }

            const savedExports = exportLinksByConversation[String(id)] || [];

            savedExports.forEach(item => currentRawMessages.push(item));

            renderConversation();
            loadConversations();
        } catch (error) {
            console.log("Open conversation error:", error);
        }
    }

    async function clearSelectedFile() {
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

        try {
            await deleteFileFromDatabase();
        } catch (error) {
            console.log("File storage error:", error);
        }
    }

    function updateFilePreview(file) {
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
    }

    if (fileButton && fileInput) {
        fileButton.addEventListener("click", () => fileInput.click());
    }

    if (fileInput) {
        fileInput.addEventListener("change", async event => {
            const file = event.target.files && event.target.files.item(0);
            if (!file) return;

            updateFilePreview(file);

            try {
                await saveFileToDatabase(file);
            } catch (error) {
                console.log("File save error:", error);
            }
        });
    }

    if (removeFile) {
        removeFile.addEventListener("click", clearSelectedFile);
    }

    async function readChatResponse(response, onChunk, signal, onEvent) {
        const contentType = (
            response.headers.get("content-type") || ""
        ).toLowerCase();

        function checkAborted() {
            if (signal && signal.aborted) {
                throw new DOMException("Aborted", "AbortError");
            }
        }

        checkAborted();

        if (!response.ok) {
            let errorMessage = translations[selectedLanguage].chatError;

            try {
                const data = await response.json();
                errorMessage = data.message || data.error || errorMessage;
            } catch (error) {}

            checkAborted();
            throw new Error(errorMessage);
        }

        if (contentType.includes("application/json")) {
            const data = await response.json();

            checkAborted();

            if (onEvent) onEvent(data);

            checkAborted();

            if (data.answer && onChunk) {
                onChunk(data.answer);
            }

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
            checkAborted();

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

                checkAborted();

                if (onChunk) onChunk(answer);
                return;
            }

            if (!payload || typeof payload !== "object") return;

            finalData = Object.assign(finalData, payload);

            checkAborted();

            if (onEvent) onEvent(payload);

            checkAborted();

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

                checkAborted();

                if (onChunk) onChunk(answer);
            } else if (typeof payload.answer === "string") {
                answer = payload.answer;

                checkAborted();

                if (onChunk) onChunk(answer);
            }
        }

        try {
            while (true) {
                checkAborted();

                const result = await reader.read();

                checkAborted();

                if (result.done) {
                    buffer += decoder.decode();
                    break;
                }

                buffer += decoder.decode(result.value, {
                    stream: true
                });

                const events = buffer.split(/\r?\n\r?\n/);
                buffer = events.pop() || "";

                for (const eventText of events) {
                    checkAborted();
                    processEvent(eventText);
                    checkAborted();
                }
            }
        } catch (error) {
            try {
                await reader.cancel();
            } catch (cancelError) {}

            throw error;
        }

        checkAborted();

        if (buffer.trim()) {
            processEvent(buffer);
        }

        checkAborted();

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

    async function sendMessage(isRetry, previousRequest) {
        if (activeRequest) return;

        const originalQuestion = isRetry && previousRequest
            ? previousRequest.question
            : (messageInput ? messageInput.value.trim() : "");

        const fileToSend = isRetry && previousRequest
            ? previousRequest.file
            : selectedFile;

        if (!originalQuestion && !fileToSend) return;

        const exportRequest = !fileToSend
            ? detectExportRequest(originalQuestion)
            : null;

        if (exportRequest && !exportRequest.generateFirst) {
            await sendExportCommand(originalQuestion, exportRequest);
            return;
        }

        let exportAfterAnswer = null;
        let exportTargetMessageId = null;
        let exportUsesNewAnswer = false;

        if (exportRequest) {
            exportAfterAnswer = exportRequest.format;
            exportUsesNewAnswer = exportRequest.generateFirst;
        }

        const question = originalQuestion;
        const languageForDisplay = selectedLanguage;

        try {
            if (!currentConversationId) {
                await createConversation("", true);
            }
        } catch (error) {
            console.log(error);
            alert(translations[selectedLanguage].createError);
            return;
        }

        const conversationForRequest = currentConversationId;

        const localRequestId = isRetry && previousRequest
            ? previousRequest.localRequestId
            : "request-" + Date.now() + "-" + Math.random().toString(36).slice(2);

        const generationId =
            "generation-" + Date.now() + "-" + Math.random().toString(36).slice(2);

        const formData = new FormData();

        formData.append("question", question);
        formData.append("conversation_id", conversationForRequest);
        formData.append("language", languageForDisplay);
        formData.append("generation_id", generationId);

        if (fileToSend) {
            formData.append("file", fileToSend);
        }

        const displayedMessage = fileToSend
            ? (originalQuestion ? originalQuestion + "\n" : "") +
              translations[languageForDisplay].file + " " + fileToSend.name
            : originalQuestion;

        if (messageInput) {
            messageInput.value = "";
        }

        if (!isRetry && displayedMessage) {
            currentRawMessages.push({
                id: null,
                localRequestId: localRequestId,
                message: displayedMessage,
                sender: "user"
            });
        }

        const requestData = {
            question: question,
            file: fileToSend,
            conversationId: conversationForRequest,
            localRequestId: localRequestId,
            generationId: generationId,
            userMessageId: isRetry && previousRequest
                ? previousRequest.userMessageId
                : null,
            displayedMessage: displayedMessage,
            language: languageForDisplay,
            latestAnswer: ""
        };

        if (isRetry) {
            const userExists = currentRawMessages.some(item =>
                item.localRequestId === localRequestId ||
                (
                    item.sender === "user" &&
                    item.message === displayedMessage
                )
            );

            if (!userExists) {
                currentRawMessages.push({
                    id: null,
                    localRequestId: localRequestId,
                    message: displayedMessage,
                    sender: "user"
                });
            }
        }

        renderConversation();

        const loading = addThinkingMessage();

        const request = {
            controller: new AbortController(),
            conversationId: conversationForRequest,
            generationId: generationId,
            loading: loading,
            answerElement: null,
            latestAnswer: "",
            stopped: false,
            retryData: requestData
        };

        activeRequest = request;
        updateSendButton();

        try {
            const response = await fetch(API + "/chat", {
                method: "POST",
                credentials: "include",
                body: formData,
                signal: request.controller.signal
            });

            if (
                activeRequest !== request ||
                request.stopped ||
                request.controller.signal.aborted
            ) {
                throw new DOMException("Aborted", "AbortError");
            }

            const data = await readChatResponse(
                response,
                answer => {
                    if (
                        activeRequest !== request ||
                        request.stopped ||
                        request.controller.signal.aborted
                    ) {
                        return;
                    }

                    request.latestAnswer = answer;
                    request.retryData.latestAnswer = answer;

                    if (request.loading && request.loading.isConnected) {
                        request.loading.remove();
                    }

                    if (!request.answerElement) {
                        request.answerElement = addMessage("", "ai");
                    }

                    if (request.answerElement) {
                        enqueueTyping(request.answerElement, answer);
                    }
                },
                request.controller.signal,
                payload => {
                    if (
                        activeRequest !== request ||
                        request.stopped ||
                        request.controller.signal.aborted
                    ) {
                        return;
                    }

                    if (payload.type === "start") {
                        requestData.userMessageId = payload.user_message_id;

                        requestData.generationId =
                            payload.generation_id || generationId;

                        request.generationId = requestData.generationId;
                    }
                }
            );

            if (
                activeRequest !== request ||
                request.stopped ||
                request.controller.signal.aborted
            ) {
                return;
            }

            await finishTyping();

            if (
                activeRequest !== request ||
                request.stopped ||
                request.controller.signal.aborted
            ) {
                return;
            }

            if (
                Number(conversationForRequest) !== Number(currentConversationId)
            ) {
                return;
            }

            if (loading && loading.isConnected) {
                loading.remove();
            }

            if (!data.message_id) {
                throw new Error(
                    "شناسه پاسخ از سرور دریافت نشد. لطفاً دوباره تلاش کن."
                );
            }

            if (!request.answerElement) {
                request.answerElement = addMessage(data.answer || "", "ai");
            }

            currentRawMessages.push({
                id: data.message_id,
                message: data.answer,
                sender: "assistant"
            });

            if (selectedFile === fileToSend && fileToSend) {
                await clearSelectedFile();
            }

            retryData = null;
            delete retryRequestsByConversation[String(conversationForRequest)];

            renderConversation();
            await loadConversations();

            if (
                activeRequest !== request ||
                request.stopped ||
                request.controller.signal.aborted
            ) {
                return;
            }

            if (exportAfterAnswer) {
                const targetMessageId = exportUsesNewAnswer
                    ? data.message_id
                    : exportTargetMessageId;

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
            if (error.name === "AbortError" || request.stopped) {
                return;
            }

            if (activeRequest !== request) return;

            if (request.loading && request.loading.isConnected) {
                request.loading.remove();
            }

            const errorMessage = error.message ||
                translations[selectedLanguage].chatError;

            retryRequestsByConversation[String(conversationForRequest)] =
                request.retryData;

            if (
                Number(conversationForRequest) === Number(currentConversationId)
            ) {
                if (request.answerElement && request.answerElement.isConnected) {
                    request.answerElement.textContent =
                        request.latestAnswer || errorMessage;

                    addRetryButton(
                        request.answerElement,
                        request.retryData
                    );
                } else {
                    const errorElement = addMessage(errorMessage, "ai", false);
                    addRetryButton(errorElement, request.retryData);
                }
            }

            console.log("Chat error:", error);
        } finally {
            if (activeRequest === request) {
                activeRequest = null;
                updateSendButton();
            }

            if (
                messageInput &&
                Number(conversationForRequest) === Number(currentConversationId)
            ) {
                messageInput.focus();
            }
        }
    }

    if (sendButton) {
        sendButton.addEventListener("click", () => {
            if (
                activeRequest &&
                Number(activeRequest.conversationId) === Number(currentConversationId)
            ) {
                stopCurrentRequest();
                return;
            }

            sendMessage(false, null);
        });
    }

    if (messageInput) {
        messageInput.addEventListener("keydown", event => {
            if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();

                if (!activeRequest) {
                    sendMessage(false, null);
                }
            }
        });
    }

    if (newChatButton) {
        newChatButton.addEventListener("click", () => {
            openNameModal();
        });
    }

    if (messages) {
        messages.addEventListener("scroll", () => {
            const distance = messages.scrollHeight -
                messages.scrollTop -
                messages.clientHeight;

            scrollDownButton.style.display = distance > 180
                ? "block"
                : "none";
        });
    }

    scrollDownButton.addEventListener("click", () => {
        if (messages) {
            messages.scrollTo({
                top: messages.scrollHeight,
                behavior: "smooth"
            });
        }
    });

    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener("click", event => {
            event.stopPropagation();
            sidebar.classList.toggle("hidden");
            positionScrollButton();
        });

        document.addEventListener("click", event => {
            if (window.innerWidth <= 1024) {
                const clickedOutside = !sidebar.contains(event.target) &&
                    !sidebarToggle.contains(event.target);

                if (
                    clickedOutside &&
                    !sidebar.classList.contains("hidden")
                ) {
                    sidebar.classList.add("hidden");
                    positionScrollButton();
                }
            }
        });

        document.addEventListener("keydown", event => {
            if (event.key === "Escape" && window.innerWidth <= 1024) {
                sidebar.classList.add("hidden");
                positionScrollButton();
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
        if (
            userAccount &&
            accountMenu &&
            !userAccount.contains(event.target)
        ) {
            accountMenu.classList.remove("show");
        }
    });

    if (logoutButton) {
        logoutButton.addEventListener("click", async () => {
            if (activeRequest) {
                await stopCurrentRequest();
            }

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
            .catch(() => {
                alert(translations[selectedLanguage].serverError);
            });
        });
    }

    if (messages) {
        messages.addEventListener("click", event => {
            const retryButton = event.target.closest(".chat-retry-button");

            if (retryButton) {
                event.stopPropagation();
            }
        });
    }

    getFileFromDatabase()
        .then(file => {
            if (file) {
                updateFilePreview(file);

                if (fileInput) {
                    const transfer = new DataTransfer();
                    transfer.items.add(file);
                    fileInput.files = transfer.files;
                }
            }
        })
        .catch(error => {
            console.log("Restore file error:", error);
        });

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
            if (messageInput) {
                messageInput.value = pendingQuestion;
            }

            sessionStorage.removeItem("pendingQuestion");
            sendMessage(false, null);
        } else {
            showWelcome();
        }
    })
    .catch(error => {
        console.log("Profile error:", error);
    });
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initChat);
} else {
    initChat();
}
