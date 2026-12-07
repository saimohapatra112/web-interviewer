
import os
import psycopg2
import face_recognition
from pathlib import Path
from tkinter import Tk, filedialog
from dotenv import load_dotenv

# Load database credentials
load_dotenv(Path(__file__).resolve().parent.parent / ".env")

DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = os.getenv("DB_PORT", "5433")
DB_USER = os.getenv("DB_USER", "postgres")
DB_PASSWORD = os.getenv("DB_PASSWORD")

conn = None
cur = None

try:
    # Create database if it does not exist
    conn = psycopg2.connect(
        database="postgres",
        user=DB_USER,
        password=DB_PASSWORD,
        host=DB_HOST,
        port=DB_PORT
    )

    conn.autocommit = True
    cur = conn.cursor()

    cur.execute(
        "SELECT 1 FROM pg_database WHERE datname = 'face_auth'"
    )

    if not cur.fetchone():
        cur.execute("CREATE DATABASE face_auth")
        print("Database created successfully.")
    else:
        print("Database already exists.")

    cur.close()
    conn.close()

    # Connect to face_auth database
    conn = psycopg2.connect(
        database="face_auth",
        user=DB_USER,
        password=DB_PASSWORD,
        host=DB_HOST,
        port=DB_PORT
    )

    cur = conn.cursor()

    # Create users table
    cur.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id SERIAL PRIMARY KEY,
            name TEXT,
            face_embedding DOUBLE PRECISION[]
        )
    """)

    conn.commit()
    print("Users table ready.")

    # Select passport-size photograph
    root = Tk()
    root.withdraw()
    root.attributes("-topmost", True)

    file_path = filedialog.askopenfilename(
        title="Select Passport Size Photo",
        filetypes=[
            ("Image files", "*.jpg *.jpeg *.png")
        ]
    )

    root.destroy()

    if not file_path:
        raise Exception("No photograph selected.")

    # Generate facial embedding
    image = face_recognition.load_image_file(file_path)
    encodings = face_recognition.face_encodings(image)

    if len(encodings) == 0:
        raise Exception("No face detected in photograph.")

    if len(encodings) > 1:
        raise Exception("Please select a photo with only one face.")

    face_encoding = encodings[0]

    name = input("Enter your full name: ").strip()

    if not name:
        raise Exception("Name cannot be empty.")

    # Store facial embedding
    cur.execute(
        """
        INSERT INTO users (name, face_embedding)
        VALUES (%s, %s)
        """,
        (name, face_encoding.tolist())
    )

    conn.commit()

    print(f"Face registered successfully for {name}.")
    print("You can now start the interview.")

except Exception as e:
    print("Error:", e)

finally:
    if cur is not None:
        cur.close()

    if conn is not None:
        conn.close()

    print("Database connection closed.")
