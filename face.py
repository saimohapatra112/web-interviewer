import cv2
import mediapipe as mp
from flask import Flask, request, jsonify, make_response
import numpy as np
import base64
from flask_cors import CORS
import face_recognition

app = Flask(__name__)
CORS(app)
mp_face_mesh = mp.solutions.face_mesh

@app.route('/analyze_frame', methods=['POST', 'OPTIONS'])
def analyze_frame():
    if request.method == 'OPTIONS':
        # CORS preflight response
        response = make_response()
        response.headers.add("Access-Control-Allow-Origin", "*")
        response.headers.add("Access-Control-Allow-Headers", "Content-Type")
        response.headers.add("Access-Control-Allow-Methods", "POST, OPTIONS")
        return response
    data = request.json
    img_data = data.get('frame')
    
    # Decode base64 frame
    nparr = np.frombuffer(base64.b64decode(img_data), np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    results = {}
    
    with mp_face_mesh.FaceMesh(
        static_image_mode=True,
        max_num_faces=5,
        refine_landmarks=True,
        min_detection_confidence=0.5) as face_mesh:

        rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        results_face = face_mesh.process(rgb)

        if results_face.multi_face_landmarks:
            num_faces = len(results_face.multi_face_landmarks)
            results['faces'] = num_faces

            if num_faces > 1:
                results['multiple_faces'] = True
            else:
                results['multiple_faces'] = False

        else:
            results['faces'] = 0
            results['multiple_faces'] = False

    return jsonify(results)


if __name__ == '__main__':
    app.run(debug=True, port = 5001)
