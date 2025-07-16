from flask import Flask, request, jsonify
import face_recognition
import numpy as np
import base64
import psycopg2
import io
from PIL import Image
from flask_cors import CORS


app = Flask(__name__)
CORS(app)

# Load encodings from DB once on startup
def load_known_faces():
    conn = psycopg2.connect(
        host="localhost",
        database="face_auth",
        user="postgres",
        password="password",
        port=5433
    )
    cur = conn.cursor()
    cur.execute("SELECT name, face_embedding FROM users")
    rows = cur.fetchall()
    cur.close()
    conn.close()

    encodings = []
    names = []
    for name, emb in rows:
        if isinstance(emb, str):
            emb = emb.replace('[', '').replace(']', '')
            emb = np.array([float(x.strip()) for x in emb.split(',')])
        else:
            emb = np.array(emb, dtype=float)
        encodings.append(emb)
        names.append(name)
    return encodings, names

known_encodings, known_names = load_known_faces()

@app.route("/verify_live_face", methods=["POST"])
def verify_live_face():
    try:
        data = request.get_json()
        if 'frame' not in data:
            return jsonify({"status": "error", "message": "Missing frame"}), 400

        # Decode base64 image
        image_data = base64.b64decode(data['frame'])
        image = Image.open(io.BytesIO(image_data))
        rgb_image = np.array(image)

        face_encodings = face_recognition.face_encodings(rgb_image)
        if not face_encodings:
            return jsonify({"status": "no_face"})

        face_encoding = face_encodings[0]
        matches = face_recognition.compare_faces(known_encodings, face_encoding)
        distances = face_recognition.face_distance(known_encodings, face_encoding)

        if len(distances) == 0:
            return jsonify({"status": "unauthorized"})

        best_match_index = np.argmin(distances)
        if matches[best_match_index]:
            return jsonify({"status": "matched", "name": known_names[best_match_index]})
        else:
            return jsonify({"status": "unauthorized"})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)})

if __name__ == "__main__":
    app.run(port=5002)
