from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import fitz  # PyMuPDF
import docx
import cohere

app = Flask(__name__)
CORS(app)

# Initialize Cohere client
co = cohere.Client("DAkQAaMlboOSdaZbc4fLpkGtIOX5jvp4Q9awuygs")  # Replace with your actual API key

# Global variables to store uploaded texts
uploaded_resume_text = ""
uploaded_job_description_text = ""

@app.route("/upload_resume", methods=["POST"])
def upload_resume():
    global uploaded_resume_text
    file = request.files['resume']
    ext = file.filename.lower().split('.')[-1]
    text = ""

    if ext == "pdf":
        doc = fitz.open(stream=file.read(), filetype="pdf")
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


@app.route('/upload_job_description', methods=['POST'])
def upload_job_description():
    global uploaded_job_description_text
    file = request.files['job_description']
    if file.filename.endswith('.pdf'):
        doc = fitz.open(stream=file.read(), filetype="pdf")
        jd_text = "\n".join(page.get_text() for page in doc)
    else:
        jd_text = file.read().decode('utf-8')

    uploaded_job_description_text = jd_text
    return jsonify({'job_description_text': jd_text})


@app.route("/ask", methods=["POST"])
def ask():
    global uploaded_resume_text, uploaded_job_description_text
    data = request.json
    conversation = data.get("conversation", "")
    user_response = data.get("user_response", "")

    full_history = f"{conversation}\nCandidate: {user_response}"

    prompt = f"""
You are an AI Interviewer. Conduct a technical interview based on the following:

Job Description:
{uploaded_job_description_text}

Candidate Resume:
{uploaded_resume_text}

Conversation so far:
{full_history}

Now, ask the next best interview question that evaluates the candidate based on the job description. Focus especially on skill gaps or missing areas in the resume. Don't repeat previous questions.

also try to avoid symbols like *  /  # () and asterrisk etc just ask the question in a simple way without any symbols.

No need to write Question: or anything, just provide the question text directly.
"""

    try:
        response = co.chat(message=prompt)
        return jsonify({"question": response.text.strip()})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    app.run(debug=True)
