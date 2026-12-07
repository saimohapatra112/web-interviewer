import cv2
import face_recognition
import numpy as np
import psycopg2
import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

conn = psycopg2.connect(
    host=os.getenv("DB_HOST", "localhost"),
    database=os.getenv("DB_NAME", "face_auth"),
    user=os.getenv("DB_USER", "postgres"),
    password=os.getenv("DB_PASSWORD"),
    port=os.getenv("DB_PORT", "5433")
)
cur = conn.cursor()

# Fetch face encodings and names from database
cur.execute("SELECT name, face_embedding FROM users")
rows = cur.fetchall()

known_face_encodings = []
known_face_names = []

for name, embedding in rows:
    if isinstance(embedding, str):
        # Clean and convert string embedding to numpy array
        embedding = embedding.replace('[', '').replace(']', '')
        embedding = np.array([float(x.strip()) for x in embedding.split(',')])
    else:
        embedding = np.array(embedding, dtype=float)

    known_face_encodings.append(embedding)
    known_face_names.append(name)

cur.close()
conn.close()

# Start webcam
video_capture = cv2.VideoCapture(0)

print("📷 Starting Passport Face Matcher... (Press 'q' to quit)")
while True:
    ret, frame = video_capture.read()
    if not ret:
        print("❌ Could not read from webcam.")
        break

    # Resize for faster processing
    small_frame = cv2.resize(frame, (0, 0), fx=0.5, fy=0.5)
    rgb_small_frame = cv2.cvtColor(small_frame, cv2.COLOR_BGR2RGB)

    # Detect faces
    face_locations = face_recognition.face_locations(rgb_small_frame)
    face_encodings = face_recognition.face_encodings(rgb_small_frame, face_locations)

    for (top, right, bottom, left), face_encoding in zip(face_locations, face_encodings):
        matches = face_recognition.compare_faces(known_face_encodings, face_encoding)
        name = "Unknown"

        # Compute distances and pick closest match
        face_distances = face_recognition.face_distance(known_face_encodings, face_encoding)
        print("Face distances:", face_distances)
        best_match_index = np.argmin(face_distances)

        if matches[best_match_index]:
            name = known_face_names[best_match_index]

        # Scale back up face locations to match original frame size
        top *= 2
        right *= 2
        bottom *= 2
        left *= 2

        # Draw box and name
        cv2.rectangle(frame, (left, top), (right, bottom), (0, 255, 0), 2)
        cv2.putText(frame, name, (left, top - 10), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (0, 255, 0), 2)

    # Display result
    cv2.imshow('Passport Face Matcher', frame)

    # Quit on 'q'
    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

# Cleanup
video_capture.release()
cv2.destroyAllWindows()
