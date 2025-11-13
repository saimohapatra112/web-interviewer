# AI Interviewer Web App

This is an AI-powered web application designed to automate and conduct interviews. It provides a comprehensive interview experience by integrating generative AI for questions, voice-based interaction for answers, and a robust face verification system to validate user identity. This project was developed during my software development internship at Nirmalya Labs.

## ✨ Key Features

* **AI-Driven Q&A:** Integrates the **Google Gemini API** to deliver dynamic, intelligent, and conversational interview questions.
* **Voice Interaction:** Enables a full, hands-free experience. The system asks questions via voice (using `pyttsx3`) and understands user answers through `speech_recognition`.
* **Face Verification:** Validates the user's identity by matching their live webcam feed against a pre-registered photo using **OpenCV** and the `face_recognition` library.
* **Database Integration:** Securely stores user identity data and facial encodings in a **PostgreSQL** database.
* **Real-time Timer:** Includes a countdown timer on the frontend (built with JavaScript) to manage time-constrained questions and answers.

## 🛠️ Tech Stack

* **Backend:** Python, Flask
* **Frontend:** JavaScript, HTML, CSS
* **AI & ML:** Google Gemini API, OpenCV, `face_recognition`
* **Voice:** `pyttsx3`, `speech_recognition`
* **Database:** PostgreSQL

## 📂 Related Project Component

The face verification module is also available as a standalone "AI Face Verification System". This component provides a RESTful API for integrating face verification into other systems, built with Flask, OpenCV, `face_recognition`, and PostgreSQL.

## 👤 Author

* **Sai Simranjeet Mohapatra**
* **Email:** sai.mohapatra221@gmail.com
