from db import connect_db

try:
    db = connect_db()

    print("MySQL Connected Successfully!")

    db.close()

except Exception as e:
    print("Connection Error:", e)