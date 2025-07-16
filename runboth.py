import threading
from app import app as interview_app
from face import app as face_app
from verify_liveface import app as verify_app

def run_interview():
    interview_app.run()

def run_face():
    face_app.run(port=5001)

def run_verify():
    verify_app.run(port=5002)

t1 = threading.Thread(target=run_interview)
t2 = threading.Thread(target=run_face)
t3 = threading.Thread(target=run_verify) 

t1.start()
t2.start()
t3.start()
