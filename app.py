
from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import pymupdf
import docx
from google import genai
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app)

client = genai.Client(
    api_key=os.getenv("GEMINI_API_KEY")
)


# Global variables to store uploaded texts
uploaded_resume_text = ""
uploaded_job_description_text = ""

# Upload Resume
@app.route("/upload_resume", methods=["POST"])
def upload_resume():
    global uploaded_resume_text
    file = request.files['resume']
    ext = file.filename.lower().split('.')[-1]
    text = ""

    if ext == "pdf":
        doc = pymupdf.open(stream=file.read(), filetype="pdf")
        text = "\n".join(page.get_text() for page in doc)
    elif ext == "docx":
        doc = docx.Document(file)
        text = "\n".join(p.text for p in doc.paragraphs)
    elif ext == "txt":
        text = file.read().decode('utf-8')
    else:
        return jsonify({"error": "Unsupported file format"}), 400

    uploaded_resume_text = text
    return jsonify({"resume_text": text})


# Upload Job Description
@app.route('/upload_job_description', methods=['POST'])
def upload_job_description():
    global uploaded_job_description_text
    file = request.files['job_description']
    if file.filename.endswith('.pdf'):
        doc = pymupdf.open(stream=file.read(), filetype="pdf")
        jd_text = "\n".join(page.get_text() for page in doc)
    else:
        jd_text = file.read().decode('utf-8')

    uploaded_job_description_text = jd_text
    return jsonify({'job_description_text': jd_text})


# Interview Logic
@app.route("/ask", methods=["POST"])
def ask():
    global uploaded_resume_text, uploaded_job_description_text
    data = request.json
    conversation = data.get("conversation", "")
    user_response = data.get("user_response", "")

    full_history = f"{conversation}\nCandidate: {user_response}"

    prompt = f"""
You are AI Interviewer. Conduct an interview based on the following details.

Job Description:
{uploaded_job_description_text}

Candidate Resume:
{uploaded_resume_text}

Conversation so far:
{full_history}

Ask the next relevant interview question that tests the candidate’s skills matching the job description.

You are running on a web server, behave like an interviewer and ask the next question in a conversational manner. 

No need to write Question: or anything, just provide the question text directly.
"""


    try:
        result = client.models.generate_content(
            model=os.getenv(
                "GEMINI_MODEL", "gemini-2.5-flash"
            ),
            contents=prompt
        )

        return jsonify({
            "question": result.text.strip()
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500



if __name__ == "__main__":
    app.run(debug=True)
