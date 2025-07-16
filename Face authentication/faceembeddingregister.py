import psycopg2
import face_recognition
import numpy as np
from tkinter import Tk, filedialog
import time

# PostgreSQL Docker credentials
POSTGRES_USER = "postgres"
POSTGRES_PASSWORD = "password"
POSTGRES_HOST = "localhost"
POSTGRES_PORT = "5433"

conn = None
cur = None

try:
    print("Connecting to default 'postgres' database...")
    conn = psycopg2.connect(
        database="postgres",
        user=POSTGRES_USER,
        password=POSTGRES_PASSWORD,
        host=POSTGRES_HOST,
        port=POSTGRES_PORT
    )
    conn.autocommit = True
    cur = conn.cursor()

    # Create face_auth database if not exists
    cur.execute("SELECT 1 FROM pg_database WHERE datname = 'face_auth'")
    exists = cur.fetchone()
    if not exists:
        cur.execute("CREATE DATABASE face_auth;")
        print("✅ Database 'face_auth' created.")
    else:
        print("⚠️ Database 'face_auth' already exists.")
    cur.close()
    conn.close()

except Exception as e:
    print("❌ Error creating database:", e)

# Wait before connecting to the new database
time.sleep(2)

try:
    print("Connecting to 'face_auth' database...")
    conn = psycopg2.connect(
        database="face_auth",
        user=POSTGRES_USER,
        password=POSTGRES_PASSWORD,
        host=POSTGRES_HOST,
        port=POSTGRES_PORT
    )
    conn.autocommit = True
    cur = conn.cursor()

    # Create pgvector extension
    cur.execute("CREATE EXTENSION IF NOT EXISTS vector;")
    print("✅ Extension 'vector' ensured.")

    # Create users table
    cur.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name TEXT,
        face_embedding VECTOR(128)
    );
    """)
    print("✅ Table 'users' ensured.")

    # Open file dialog to select image
    Tk().withdraw()
    file_path = filedialog.askopenfilename(
        title="Select Passport Photo",
        filetypes=[("Image files", "*.jpg *.jpeg *.png")]
    )
    if not file_path:
        raise Exception("No file selected.")

    # Load and encode face
    image = face_recognition.load_image_file(file_path)
    encodings = face_recognition.face_encodings(image)
    if len(encodings) == 0:
        raise Exception("No face found in the image.")
    face_encoding = encodings[0]

    # Get user name
    name = input("Enter the name associated with the passport photo: ").strip()
    if not name:
        raise Exception("Name cannot be empty.")

    # Insert into database
    cur.execute("INSERT INTO users (name, face_embedding) VALUES (%s, %s)",
                (name, face_encoding.tolist()))
    conn.commit()
    print(f"✅ Successfully inserted face embedding for {name}.")

except Exception as e:
    print(f"❌ Error: {e}")

finally:
    if cur: cur.close()
    if conn: conn.close()
    print("🔒 Database connection closed.")
