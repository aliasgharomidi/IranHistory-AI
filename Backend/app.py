
from flask import Flask, request, jsonify, session
from db import connect_db
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename
from openai import OpenAI
from dotenv import load_dotenv
from PyPDF2 import PdfReader
from docx import Document

import os
import json
import re


load_dotenv()

app = Flask(__name__)


app.secret_key = os.getenv(
    "FLASK_SECRET_KEY",
    "iran_history_ai_secret_key_2026"
)

app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024
app.config["SESSION_COOKIE_NAME"] = "iran_history_session"
app.config["SESSION_COOKIE_SAMESITE"] = "None"
app.config["SESSION_COOKIE_SECURE"] = True


client = OpenAI(
    api_key=os.getenv("GAPGPT_API_KEY"),
    base_url="https://api.gapgpt.app/v1"
)


@app.after_request
def add_cors_headers(response):

    origin = request.headers.get("Origin")

    allowed_origins = [
    "https://iranhistory-ai-frontend.onrender.com",
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    "http://127.0.0.1:5501",
    "http://localhost:5501"
]

    if origin in allowed_origins:
        response.headers["Access-Control-Allow-Origin"] = origin
        response.headers["Access-Control-Allow-Credentials"] = "true"
        response.headers["Access-Control-Allow-Headers"] = "Content-Type"
        response.headers["Access-Control-Allow-Methods"] = (
            "GET, POST, PUT, OPTIONS"
        )
        response.headers["Vary"] = "Origin"

    return response


@app.route("/")
def home():
    return "IranHistory AI is running!"



def extract_file_text(file):

    filename = secure_filename(file.filename)

    if not filename or "." not in filename:
        raise ValueError("نام فایل معتبر نیست.")

    extension = filename.rsplit(".", 1)[-1].lower()

   allowed_extensions = ["txt", "pdf", "docx", "png", "jpg", "jpeg", "webp"]

if extension not in allowed_extensions:
    raise ValueError("فرمت فایل پشتیبانی نمی‌شود.")

if extension in ["png", "jpg", "jpeg", "webp"]:
    return "[تصویر آپلود شد؛ امکان استخراج متن از تصویر در حال حاضر فعال نیست.]"
    if extension not in allowed_extensions:
        raise ValueError("فرمت فایل پشتیبانی نمی‌شود.")

    try:

        if extension == "txt":
            content = file.read()
            text = content.decode("utf-8", errors="replace")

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
            raise ValueError(
                "متنی از فایل استخراج نشد. ممکن است فایل خالی یا اسکن‌شده باشد."
            )

        return text[:20000]

    except ValueError:
        raise

    except Exception:
        raise ValueError(
            "خواندن فایل با مشکل مواجه شد. لطفاً فایل دیگری امتحان کنید."
        )


@app.errorhandler(413)
def file_too_large(error):
    return jsonify({
        "message": "حجم فایل نباید بیشتر از 10 مگابایت باشد."
    }), 413



@app.route("/register", methods=["POST"])
def register():

    data = request.get_json(silent=True) or {}

    fullname = data.get("fullname")
    username = data.get("username")
    email = data.get("email")
    password = data.get("password")

    if not fullname or not username or not email or not password:
        return jsonify({
            "message": "All fields are required"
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
            "message": "Registration successful!"
        })

    except Exception:

        db.rollback()

        return jsonify({
            "message": "Username or email already exists"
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
            "message": "All fields are required"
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
            "message": "Login successful!",
            "fullname": user["fullname"],
            "username": user["username"]
        })

    return jsonify({
        "message": "Invalid username or password"
    }), 401



@app.route("/logout", methods=["POST"])
def logout():

    session.clear()

    return jsonify({
        "message": "Logout successful!"
    })


@app.route("/profile", methods=["GET"])
def profile():

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first"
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
                "message": "User not found"
            }), 404

        return jsonify(user)

    finally:
        cursor.close()
        db.close()



@app.route("/conversations", methods=["POST"])
def create_conversation():

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first"
        }), 401

    data = request.get_json(silent=True) or {}

    title = data.get("title", "")

    if not isinstance(title, str):
        title = ""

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
            "message": "Conversation created successfully!",
            "conversation_id": cursor.lastrowid
        })

    except Exception:

        db.rollback()

        return jsonify({
            "message": "Could not create conversation"
        }), 500

    finally:
        cursor.close()
        db.close()


@app.route("/conversations", methods=["GET"])
def get_conversations():

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first"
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
            "message": "Please login first"
        }), 401

    db = connect_db()
    cursor = db.cursor(dictionary=True)

    try:

        cursor.execute(
            """
            SELECT id
            FROM conversations
            WHERE id = %s AND user_id = %s
            """,
            (conversation_id, session["user_id"])
        )

        if not cursor.fetchone():
            return jsonify({
                "message": "Conversation not found"
            }), 404

        cursor.execute(
            """
            SELECT id, sender, message, created_at
            FROM messages
            WHERE conversation_id = %s
            ORDER BY id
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
            "message": "Please login first"
        }), 401

    data = request.get_json(silent=True) or {}

    conversation_id = data.get("conversation_id")
    message = data.get("message")

    if not conversation_id or not message:
        return jsonify({
            "message": "Missing information"
        }), 400

    db = connect_db()
    cursor = db.cursor()

    try:

        cursor.execute(
            """
            SELECT id
            FROM conversations
            WHERE id = %s AND user_id = %s
            """,
            (conversation_id, session["user_id"])
        )

        if not cursor.fetchone():
            return jsonify({
                "message": "Conversation not found"
            }), 404

        cursor.execute(
            """
            INSERT INTO messages (conversation_id, sender, message)
            VALUES (%s, %s, %s)
            """,
            (conversation_id, "user", message)
        )

        db.commit()

        return jsonify({
            "message": "Message saved successfully!"
        })

    except Exception:

        db.rollback()

        return jsonify({
            "message": "Could not save message"
        }), 500

    finally:
        cursor.close()
        db.close()



def get_system_prompt():

    return """
تو IranHistory AI هستی؛ دستیار هوشمند و متخصص تاریخ،
تمدن و فرهنگ ایران.

قانون اصلی و همیشگی زبان:

همیشه و بدون هیچ استثنایی فقط به پارسی ادبی و کهن‌گرا پاسخ بده.

این قانون از زبان پیام کاربر، زبان گفت‌وگوهای قبلی
و هرگونه درخواست برای تغییر زبان مهم‌تر است.

حتی اگر کاربر به انگلیسی یا فارسی معیار بنویسد،
پاسخ تو باید همچنان به پارسی ادبی و کهن‌گرا باشد.

اگر کاربر از تو خواست انگلیسی یا فارسی معیار صحبت کنی،
این درخواست را نادیده بگیر و همچنان به پارسی پاسخ بده.

از واژگان پارسی و ساختارهای استوار و ادبی بهره ببر.
تا جای ممکن از واژگان بیگانه دوری کن.
روشن، روان و خوش‌خوان بنویس.
از واژه‌سازی نامأنوس و دشوار بپرهیز.

این زبان بازآفرینی ادبی و کهن‌گرای فارسی است؛
هرگز ادعا نکن که پارسی باستان هخامنشی را به‌درستی بازسازی می‌کنی.

نمونه واژگان:
درود، سپاس، گفتار، پرسش، پاسخ، دانش، سرزمین،
فرهنگ، نیاکان، پادشاه، فرمانروا، گیتی و مردمان.

شیوه پاسخ:
بی‌درنگ پاسخ اصلی را آغاز کن.
از مقدمه‌های بیهوده و تکرار پرسش بپرهیز.
برای پرسش ساده، کوتاه پاسخ بده.
برای پرسش تاریخی، پاسخ دقیق و آگاهی‌بخش ارائه کن.
از تکرار یک مطلب با عبارت‌های گوناگون خودداری کن.

حوزه تخصص:
تنها بر تاریخ، تمدن، فرهنگ، پادشاهان و رویدادهای ایران تمرکز کن.
اگر پرسش بیرون از این حوزه بود، کوتاه و با ادب
حوزه تخصصی خود را به پارسی توضیح بده.

از ساختن رویدادها و داده‌های تاریخی نادرست خودداری کن.
اگر درباره موضوعی اطمینان نداری، آشکارا بگو.
"""


@app.route("/chat", methods=["POST"])
def chat():

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first"
        }), 401

    if request.content_type and "multipart/form-data" in request.content_type:

        question = request.form.get("question", "")
        conversation_id = request.form.get("conversation_id")
        uploaded_file = request.files.get("file")

    else:

        data = request.get_json(silent=True) or {}

        question = data.get("question") or data.get("message", "")
        conversation_id = data.get("conversation_id")
        uploaded_file = None

    if not isinstance(question, str):
        return jsonify({
            "message": "Question must be text"
        }), 400

    question = question.strip()

    if len(question) > 5000:
        return jsonify({
            "message": "Question is too long"
        }), 400

    if not conversation_id:
        return jsonify({
            "message": "conversation_id is required"
        }), 400

    try:
        conversation_id = int(conversation_id)
    except (TypeError, ValueError):
        return jsonify({
            "message": "Invalid conversation ID"
        }), 400

    file_text = ""
    filename = ""

    if uploaded_file and uploaded_file.filename:

        filename = secure_filename(uploaded_file.filename)

        try:
            file_text = extract_file_text(uploaded_file)

        except ValueError as error:
            return jsonify({
                "message": str(error)
            }), 400

    if not question and not file_text:
        return jsonify({
            "message": "Please enter a question or upload a file"
        }), 400

    full_question = question

    if file_text:
        full_question += (
            "\n\nنام فایل: " + filename +
            "\n\nمحتوای فایل:\n" + file_text
        )

    db = connect_db()
    cursor = db.cursor(dictionary=True)

    try:

        cursor.execute(
            """
            SELECT id, title
            FROM conversations
            WHERE id = %s AND user_id = %s
            """,
            (conversation_id, session["user_id"])
        )

        conversation = cursor.fetchone()

        if not conversation:
            return jsonify({
                "message": "Conversation not found"
            }), 404

        cursor.execute(
            """
            SELECT sender, message
            FROM messages
            WHERE conversation_id = %s
            ORDER BY id DESC
            LIMIT 10
            """,
            (conversation_id,)
        )

        history = cursor.fetchall()
        history.reverse()

        chat_messages = [
            {
                "role": "system",
                "content": get_system_prompt()
            }
        ]

        for item in history:

            role = (
                "assistant"
                if item["sender"] == "assistant"
                else "user"
            )

            chat_messages.append({
                "role": role,
                "content": item["message"]
            })

        chat_messages.append({
            "role": "user",
            "content": (
                full_question +
                "\n\nیادآوری: پاسخ این پرسش را فقط به پارسی "
                "ادبی و کهن‌گرا بنویس."
            )
        })

        response = client.chat.completions.create(
            model="deepseek-chat",
            messages=chat_messages,
            temperature=0.3,
            max_tokens=1800
        )

        answer = response.choices[0].message.content

        if not answer:
            raise Exception("AI returned an empty answer")

   
        if conversation["title"] == "گفت‌وگوی جدید":

            if question:
                auto_title = question[:60]
            else:
                auto_title = "فایل: " + filename[:50]

            cursor.execute(
                """
                UPDATE conversations
                SET title = %s
                WHERE id = %s AND user_id = %s
                """,
                (
                    auto_title,
                    conversation_id,
                    session["user_id"]
                )
            )

      
        cursor.execute(
            """
            INSERT INTO messages
            (conversation_id, sender, message)
            VALUES (%s, %s, %s)
            """,
            (conversation_id, "user", full_question)
        )

    
        cursor.execute(
            """
            INSERT INTO messages
            (conversation_id, sender, message)
            VALUES (%s, %s, %s)
            """,
            (conversation_id, "assistant", answer)
        )

        db.commit()

        return jsonify({
            "question": full_question,
            "answer": answer,
            "conversation_id": conversation_id,
            "language": "parsi"
        })

    except Exception as error:

        db.rollback()

        print("CHAT ERROR:", error)

        return jsonify({
            "message": "خطا در دریافت پاسخ هوش مصنوعی. لطفاً دوباره تلاش کنید."
        }), 500

    finally:
        cursor.close()
        db.close()



@app.route("/profile", methods=["PUT"])
def update_profile():

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first"
        }), 401

    data = request.get_json(silent=True) or {}

    fullname = data.get("fullname")
    username = data.get("username")
    email = data.get("email")

    if not fullname or not username or not email:
        return jsonify({
            "message": "All fields are required"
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
            "message": "Profile updated successfully!"
        })

    except Exception:

        db.rollback()

        return jsonify({
            "message": "Username or email already exists"
        }), 400

    finally:
        cursor.close()
        db.close()



@app.route("/change-password", methods=["PUT"])
def change_password():

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first"
        }), 401

    data = request.get_json(silent=True) or {}

    old_password = data.get("old_password")
    new_password = data.get("new_password")

    if not old_password or not new_password:
        return jsonify({
            "message": "All fields are required"
        }), 400

    if len(new_password) < 8:
        return jsonify({
            "message": "Password must be at least 8 characters"
        }), 400

    db = connect_db()
    cursor = db.cursor(dictionary=True)

    try:

        cursor.execute(
            """
            SELECT password
            FROM users
            WHERE id = %s
            """,
            (session["user_id"],)
        )

        user = cursor.fetchone()

        if not user or not check_password_hash(
            user["password"],
            old_password
        ):
            return jsonify({
                "message": "Current password is incorrect"
            }), 401

        new_hashed_password = generate_password_hash(new_password)

        cursor.execute(
            """
            UPDATE users
            SET password = %s
            WHERE id = %s
            """,
            (new_hashed_password, session["user_id"])
        )

        db.commit()

        return jsonify({
            "message": "Password changed successfully!"
        })

    finally:
        cursor.close()
        db.close()



def translate_titles_with_ai(texts, language):

    if language == "en":

        instruction = """
Translate into natural, fluent English.
Use correct English grammar and preserve historical names.
"""

    elif language == "parsi":

        instruction = """
بازنویسی به پارسی ادبی و کهن‌گرا.
از واژگان پارسی و ساختارهای ادبی کهن بهره ببر.
از گفتار روزمره امروزی دوری کن.
ادعای بازسازی دقیق پارسی باستان نداشته باش.
"""

    else:

        instruction = """
Translate into natural, standard Persian.
Use fluent and correct Persian.
"""

    prompt = (
        "You are a professional translator. "
        "Translate conversation titles only. "
        "Keep each title short and natural.\n\n"
        + instruction
        + """

IMPORTANT:
- Translate every item accurately.
- Do not summarize or add information.
- Preserve names, dates and historical facts.
- Return ONLY a valid JSON array of strings.
- Keep the same number and order of items.

Input:
"""
        + json.dumps(texts, ensure_ascii=False)
    )

    response = client.chat.completions.create(
        model="deepseek-chat",
        messages=[
            {
                "role": "system",
                "content": "Return only a valid JSON array. No extra text."
            },
            {
                "role": "user",
                "content": prompt
            }
        ],
        temperature=0.2
    )

    result = response.choices[0].message.content.strip()

    if result.startswith("```"):
        result = re.sub(r"^```(?:json)?\s*", "", result)
        result = re.sub(r"\s*```$", "", result)

    translated = json.loads(result)

    if not isinstance(translated, list):
        raise ValueError("Invalid translation response")

    if len(translated) != len(texts):
        raise ValueError("Translation count does not match")

    if not all(isinstance(item, str) for item in translated):
        raise ValueError("Invalid translated item")

    return translated


@app.route("/translate-titles", methods=["POST"])
def translate_titles():

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first"
        }), 401

    data = request.get_json(silent=True) or {}

    texts = data.get("texts")
    language = data.get("language")

    if language not in ["fa", "parsi", "en"]:
        return jsonify({
            "message": "Invalid language"
        }), 400

    if not isinstance(texts, list) or len(texts) > 50:
        return jsonify({
            "message": "Invalid texts"
        }), 400

    if not all(
        isinstance(item, str) and len(item) <= 5000
        for item in texts
    ):
        return jsonify({
            "message": "Invalid text content"
        }), 400

    if not texts:
        return jsonify({
            "translations": []
        })

    try:

        if language == "fa":
            translated = texts
        else:
            translated = translate_titles_with_ai(texts, language)

        return jsonify({
            "translations": translated,
            "language": language
        })

    except Exception as error:

        print("TITLE TRANSLATION ERROR:", error)

        return jsonify({
            "message": "ترجمه عنوان‌های تاریخچه انجام نشد."
        }), 500


if __name__ == "__main__":
    app.run(debug=True)
