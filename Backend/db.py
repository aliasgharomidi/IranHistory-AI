import mysql.connector

def connect_db():
    db = mysql.connector.connect(
        host="localhost",
        user="root",
        password="12345678",
        database="IranHistoryAI"
    )

    return db