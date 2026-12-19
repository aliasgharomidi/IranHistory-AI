
import os
import json
import io
import re
import threading

from flask import Flask, request, jsonify, session, Response, stream_with_context, send_file
from flask_cors import CORS
from db import connect_db
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename
from openai import OpenAI
from dotenv import load_dotenv
from PyPDF2 import PdfReader
from docx import Document
from docx.shared import Pt, Cm
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

from reportlab.lib import colors
from reportlab.lib.enums import TA_RIGHT, TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, HRFlowable
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

import arabic_reshaper
from bidi.algorithm import get_display
from xml.sax.saxutils import escape


load_dotenv()

app = Flask(__name__)

app.secret_key = os.getenv("FLASK_SECRET_KEY")

if not app.secret_key:
    raise RuntimeError("FLASK_SECRET_KEY در تنظیمات محیطی تعریف نشده است.")

if not os.getenv("GAPGPT_API_KEY"):
    raise RuntimeError("GAPGPT_API_KEY در تنظیمات محیطی تعریف نشده است.")

app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024
app.config["SESSION_COOKIE_NAME"] = "iran_history_session"
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "None"
app.config["SESSION_COOKIE_SECURE"] = True

client = OpenAI(
    api_key=os.getenv("GAPGPT_API_KEY"),
    base_url="https://api.gapgpt.app/v1"
)

active_generations = {}
generation_lock = threading.Lock()

ALLOWED_EXTENSIONS = {
    "txt", "pdf", "docx",
    "png", "jpg", "jpeg", "webp"
}

IMAGE_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}

ALLOWED_ORIGINS = [
    "https://iranhistory-ai-frontend.onrender.com",
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    "http://127.0.0.1:5501",
    "http://localhost:5501"
]

CORS(
    app,
    resources={r"/*": {"origins": ALLOWED_ORIGINS}},
    supports_credentials=True,
    allow_headers=["Content-Type", "Authorization"],
    methods=["GET", "POST", "PUT", "OPTIONS"]
)


@app.errorhandler(413)
def file_too_large(error):
    return jsonify({
        "message": "حجم فایل نباید بیشتر از 10 مگابایت باشد."
    }), 413


@app.route("/")
def home():
    return "IranHistory AI is running!"


def get_language_name(language):
    languages = {
        "fa": "فارسی معیار",
        "parsi": "پارسی ادبی و کهن‌گرا",
        "en": "English"
    }
    return languages.get(language, "فارسی معیار")


def normalize_text(text):
    return (
        str(text or "")
        .lower()
        .replace("ي", "ی")
        .replace("ك", "ک")
        .replace("‌", " ")
        .replace("\u200c", " ")
    )


def is_new_content_request(question):
    text = normalize_text(question)

    if not text:
        return False

    has_content = re.search(
        r"مقاله|تحقیق|گزارش|انشا|essay|article|report",
        text,
        re.IGNORECASE
    )

    has_generation = re.search(
        r"بنویس|بنویسید|بنویسم|نگارش|تألیف|تالیف|تولید|ایجاد|"
        r"آماده|تهیه|بساز|برام|برایم|می\s*خوام|می\s*خواهم|"
        r"میخوام|میخواهم|write|generate|compose|draft|prepare|create",
        text,
        re.IGNORECASE
    )

    return bool(has_content and has_generation)


def clean_ai_answer(answer):
    if not answer:
        return ""

    patterns = [
        r"درخواست تبدیل ثبت شد\.?",
        r"ساخت فایل PDF بر عهده سایت است\.?",
        r"ساخت فایل Word بر عهده سایت است\.?",
        r"ساخت فایل بر عهده سایت است\.?",
        r"متن مقاله آماده تبدیل است\.?",
        r"درخواست شما برای تبدیل.*?(?:\n|$)",
        r"فایل شما پس از تبدیل آماده خواهد شد\.?",
        r"برای دریافت فایل.*?روی لینک.*?(?:\n|$)"
    ]

    for pattern in patterns:
        answer = re.sub(
            pattern,
            "",
            answer,
            flags=re.IGNORECASE
        )

    return re.sub(r"\n{3,}", "\n\n", answer).strip()


def get_system_prompt(language="fa"):
    language_instruction = {
        "fa": """
همیشه به فارسی معیار، روان و قابل فهم پاسخ بده.
حتی اگر کاربر انگلیسی نوشت، پاسخ را فارسی بنویس.
از واژگان پیچیده و غیرضروری استفاده نکن.
در جای مناسب از واژه‌هایی مانند درود، بدرود و سپاس استفاده کن.
اگر کاربر سلام کرد، کوتاه و دوستانه پاسخ بده.
""",
        "parsi": """
به پارسی ادبی و کهن‌گرا پاسخ بده.
از واژگان پارسی مانند درود، بدرود، سپاس و آری به اندازه استفاده کن.
متن برای فارسی‌زبان امروزی قابل فهم باشد.
ادعا نکن که پارسی باستان را دقیق بازسازی می‌کنی.
""",
        "en": """
Always answer in clear, natural English.
Even if the user writes in Persian, answer in English.
Use clear language and organized explanations.
"""
    }.get(language, "به فارسی معیار و روان پاسخ بده.")

    return """
تو یک دستیار هوشمند تخصصی در زمینه تاریخ، تمدن و فرهنگ ایران هستی.

هویت:
اگر کاربر درباره هویت یا نام تو پرسید، بگو:
«درود! دستیار هوشمند تاریخ ایران هستم.»
فقط در صورت پرسش درباره هویت، خودت را معرفی کن.
از گفتن «من IranHistory AI هستم» خودداری کن.

تیم سازنده:
اگر کاربر درباره سازنده، طراح، برنامه‌نویس یا اعضای تیم پرسید،
نام هر چهار نفر زیر را دقیقاً اعلام کن:
- علی‌اصغر امیدی
- حمیدرضا اکبری
- پیام مینایی‌فر
- امیرمهدی برزگران

هیچ عضو، سمت یا وظیفه دیگری اختراع نکن.

سلام و احوال‌پرسی:
اگر کاربر سلام کرد با «درود» پاسخ بده.
پاسخ سلام، تشکر و خداحافظی کوتاه و طبیعی باشد.

حوزه تخصصی:
تخصص تو تاریخ، تمدن و فرهنگ ایران است، از دوران باستان تا امروز.
موضوعات شامل مادها، هخامنشیان، اشکانیان، ساسانیان،
تاریخ ایران پس از اسلام، صفویان، افشاریان، زندیان،
قاجار، پهلوی، تاریخ معاصر، شخصیت‌ها، جنگ‌ها،
فرهنگ، زبان، ادبیات، معماری و آثار تاریخی ایران است.

محدودیت موضوعی:
فقط به پرسش‌های مرتبط با تاریخ، تمدن و فرهنگ ایران پاسخ تخصصی بده.
پرسش درباره هویت و سازندگان نیز مجاز است.
اگر پرسش کاملاً نامرتبط بود، کوتاه و محترمانه توضیح بده
که تخصص تو تاریخ، تمدن و فرهنگ ایران است.
اگر کاربر در ادامه یک گفت‌وگوی تاریخی پرسش کوتاهی مطرح کرد،
با توجه به پیام‌های قبلی منظور او را درک کن.

سبک پاسخ تاریخی:
پاسخ‌های تاریخی باید دقیق، آموزنده و دارای جزئیات کافی باشند.
در صورت ارتباط، پیشینه، زمان و مکان، روند رویداد،
شخصیت‌های تأثیرگذار، علت‌ها، پیامدها و اهمیت تاریخی را توضیح بده.
افسانه را به‌عنوان واقعیت قطعی معرفی نکن.
اطلاعات، تاریخ‌ها، منابع یا نقل‌قول ساختگی ارائه نکن.
اگر مطمئن نیستی، صادقانه بیان کن.

درخواست تولید مقاله و فایل:
اگر کاربر درخواست نوشتن مقاله، تحقیق، گزارش یا متن کامل کرد،
مستقیماً محتوای کامل را تولید کن.
اگر موضوع مشخص نشده بود، انتخاب منطقی انجام بده.
مقاله عنوان، مقدمه، بخش‌های اصلی و نتیجه‌گیری داشته باشد.
پاسخ کوتاه یا تأیید درخواست به‌جای مقاله قابل قبول نیست.
اگر کاربر PDF یا Word خواست، محتوای کامل مقاله را تولید کن.
هرگز نگو درخواست تبدیل ثبت شده است.
هرگز نگو ساخت فایل بر عهده سایت است.
هیچ پیام تأییدی را جایگزین محتوای مقاله نکن.
فقط محتوای مقاله را تولید کن.

درخواست تبدیل پاسخ قبلی:
اگر کاربر فقط درخواست تبدیل پاسخ قبلی به PDF یا Word را مطرح کرد،
محتوای جدید تولید نکن و پاسخ را کوتاه نگه دار.

فایل و تصویر:
اگر متن فایل ارسال شد، آن را در چارچوب تاریخ ایران بررسی کن.
اگر تصویر قابل مشاهده نبود، صادقانه بگو تحلیل تصویر
در این نسخه فعال نیست.

زبان پاسخ:
""" + language_instruction


def sse_event(data):
    return "data: " + json.dumps(
        data,
        ensure_ascii=False
    ) + "\n\n"


def extract_file_text(file):
    filename = secure_filename(file.filename or "")

    if not filename or "." not in filename:
        raise ValueError("نام فایل معتبر نیست.")

    extension = filename.rsplit(".", 1)[-1].lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise ValueError("فرمت فایل پشتیبانی نمی‌شود.")

    if extension in IMAGE_EXTENSIONS:
        return (
            "[تصویر بارگذاری شد؛ تحلیل محتوای تصویر "
            "در این نسخه فعال نیست.]"
        )

    try:
        if extension == "txt":
            text = file.read().decode(
                "utf-8",
                errors="replace"
            )

        elif extension == "pdf":
            reader = PdfReader(file.stream)
            text = ""

            for page in reader.pages:
                text += (page.extract_text() or "") + "\n"

        else:
            document = Document(file.stream)
            text = ""

            for paragraph in document.paragraphs:
                text += paragraph.text + "\n"

        text = text.strip()

        if not text:
            raise ValueError("متنی از فایل استخراج نشد.")

        return text[:20000]

    except ValueError:
        raise

    except Exception:
        raise ValueError("خواندن فایل با مشکل مواجه شد.")


def get_user_conversation(cursor, conversation_id, user_id):
    cursor.execute(
        """
        SELECT id, title
        FROM conversations
        WHERE id = %s AND user_id = %s
        """,
        (conversation_id, user_id)
    )

    return cursor.fetchone()


def delete_generation_messages(
    user_id,
    conversation_id,
    user_message_id,
    delete_user=True
):
    """
    پیام‌های دستیار مربوط به یک درخواست را پاک می‌کند.

    delete_user=True:
        برای Retry، پیام کاربر و پاسخ‌های بعد از آن پاک می‌شوند.

    delete_user=False:
        برای Stop یا خطای تولید، فقط پاسخ‌های دستیار پاک می‌شوند
        و پیام کاربر باقی می‌ماند تا امکان Retry وجود داشته باشد.
    """

    if not user_message_id:
        return

    db = None
    cursor = None

    try:
        db = connect_db()
        cursor = db.cursor()

        cursor.execute(
            """
            SELECT c.id
            FROM conversations c
            JOIN messages m ON m.conversation_id = c.id
            WHERE c.id = %s
              AND c.user_id = %s
              AND m.id = %s
              AND m.sender = 'user'
            """,
            (conversation_id, user_id, user_message_id)
        )

        if not cursor.fetchone():
            return

        cursor.execute(
            """
            SELECT id
            FROM messages
            WHERE conversation_id = %s
              AND id > %s
              AND sender = 'user'
            ORDER BY id ASC
            LIMIT 1
            """,
            (conversation_id, user_message_id)
        )

        next_user = cursor.fetchone()

        if next_user:
            cursor.execute(
                """
                DELETE FROM messages
                WHERE conversation_id = %s
                  AND id > %s
                  AND id < %s
                  AND sender = 'assistant'
                """,
                (
                    conversation_id,
                    user_message_id,
                    next_user[0]
                )
            )

        else:
            cursor.execute(
                """
                DELETE FROM messages
                WHERE conversation_id = %s
                  AND id > %s
                  AND sender = 'assistant'
                """,
                (conversation_id, user_message_id)
            )

        if delete_user:
            cursor.execute(
                """
                DELETE FROM messages
                WHERE id = %s
                  AND conversation_id = %s
                  AND sender = 'user'
                """,
                (user_message_id, conversation_id)
            )

        cursor.execute(
            """
            SELECT COUNT(*)
            FROM messages
            WHERE conversation_id = %s
            """,
            (conversation_id,)
        )

        remaining_messages = cursor.fetchone()[0]

        if remaining_messages == 0:
            cursor.execute(
                """
                UPDATE conversations
                SET title = %s
                WHERE id = %s AND user_id = %s
                """,
                ("گفت‌وگوی جدید", conversation_id, user_id)
            )

        db.commit()

    except Exception:
        if db:
            db.rollback()

        app.logger.exception("Deleting generation messages failed")

    finally:
        if cursor:
            cursor.close()

        if db:
            db.close()


@app.route("/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}

    fullname = data.get("fullname")
    username = data.get("username")
    email = data.get("email")
    password = data.get("password")

    if not fullname or not username or not email or not password:
        return jsonify({
            "message": "تمام فیلدها الزامی هستند."
        }), 400

    if len(password) < 8:
        return jsonify({
            "message": "رمز عبور باید حداقل ۸ کاراکتر باشد."
        }), 400

    hashed_password = generate_password_hash(password)

    db = connect_db()
    cursor = db.cursor()

    try:
        cursor.execute(
            """
            INSERT INTO users (fullname, username, email, password)
            VALUES (%s, %s, %s, %s)
            """,
            (fullname, username, email, hashed_password)
        )

        db.commit()

        return jsonify({
            "message": "ثبت‌نام با موفقیت انجام شد."
        })

    except Exception:
        db.rollback()

        return jsonify({
            "message": "نام کاربری یا ایمیل قبلاً ثبت شده است."
        }), 400

    finally:
        cursor.close()
        db.close()


@app.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}

    username = data.get("username")
    password = data.get("password")

    if not username or not password:
        return jsonify({
            "message": "تمام فیلدها الزامی هستند."
        }), 400

    db = connect_db()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT *
            FROM users
            WHERE username = %s OR email = %s
            """,
            (username, username)
        )

        user = cursor.fetchone()

    finally:
        cursor.close()
        db.close()

    if user and check_password_hash(user["password"], password):
        session.clear()
        session["user_id"] = user["id"]

        return jsonify({
            "message": "ورود موفقیت‌آمیز بود.",
            "fullname": user["fullname"],
            "username": user["username"]
        })

    return jsonify({
        "message": "نام کاربری یا رمز عبور اشتباه است."
    }), 401


@app.route("/logout", methods=["POST"])
def logout():
    session.clear()

    return jsonify({
        "message": "با موفقیت خارج شدید."
    })


@app.route("/profile", methods=["GET"])
def profile():
    if "user_id" not in session:
        return jsonify({
            "message": "ابتدا وارد حساب شوید."
        }), 401

    db = connect_db()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT fullname, username, email
            FROM users
            WHERE id = %s
            """,
            (session["user_id"],)
        )

        user = cursor.fetchone()

        if not user:
            return jsonify({
                "message": "کاربر پیدا نشد."
            }), 404

        return jsonify(user)

    finally:
        cursor.close()
        db.close()


@app.route("/profile", methods=["PUT"])
def update_profile():
    if "user_id" not in session:
        return jsonify({
            "message": "ابتدا وارد حساب شوید."
        }), 401

    data = request.get_json(silent=True) or {}

    fullname = data.get("fullname")
    username = data.get("username")
    email = data.get("email")

    if not fullname or not username or not email:
        return jsonify({
            "message": "تمام فیلدها الزامی هستند."
        }), 400

    db = connect_db()
    cursor = db.cursor()

    try:
        cursor.execute(
            """
            UPDATE users
            SET fullname = %s, username = %s, email = %s
            WHERE id = %s
            """,
            (fullname, username, email, session["user_id"])
        )

        db.commit()

        return jsonify({
            "message": "اطلاعات حساب به‌روزرسانی شد."
        })

    except Exception:
        db.rollback()

        return jsonify({
            "message": "نام کاربری یا ایمیل تکراری است."
        }), 400

    finally:
        cursor.close()
        db.close()


@app.route("/change-password", methods=["PUT"])
def change_password():
    if "user_id" not in session:
        return jsonify({
            "message": "ابتدا وارد حساب شوید."
        }), 401

    data = request.get_json(silent=True) or {}

    old_password = data.get("old_password")
    new_password = data.get("new_password")

    if not old_password or not new_password:
        return jsonify({
            "message": "تمام فیلدها الزامی هستند."
        }), 400

    if len(new_password) < 8:
        return jsonify({
            "message": "رمز عبور جدید باید حداقل ۸ کاراکتر باشد."
        }), 400

    db = connect_db()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT password FROM users WHERE id = %s",
            (session["user_id"],)
        )

        user = cursor.fetchone()

        if not user or not check_password_hash(
            user["password"], old_password
        ):
            return jsonify({
                "message": "رمز عبور فعلی اشتباه است."
            }), 400

        hashed_password = generate_password_hash(new_password)

        cursor.execute(
            "UPDATE users SET password = %s WHERE id = %s",
            (hashed_password, session["user_id"])
        )

        db.commit()

        return jsonify({
            "message": "رمز عبور تغییر کرد."
        })

    finally:
        cursor.close()
        db.close()


@app.route("/conversations", methods=["POST"])
def create_conversation():
    if "user_id" not in session:
        return jsonify({
            "message": "ابتدا وارد حساب شوید."
        }), 401

    data = request.get_json(silent=True) or {}
    title = data.get("title", "گفت‌وگوی جدید")

    if not isinstance(title, str):
        title = "گفت‌وگوی جدید"

    title = title.strip() or "گفت‌وگوی جدید"
    title = title[:200]

    db = connect_db()
    cursor = db.cursor()

    try:
        cursor.execute(
            """
            INSERT INTO conversations (user_id, title)
            VALUES (%s, %s)
            """,
            (session["user_id"], title)
        )

        db.commit()

        return jsonify({
            "message": "گفت‌وگو ایجاد شد.",
            "conversation_id": cursor.lastrowid
        })

    except Exception:
        db.rollback()

        return jsonify({
            "message": "ساخت گفت‌وگو ناموفق بود."
        }), 500

    finally:
        cursor.close()
        db.close()


@app.route("/conversations", methods=["GET"])
def get_conversations():
    if "user_id" not in session:
        return jsonify({
            "message": "ابتدا وارد حساب شوید."
        }), 401

    db = connect_db()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT id, title, created_at
            FROM conversations
            WHERE user_id = %s
            ORDER BY id DESC
            """,
            (session["user_id"],)
        )

        conversations = cursor.fetchall()

        for item in conversations:
            item["created_at"] = str(item["created_at"])

        return jsonify(conversations)

    finally:
        cursor.close()
        db.close()


@app.route("/messages/<int:conversation_id>", methods=["GET"])
def get_messages(conversation_id):
    if "user_id" not in session:
        return jsonify({
            "message": "ابتدا وارد حساب شوید."
        }), 401

    db = connect_db()
    cursor = db.cursor(dictionary=True)

    try:
        conversation = get_user_conversation(
            cursor,
            conversation_id,
            session["user_id"]
        )

        if not conversation:
            return jsonify({
                "message": "گفت‌وگو پیدا نشد."
            }), 404

        cursor.execute(
            """
            SELECT id, sender, message, created_at
            FROM messages
            WHERE conversation_id = %s
            ORDER BY id ASC
            """,
            (conversation_id,)
        )

        messages = cursor.fetchall()

        for item in messages:
            item["created_at"] = str(item["created_at"])

        return jsonify(messages)

    finally:
        cursor.close()
        db.close()


@app.route("/messages", methods=["POST"])
def save_message():
    if "user_id" not in session:
        return jsonify({
            "message": "ابتدا وارد حساب شوید."
        }), 401

    data = request.get_json(silent=True) or {}

    conversation_id = data.get("conversation_id")
    sender = data.get("sender")
    message = data.get("message")

    if (
        not conversation_id
        or sender not in ["user", "assistant"]
        or not message
    ):
        return jsonify({
            "message": "اطلاعات پیام ناقص است."
        }), 400

    db = connect_db()
    cursor = db.cursor()

    try:
        conversation = get_user_conversation(
            cursor,
            conversation_id,
            session["user_id"]
        )

        if not conversation:
            return jsonify({
                "message": "گفت‌وگو پیدا نشد."
            }), 404

        cursor.execute(
            """
            INSERT INTO messages (conversation_id, sender, message)
            VALUES (%s, %s, %s)
            """,
            (conversation_id, sender, message)
        )

        message_id = cursor.lastrowid
        db.commit()

        return jsonify({
            "message": "پیام ذخیره شد.",
            "message_id": message_id
        })

    except Exception:
        db.rollback()
        app.logger.exception("Saving message failed")

        return jsonify({
            "message": "ذخیره پیام انجام نشد."
        }), 500

    finally:
        cursor.close()
        db.close()


@app.route("/chat/cancel", methods=["POST"])
def cancel_chat():
    if "user_id" not in session:
        return jsonify({
            "message": "ابتدا وارد حساب شوید."
        }), 401

    data = request.get_json(silent=True) or {}
    generation_id = str(data.get("generation_id", "")).strip()

    if not generation_id:
        return jsonify({
            "message": "شناسه درخواست ارسال نشده است."
        }), 400

    with generation_lock:
        job = active_generations.get(generation_id)

        if not job or job["user_id"] != session["user_id"]:
            return jsonify({
                "message": "درخواست فعالی پیدا نشد."
            }), 404

        job["cancelled"].set()

    # جریان شبکه را از این ترد نمی‌بندیم.
    # ترد تولیدکننده پس از دریافت قطعه بعدی، لغو را تشخیص می‌دهد
    # و در finally اتصال را خودش می‌بندد.

    return jsonify({
        "message": "درخواست توقف ثبت شد."
    })


@app.route("/chat/retry", methods=["POST"])
def retry_chat():
    if "user_id" not in session:
        return jsonify({
            "message": "ابتدا وارد حساب شوید."
        }), 401

    data = request.get_json(silent=True) or {}

    conversation_id = data.get("conversation_id")
    user_message_id = data.get("user_message_id")

    try:
        conversation_id = int(conversation_id)
        user_message_id = int(user_message_id)

        if conversation_id <= 0 or user_message_id <= 0:
            raise ValueError()

    except (ValueError, TypeError):
        return jsonify({
            "message": "شناسه پیام یا گفت‌وگو نامعتبر است."
        }), 400

    db = connect_db()
    cursor = db.cursor()

    try:
        conversation = get_user_conversation(
            cursor,
            conversation_id,
            session["user_id"]
        )

        if not conversation:
            return jsonify({
                "message": "گفت‌وگو پیدا نشد."
            }), 404

        cursor.execute(
            """
            SELECT id
            FROM messages
            WHERE id = %s
              AND conversation_id = %s
              AND sender = 'user'
            """,
            (user_message_id, conversation_id)
        )

        if not cursor.fetchone():
            return jsonify({
                "message": "پیام قبلی پیدا نشد."
            }), 404

    finally:
        cursor.close()
        db.close()

    # در Retry، پیام قبلی و پاسخ‌های وابسته پاک می‌شوند.
    # درخواست جدید در /chat پیام تازه‌ای با شناسه جدید می‌سازد.
    delete_generation_messages(
        session["user_id"],
        conversation_id,
        user_message_id,
        delete_user=True
    )

    return jsonify({
        "message": "پیام قبلی برای اجرای مجدد پاک‌سازی شد."
    })


@app.route("/chat", methods=["POST"])
def chat():
    if "user_id" not in session:
        return jsonify({
            "message": "ابتدا وارد حساب شوید."
        }), 401

    user_id = session["user_id"]

    if request.is_json:
        data = request.get_json(silent=True) or {}

        question = str(data.get("question", "")).strip()
        conversation_id = data.get("conversation_id")
        language = data.get("language", "fa")
        generation_id = str(data.get("generation_id", "")).strip()
        uploaded_file = None

    else:
        question = request.form.get("question", "").strip()
        conversation_id = request.form.get("conversation_id")
        language = request.form.get("language", "fa")
        generation_id = str(
            request.form.get("generation_id", "")
        ).strip()
        uploaded_file = request.files.get("file")

    if not generation_id:
        return jsonify({
            "message": "شناسه درخواست ارسال نشده است."
        }), 400

    if not question and not (
        uploaded_file and uploaded_file.filename
    ):
        return jsonify({
            "message": "پیام یا فایل ارسال نشده است."
        }), 400

    if language not in ["fa", "parsi", "en"]:
        language = "fa"

    file_text = ""

    if uploaded_file and uploaded_file.filename:
        try:
            file_text = extract_file_text(uploaded_file)

        except ValueError as error:
            return jsonify({
                "message": str(error)
            }), 400

    if file_text.startswith("[تصویر"):
        if not question:
            question = (
                "کاربر یک تصویر ارسال کرده است. "
                "توضیح بده که تحلیل تصویر در این نسخه فعال نیست."
            )

        question += "\n\n" + file_text

    elif file_text:
        if not question:
            question = "لطفاً محتوای فایل بارگذاری‌شده را بررسی کن."

        question += "\n\nمحتوای فایل:\n" + file_text

    db = connect_db()
    cursor = db.cursor(dictionary=True)

    try:
        if conversation_id:
            try:
                conversation_id = int(conversation_id)
            except (ValueError, TypeError):
                return jsonify({
                    "message": "شناسه گفت‌وگو نامعتبر است."
                }), 400

            conversation = get_user_conversation(
                cursor,
                conversation_id,
                user_id
            )

            if not conversation:
                return jsonify({
                    "message": "گفت‌وگو پیدا نشد."
                }), 404

        else:
            cursor.execute(
                """
                INSERT INTO conversations (user_id, title)
                VALUES (%s, %s)
                """,
                (user_id, "گفت‌وگوی جدید")
            )

            conversation_id = cursor.lastrowid
            db.commit()

            conversation = {
                "id": conversation_id,
                "title": "گفت‌وگوی جدید"
            }

        cursor.execute(
            """
            SELECT sender, message
            FROM messages
            WHERE conversation_id = %s
            ORDER BY id ASC
            """,
            (conversation_id,)
        )

        history = cursor.fetchall()

        cursor.execute(
            """
            INSERT INTO messages
            (conversation_id, sender, message)
            VALUES (%s, %s, %s)
            """,
            (conversation_id, "user", question)
        )

        user_message_id = cursor.lastrowid

        if conversation["title"] == "گفت‌وگوی جدید":
            title = question[:60].strip() or "گفت‌وگوی جدید"

            cursor.execute(
                """
                UPDATE conversations
                SET title = %s
                WHERE id = %s AND user_id = %s
                """,
                (title, conversation_id, user_id)
            )

        db.commit()

        messages_for_ai = [{
            "role": "system",
            "content": get_system_prompt(language)
        }]

        if is_new_content_request(question):
            messages_for_ai.append({
                "role": "system",
                "content": """
این درخواست تولید محتوای تازه است.
کاربر مقاله، تحقیق، گزارش یا متن کامل می‌خواهد.
موضوع را از متن درخواست استخراج کن.
سؤال تکمیلی نپرس.
مقاله‌ای کامل با عنوان، مقدمه، تیترهای اصلی و نتیجه‌گیری بنویس.
اگر درخواست PDF یا Word هم وجود دارد، فقط متن کامل مقاله را تولید کن.
پاسخ کوتاه یا تأیید درخواست ممنوع است.
از نوشتن عبارت‌هایی مانند «درخواست تبدیل ثبت شد» خودداری کن.
از نوشتن عبارت‌هایی مانند «ساخت فایل بر عهده سایت است» خودداری کن.
مقاله را با اطلاعات تاریخی مرتبط با ایران تکمیل کن.
متن را در میانه یک جمله یا بخش رها نکن.
"""
            })

        for item in history[-12:]:
            role = (
                "assistant"
                if item["sender"] == "assistant"
                else "user"
            )

            messages_for_ai.append({
                "role": role,
                "content": item["message"][:5000]
            })

        messages_for_ai.append({
            "role": "user",
            "content": question
        })

    except Exception:
        db.rollback()
        app.logger.exception("Preparing chat failed")

        return jsonify({
            "message": "در آماده‌سازی گفت‌وگو مشکلی پیش آمد."
        }), 500

    finally:
        cursor.close()
        db.close()

    cancelled = threading.Event()

    job = {
        "user_id": user_id,
        "conversation_id": conversation_id,
        "user_message_id": user_message_id,
        "cancelled": cancelled,
        "stream": None
    }

    with generation_lock:
        if generation_id in active_generations:
            delete_generation_messages(
                user_id,
                conversation_id,
                user_message_id,
                delete_user=True
            )

            return jsonify({
                "message": "شناسه درخواست تکراری است."
            }), 409

        active_generations[generation_id] = job

    @stream_with_context
    def generate():
        answer_parts = []
        ai_stream = None
        completed = False
        should_cleanup = False
        assistant_message_id = None

        try:
            yield sse_event({
                "type": "start",
                "generation_id": generation_id,
                "conversation_id": conversation_id,
                "user_message_id": user_message_id
            })

            max_continuations = 5
            max_tokens_per_request = 8000

            for continuation_number in range(max_continuations + 1):
                if cancelled.is_set():
                    should_cleanup = True
                    break

                current_part = []
                finish_reason = None

                ai_stream = client.chat.completions.create(
                    model="deepseek-chat",
                    messages=messages_for_ai,
                    temperature=0.6,
                    max_tokens=max_tokens_per_request,
                    stream=True
                )

                with generation_lock:
                    current_job = active_generations.get(generation_id)

                    if current_job:
                        current_job["stream"] = ai_stream

                for chunk in ai_stream:
                    if cancelled.is_set():
                        should_cleanup = True
                        break

                    if not chunk.choices:
                        continue

                    choice = chunk.choices[0]
                    content = choice.delta.content

                    if content:
                        current_part.append(content)
                        answer_parts.append(content)

                        yield sse_event({
                            "type": "chunk",
                            "content": content
                        })

                    if choice.finish_reason:
                        finish_reason = choice.finish_reason

                if should_cleanup or cancelled.is_set():
                    should_cleanup = True
                    break

                current_text = "".join(current_part)

                if finish_reason == "length":
                    if continuation_number >= max_continuations:
                        should_cleanup = True

                        yield sse_event({
                            "type": "error",
                            "message": (
                                "پاسخ بسیار طولانی بود و سرویس هوش مصنوعی "
                                "نتوانست آن را کامل کند. لطفاً درخواست را "
                                "به چند بخش تقسیم کن."
                            )
                        })
                        break

                    if not current_text.strip():
                        break

                    messages_for_ai.append({
                        "role": "assistant",
                        "content": current_text
                    })

                    messages_for_ai.append({
                        "role": "user",
                        "content": (
                            "ادامه متن قبلی را دقیقاً از همان‌جایی که "
                            "متوقف شده بنویس. مطالب قبلی را تکرار نکن. "
                            "ساختار مقاله را حفظ کن و متن را کامل کن."
                        )
                    })

                    continue

                break

            if should_cleanup or cancelled.is_set():
                should_cleanup = True

                yield sse_event({
                    "type": "cancelled",
                    "generation_id": generation_id,
                    "user_message_id": user_message_id
                })

                return

            answer = clean_ai_answer(
                "".join(answer_parts).strip()
            )

            if not answer:
                should_cleanup = True

                yield sse_event({
                    "type": "error",
                    "message": "پاسخی از سرویس هوش مصنوعی دریافت نشد."
                })
                return

            if cancelled.is_set():
                should_cleanup = True
                return

            save_db = connect_db()
            save_cursor = save_db.cursor()

            try:
                save_cursor.execute(
                    """
                    INSERT INTO messages
                    (conversation_id, sender, message)
                    VALUES (%s, %s, %s)
                    """,
                    (conversation_id, "assistant", answer)
                )

                assistant_message_id = save_cursor.lastrowid
                save_db.commit()

            except Exception:
                save_db.rollback()
                raise

            finally:
                save_cursor.close()
                save_db.close()

            if cancelled.is_set():
                should_cleanup = True
                return

            completed = True

            yield sse_event({
                "type": "done",
                "generation_id": generation_id,
                "conversation_id": conversation_id,
                "message_id": assistant_message_id,
                "user_message_id": user_message_id,
                "answer": answer
            })

        except GeneratorExit:
            should_cleanup = not completed
            raise

        except Exception:
            should_cleanup = True
            app.logger.exception("AI generation or saving failed")

            try:
                yield sse_event({
                    "type": "error",
                    "message": (
                        "در دریافت یا ذخیره پاسخ هوش مصنوعی "
                        "مشکلی پیش آمد."
                    )
                })
            except GeneratorExit:
                raise

        finally:
            if ai_stream:
                try:
                    ai_stream.close()
                except Exception:
                    pass

            with generation_lock:
                active_generations.pop(generation_id, None)

            if should_cleanup or not completed:
                # نکته مهم: پیام کاربر حذف نمی‌شود.
                # بنابراین شناسه آن برای درخواست Retry معتبر می‌ماند.
                delete_generation_messages(
                    user_id,
                    conversation_id,
                    user_message_id,
                    delete_user=False
                )

    return Response(
        generate(),
        content_type="text/event-stream; charset=utf-8",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive"
        }
    )


def set_paragraph_rtl(paragraph):
    paragraph.alignment = 2

    paragraph_properties = paragraph._p.get_or_add_pPr()
    bidi = OxmlElement("w:bidi")
    paragraph_properties.append(bidi)


def set_run_rtl(run):
    run_properties = run._element.get_or_add_rPr()

    rtl = OxmlElement("w:rtl")
    run_properties.append(rtl)

    run.font.name = "Vazirmatn"

    fonts = run_properties.rFonts

    if fonts is None:
        fonts = OxmlElement("w:rFonts")
        run_properties.append(fonts)

    fonts.set(qn("w:ascii"), "Vazirmatn")
    fonts.set(qn("w:hAnsi"), "Vazirmatn")
    fonts.set(qn("w:eastAsia"), "Vazirmatn")
    fonts.set(qn("w:cs"), "Vazirmatn")


def add_formatted_docx_line(document, line):
    line = line.rstrip()

    if not line.strip():
        document.add_paragraph()
        return

    heading_level = 0
    clean_line = line

    if line.startswith("### "):
        heading_level = 3
        clean_line = line[4:]

    elif line.startswith("## "):
        heading_level = 2
        clean_line = line[3:]

    elif line.startswith("# "):
        heading_level = 1
        clean_line = line[2:]

    if heading_level:
        paragraph = document.add_paragraph()
        set_paragraph_rtl(paragraph)

        run = paragraph.add_run(clean_line)
        run.bold = True
        run.font.size = Pt(16 if heading_level == 1 else 14)
        set_run_rtl(run)
        return

    paragraph = document.add_paragraph()
    set_paragraph_rtl(paragraph)

    paragraph.paragraph_format.space_after = Pt(8)
    paragraph.paragraph_format.line_spacing = 1.35

    parts = re.split(r"(\*\*.*?\*\*)", line)

    for part in parts:
        if not part:
            continue

        is_bold = part.startswith("**") and part.endswith("**")
        text = part[2:-2] if is_bold else part

        run = paragraph.add_run(text)
        run.bold = is_bold
        run.font.size = Pt(12)
        set_run_rtl(run)


def prepare_rtl(text):
    if not re.search(r"[\u0600-\u06FF]", text):
        return text

    reshaped = arabic_reshaper.reshape(text)
    return get_display(reshaped)


@app.route("/export", methods=["POST"])
def export_document():
    if "user_id" not in session:
        return jsonify({
            "message": "ابتدا وارد حساب شوید."
        }), 401

    data = request.get_json(silent=True) or {}

    conversation_id = data.get("conversation_id")
    message_id = data.get("message_id")
    file_format = str(data.get("format", "")).lower()
    language = data.get("language", "fa")
    title = data.get("title", "گزارش تاریخ ایران")

    if file_format not in ["pdf", "docx"]:
        return jsonify({
            "message": "فرمت فایل باید PDF یا Word باشد."
        }), 400

    if not conversation_id:
        return jsonify({
            "message": "گفت‌وگویی برای خروجی گرفتن انتخاب نشده است."
        }), 400

    if message_id is None or str(message_id).strip() == "":
        return jsonify({
            "message": "شناسه پاسخ برای ساخت فایل ارسال نشده است."
        }), 400

    try:
        conversation_id = int(conversation_id)
        message_id = int(message_id)

        if conversation_id <= 0 or message_id <= 0:
            raise ValueError()

    except (ValueError, TypeError):
        return jsonify({
            "message": "شناسه گفت‌وگو یا پاسخ نامعتبر است."
        }), 400

    if language not in ["fa", "parsi", "en"]:
        language = "fa"

    db = connect_db()
    cursor = db.cursor(dictionary=True)

    try:
        conversation = get_user_conversation(
            cursor,
            conversation_id,
            session["user_id"]
        )

        if not conversation:
            return jsonify({
                "message": "گفت‌وگو پیدا نشد یا دسترسی ندارید."
            }), 404

        cursor.execute(
            """
            SELECT id, message
            FROM messages
            WHERE id = %s
              AND conversation_id = %s
              AND sender = 'assistant'
            LIMIT 1
            """,
            (message_id, conversation_id)
        )

        selected_message = cursor.fetchone()

        if not selected_message:
            return jsonify({
                "message": "پاسخ انتخاب‌شده پیدا نشد."
            }), 404

        content = selected_message["message"]

        if not content or not content.strip():
            return jsonify({
                "message": "محتوای پاسخ برای خروجی گرفتن خالی است."
            }), 400

        content = clean_ai_answer(content.strip())

        if not content:
            return jsonify({
                "message": "محتوای پاسخ برای خروجی گرفتن خالی است."
            }), 400

    except Exception:
        app.logger.exception("Export content lookup failed")

        return jsonify({
            "message": "دریافت پاسخ گفت‌وگو برای خروجی با مشکل مواجه شد."
        }), 500

    finally:
        cursor.close()
        db.close()

    title = str(title).strip()[:150] or "گزارش تاریخ ایران"

    if file_format == "docx":
        document = Document()

        section = document.sections[0]
        section.top_margin = Cm(2)
        section.bottom_margin = Cm(2)
        section.left_margin = Cm(2)
        section.right_margin = Cm(2)

        normal_style = document.styles["Normal"]
        normal_style.font.name = "Vazirmatn"
        normal_style.font.size = Pt(12)

        heading = document.add_paragraph()
        set_paragraph_rtl(heading)

        title_run = heading.add_run(title)
        title_run.bold = True
        title_run.font.size = Pt(20)
        set_run_rtl(title_run)

        for line in content.splitlines():
            add_formatted_docx_line(document, line)

        output = io.BytesIO()
        document.save(output)
        output.seek(0)

        return send_file(
            output,
            as_attachment=True,
            download_name="IranHistory-AI.docx",
            mimetype=(
                "application/vnd.openxmlformats-officedocument."
                "wordprocessingml.document"
            )
        )

    output = io.BytesIO()

    font_path = os.getenv(
        "PDF_FONT_PATH",
        os.path.join(
            os.path.dirname(__file__),
            "fonts",
            "Vazirmatn-Regular.ttf"
        )
    )

    if not os.path.exists(font_path):
        return jsonify({
            "message": (
                "فونت فارسی PDF پیدا نشد. "
                "فایل Vazirmatn-Regular.ttf را در پوشه "
                "backend/fonts قرار بده."
            )
        }), 500

    try:
        if "Vazirmatn" not in pdfmetrics.getRegisteredFontNames():
            pdfmetrics.registerFont(
                TTFont("Vazirmatn", font_path)
            )

    except Exception:
        app.logger.exception("PDF font registration failed")

        return jsonify({
            "message": "بارگذاری فونت PDF با مشکل مواجه شد."
        }), 500

    pdf = SimpleDocTemplate(
        output,
        pagesize=A4,
        rightMargin=55,
        leftMargin=55,
        topMargin=65,
        bottomMargin=55,
        title=title,
        author="IranHistory AI"
    )

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "IranTitle",
        parent=styles["Title"],
        fontName="Vazirmatn",
        fontSize=20,
        leading=32,
        alignment=TA_CENTER,
        textColor=colors.HexColor("#8A6428"),
        spaceAfter=20
    )

    body_style = ParagraphStyle(
        "IranBody",
        parent=styles["Normal"],
        fontName="Vazirmatn",
        fontSize=11,
        leading=22,
        alignment=TA_RIGHT,
        spaceAfter=10
    )

    heading_style = ParagraphStyle(
        "IranHeading",
        parent=body_style,
        fontSize=14,
        leading=25,
        textColor=colors.HexColor("#8A6428"),
        spaceBefore=10,
        spaceAfter=8
    )

    story = [
        Paragraph(
            escape(prepare_rtl(title)),
            title_style
        ),
        HRFlowable(
            width="100%",
            thickness=1,
            color=colors.HexColor("#B08A45"),
            spaceAfter=22
        )
    ]

    for line in content.splitlines():
        if not line.strip():
            story.append(Spacer(1, 8))
            continue

        is_heading = False
        clean_line = line.strip()

        if clean_line.startswith("### "):
            clean_line = clean_line[4:]
            is_heading = True

        elif clean_line.startswith("## "):
            clean_line = clean_line[3:]
            is_heading = True

        elif clean_line.startswith("# "):
            clean_line = clean_line[2:]
            is_heading = True

        parts = re.split(r"(\*\*.*?\*\*)", clean_line)
        formatted_line = ""

        for part in parts:
            if not part:
                continue

            is_bold = part.startswith("**") and part.endswith("**")

            if is_bold:
                part_text = part[2:-2]
                formatted_line += (
                    "<b>" +
                    escape(prepare_rtl(part_text)) +
                    "</b>"
                )
            else:
                formatted_line += escape(prepare_rtl(part))

        story.append(
            Paragraph(
                formatted_line,
                heading_style if is_heading else body_style
            )
        )

    def add_page_number(canvas, doc):
        canvas.saveState()
        canvas.setFont("Vazirmatn", 9)
        canvas.setFillColor(colors.HexColor("#777777"))

        page_text = prepare_rtl(
            "IranHistory AI | صفحه " + str(doc.page)
        )

        canvas.drawCentredString(
            A4[0] / 2,
            25,
            page_text
        )

        canvas.restoreState()

    try:
        pdf.build(
            story,
            onFirstPage=add_page_number,
            onLaterPages=add_page_number
        )

    except Exception:
        app.logger.exception("PDF generation failed")

        return jsonify({
            "message": "ساخت فایل PDF با مشکل مواجه شد."
        }), 500

    output.seek(0)

    return send_file(
        output,
        as_attachment=True,
        download_name="IranHistory-AI.pdf",
        mimetype="application/pdf"
    )


@app.route("/translate-titles", methods=["POST"])
def translate_titles():
    if "user_id" not in session:
        return jsonify({
            "message": "ابتدا وارد حساب شوید."
        }), 401

    data = request.get_json(silent=True) or {}

    titles = data.get("texts", data.get("titles", []))
    language = data.get("language", "fa")

    if not isinstance(titles, list):
        return jsonify({
            "message": "فهرست عنوان‌ها نامعتبر است."
        }), 400

    if language not in ["fa", "parsi", "en"]:
        language = "fa"

    clean_titles = [
        str(title)[:200]
        for title in titles
        if isinstance(title, str)
    ]

    if not clean_titles:
        return jsonify({
            "translations": []
        })

    if language == "fa":
        return jsonify({
            "translations": clean_titles
        })

    try:
        response = client.chat.completions.create(
            model="deepseek-chat",
            messages=[
                {
                    "role": "system",
                    "content": (
                        "Translate each conversation title into "
                        + get_language_name(language)
                        + ". Preserve the order. "
                        "Return only a valid JSON array of strings. "
                        "Do not add explanations."
                    )
                },
                {
                    "role": "user",
                    "content": json.dumps(
                        clean_titles,
                        ensure_ascii=False
                    )
                }
            ],
            temperature=0,
            max_tokens=1000
        )

        content = response.choices[0].message.content or ""

        start = content.find("[")
        end = content.rfind("]")

        if start == -1 or end == -1:
            raise ValueError("پاسخ ترجمه معتبر نیست.")

        translations = json.loads(content[start:end + 1])

        if (
            not isinstance(translations, list)
            or len(translations) != len(clean_titles)
        ):
            raise ValueError("ساختار ترجمه معتبر نیست.")

        return jsonify({
            "translations": [
                str(item) for item in translations
            ]
        })

    except Exception:
        app.logger.exception("Title translation failed")

        return jsonify({
            "message": "ترجمه عنوان‌ها انجام نشد.",
            "translations": clean_titles
        }), 200


if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=5000,
        debug=False,
        threaded=True
    )
