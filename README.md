# AI Interviewer Web App

[cite_start]This is an AI-powered web application designed to automate and conduct interviews. [cite: 32] [cite_start]It provides a comprehensive interview experience by integrating generative AI for questions, voice-based interaction for answers, and a robust face verification system to validate user identity. [cite: 32, 33] [cite_start]This project was developed during my software development internship at Nirmalya Labs. [cite: 31]

## ✨ Key Features

* [cite_start]**AI-Driven Q&A:** Integrates the **Google Gemini API** to deliver dynamic, intelligent, and conversational interview questions. [cite: 32]
* **Voice Interaction:** Enables a full, hands-free experience. [cite_start]The system asks questions via voice (using `pyttsx3`) [cite: 34] [cite_start]and understands user answers through `speech_recognition`. [cite: 35]
* [cite_start]**Face Verification:** Validates the user's identity by matching their live webcam feed against a pre-registered photo using **OpenCV** and the `face_recognition` library. [cite: 33]
* [cite_start]**Database Integration:** Securely stores user identity data and facial encodings in a **PostgreSQL** database. [cite: 33]
* [cite_start]**Real-time Timer:** Includes a countdown timer on the frontend (built with JavaScript) to manage time-constrained questions and answers. [cite: 34, 35]

## 🛠️ Tech Stack

* [cite_start]**Backend:** Python [cite: 21][cite_start], Flask [cite: 22]
* [cite_start]**Frontend:** JavaScript [cite: 21][cite_start], HTML [cite: 22][cite_start], CSS [cite: 22]
* [cite_start]**AI & ML:** Google Gemini API [cite: 32][cite_start], OpenCV [cite: 33][cite_start], `face_recognition` [cite: 33]
* [cite_start]**Voice:** `pyttsx3` [cite: 34][cite_start], `speech_recognition` [cite: 35]
* [cite_start]**Database:** PostgreSQL [cite: 33]

## 📂 Related Project Component

[cite_start]The face verification module [cite: 33] [cite_start]is also available as a standalone "AI Face Verification System"[cite: 42]. [cite_start]This component provides a RESTful API [cite: 47] [cite_start]for integrating face verification into other systems [cite: 47][cite_start], built with Flask, OpenCV, `face_recognition`, and PostgreSQL[cite: 43].

## 👤 Author

* **Sai Simranjeet Mohapatra**
* [cite_start]**Email:** sai.mohapatra221@gmail.com [cite: 3]
