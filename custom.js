
let speechTimeout;
let recognition;
let resumeUploaded = false;
let jdUploaded = false;
let userCamera;
let statusMessage;
let fullscreenExitCount = 0;
const fullscreenExitLimit = 6;
let mediaRecorder;
let screenStream;
let cameraStream;
let combinedStream;
let recordedChunks = [];



// 🔼 MOVE THESE UP HERE
let unauthorizedCount = 0;
let noFaceTimer = null;
let noFaceStartTime = null;
let faceMissingWarningShown = false;
let tabSwitchCount = 0;
let tabSwitchLimit = 3;
let lastTabSwitchTime = 0;
let lastAlertTime = 0;
let lookAwayCount = 0;
let lastFaceWarning = 0;
let multipleFaceCount = 0;
let recordBtn;
const micBtn = document.getElementById('mic-btn');
    document.addEventListener('DOMContentLoaded', function() {
        const startBtn = document.getElementById('start-interview');

        function checkUploads() {
            if (resumeUploaded && jdUploaded) {
                startBtn.disabled = false;
                startBtn.style.opacity = '1';
                startBtn.style.cursor = 'pointer';
            }
        }

        // Floating mic button logic (manual toggle only, no auto listen)
        // const micBtn = document.getElementById('mic-btn');
        let micActive = false;
        if (micBtn) {
            micBtn.addEventListener('click', function() {
                micActive = !micActive;
                if (micActive) {
                    micBtn.style.background = 'linear-gradient(135deg, #f72585, #bf05ff)';
                    micBtn.innerHTML = '<i class="fas fa-microphone"></i>';
                    statusMessage.textContent = "Listening....";

                    startSpeechRecognition();
                } else {
                    micBtn.style.background = 'linear-gradient(135deg, #6a00f4, #bf05ff)';
                    micBtn.innerHTML = '<i class="fas fa-microphone-slash"></i>';
                    statusMessage.textContent = "Listening stopped";
                    videoStatus.innerHTML = '<i class="fas fa-microphone"></i><span>Ready to record</span>';
                    stopSpeechRecognition();

                }
            });
        }
            recordBtn = document.getElementById('record-btn');
            userCamera = document.getElementById("user-camera");
            // UI Elements
            const welcomeScreen = document.getElementById('welcome-screen');
            const loadingScreen = document.getElementById('loading-screen');
            const chatContainer = document.getElementById('chat-container');
            statusMessage = document.getElementById('status-message');
            const progressBar = document.getElementById('interview-progress');
            const questionProgress = document.getElementById('question-progress');
            const statusProgress = document.getElementById('status-progress');
            const videoTimer = document.getElementById('video-timer');
            const videoStatus = document.getElementById('video-status');
            const aiSpeakingIndicator = document.getElementById('ai-speaking');
            document.addEventListener('visibilitychange', handleTabSwitch);
            document.addEventListener('fullscreenchange', handleExitFullscreen);
            document.addEventListener('webkitfullscreenchange', handleExitFullscreen);
            document.addEventListener('mozfullscreenchange', handleExitFullscreen);
            document.addEventListener('msfullscreenchange', handleExitFullscreen);
            document.getElementById('upload-resume').addEventListener('click', async () => {
                await uploadResume();
                checkUploads();
            });
            document.getElementById('upload-jd').addEventListener('click', async () => {
                await uploadJobDescription();
                checkUploads();
            });

            document.getElementById("reenter-fullscreen-btn").addEventListener("click", () => {
            lockFullscreen();
            document.getElementById("fullscreen-warning").style.display = "none";
            });
            // Interview questions
        let questions = [];

        async function fetchQuestionsFromAPI() {
       try {
            const response = await fetch("http://127.0.0.1:5000/ask");
            if (!response.ok) throw new Error("Failed to fetch questions");
            questions = await response.json();
            currentQuestion = 0;
            askQuestion(currentQuestion);
        } catch (error) {
        console.error("Error loading questions:", error);
    }
}

            let currentQuestion = 0;
            let timeLeft = 0;
            let timerInterval;
            let isRecording = false;
            let isAutoProceeding = false;
            
            // Speech synthesis (AI voice)
            const synth = window.speechSynthesis;
            let voices = [];
            let aiVoice;
            let silenceStart = null;
            
            // Load voices
            function loadVoices() {
                voices = synth.getVoices();
                aiVoice = voices.find(voice => 
                voice.name.includes('Microsoft Heera') || 
                voice.name.includes('Google English') && voice.lang === 'en-IN' ||
                voice.name.includes('Samantha') // macOS voice
            );
}
            if (synth.onvoiceschanged !== undefined) {
                synth.onvoiceschanged = loadVoices;
            }
            // Initialize speech recognition
    function initSpeechRecognition() {
                const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
                if (!SpeechRecognition) {
                    statusMessage.textContent = "Speech recognition not supported in this browser. Please use Chrome or Edge.";
                    return null;
                }
                
                recognition = new SpeechRecognition();
                recognition.continuous = true;
                recognition.interimResults = true;
                recognition.lang = 'en-IN';
                
                let finalTranscript = '';
                
                recognition.onresult = function(event) {
                    let interimTranscript = '';
                    
                    for (let i = event.resultIndex; i < event.results.length; i++) {
                        const transcript = event.results[i][0].transcript;
                        if (event.results[i].isFinal) {
                            finalTranscript += transcript;
                        } else {
                            interimTranscript += transcript;
                        }
                    }
                    
                    // Update UI with interim or final results
                    const userMessages = document.querySelectorAll('.user-message');
                    const lastUserMessage = userMessages[userMessages.length - 1];
                    
                    if (lastUserMessage && !lastUserMessage.dataset.final) {
                        lastUserMessage.remove();
                    }
                    
                    if (interimTranscript) {
                        addMessage("", interimTranscript, false);
                    } 
                    if (finalTranscript) {
                        addMessage("", finalTranscript, false);
                        document.querySelector('.user-message:last-child').dataset.final = "true";
                        askNextQuestion(finalTranscript);
                        finalTranscript = '';
                    }

                     
                };
                
                recognition.onerror = function(event) {
                    console.error('Speech recognition error', event.error);
                    statusMessage.textContent = "Error in speech recognition: " + event.error;
                    videoStatus.innerHTML = '<i class="fas fa-exclamation-circle"></i><span>Error</span>';
                    
                    // Reset recording state
                    isRecording = false;
                };
                
                
                
                return recognition;
            }

           
           
            // Start camera
          
            async function startCamera() {
                try {
                    const stream =
                        await navigator.mediaDevices.getUserMedia({
                            video: {
                                width: { ideal: 640 },
                                height: { ideal: 480 },
                                facingMode: "user"
                            },
                            audio: false
                        });
            
                    userCamera.srcObject = stream;
                    userCamera.muted = true;
                    userCamera.playsInline = true;
            
                    await userCamera.play();
            
                    statusMessage.textContent = "Camera is active";
            
                    videoStatus.innerHTML =
                        '<i class="fas fa-check-circle"></i><span>Ready</span>';
            
                    console.log("Camera initialized successfully");
            
                    return true;
            
                } catch (err) {
                    console.error("Camera error:", err);
            
                    statusMessage.textContent =
                        "Could not access camera.";
            
                    return false;
                }
            }

            
            // Start interview
            startBtn.addEventListener('click', async function() {
                if (!resumeUploaded || !jdUploaded) {
                     alert("⚠️ Please upload your resume and JD before starting the interview.");
                        return;
                }
                
                document.getElementById("video-container").style.display = "block";
                startRecording();
                startBtn.disabled = true;

                welcomeScreen.style.display = 'none';
                loadingScreen.style.display = 'flex';
                

                
                initFaceDetection();
                // Load voices
                loadVoices();
                
                // Initialize recognition
                recognition = initSpeechRecognition();

                // Start camera
                const cameraReady = await startCamera();

                if (!cameraReady) {
                    alert("Camera initialization failed.");
                    interviewActive = false;
                    return;
                }
                
                await initFaceDetection();
                const faceDetectionTimer = setInterval(() => {
                   if (!interviewActive) {
                       clearInterval(faceDetectionTimer);
                       return;
                   }
               
                   captureAndSendFrame();
               
               }, 1000);

                lockFullscreen();

                setInterval(() => {
                    if (interviewActive) verifyLiveFace();
                }, 5000);

                // Simulate loading
                setTimeout(() => {
                    loadingScreen.style.display = 'none';
                    micBtn.style.display = 'block';
                    startInterviewTimer();
                    fetchQuestionsFromAPI()
                    askNextQuestion("Let's begin");
                }, 2500);
            });
            
            
            // Ask question
            function askQuestion(index) {
                if (index >= questions.length) {
                    // Interview completed
                    completeInterview();
                    return;
                }
                
                // Update progress bars
                progressBar.style.width = `${((index) / questions.length) * 100}%`;
                questionProgress.style.width = '0%';
                statusProgress.style.width = '0%';
                
                // Reset UI
                statusMessage.textContent = "Preparing question...";
                // Set question timer
                timeLeft = questions[index].duration;
                updateTimerDisplay();
                
                // Start question timer
                startQuestionTimer();
                
                // Speak the question
                speak(questions[index].question);
            }
            
            // Update timer display
            function updateTimerDisplay() {
                const minutes = Math.floor(timeLeft / 60);
                const seconds = timeLeft % 60;
                videoTimer.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            }
            
            // Start question timer
            function startQuestionTimer() {
                clearInterval(timerInterval);
                const startTime = Date.now();
                const totalDuration = questions[currentQuestion].duration * 1000;
                
                timerInterval = setInterval(() => {
                    const elapsed = Date.now() - startTime;
                    timeLeft = Math.max(0, questions[currentQuestion].duration - Math.floor(elapsed / 1000));
                    updateTimerDisplay();
                    
                    // Update progress bars
                    const progress = (elapsed / totalDuration) * 100;
                    questionProgress.style.width = `${Math.min(100, progress)}%`;
                    statusProgress.style.width = `${Math.min(100, progress)}%`;
                    
                    if (timeLeft <= 0) {
                        clearInterval(timerInterval);
                        proceedToNextQuestion();
                    }
                }, 200);
            }
            
            // Proceed to next question
            function proceedToNextQuestion() {
                isAutoProceeding = true;
                stopSpeechRecognition();
                currentQuestion++;
                
                // Show loading status between questions
                statusMessage.textContent = "Preparing next question...";
                statusProgress.style.width = '0%';
                
                setTimeout(() => {
                    isAutoProceeding = false;
                    askQuestion(currentQuestion);
                }, 1500);
            }
                      
            // Record button click handler
            recordBtn.addEventListener('click', function() {
                if (!isRecording) {
                    // Start recording
                    isRecording = true;
                    recordBtn.innerHTML = '<i class="fas fa-stop"></i>';
                    recordBtn.classList.add('record');
                    startSpeechRecognition();
                } else {
                    // Stop recording
                    stopSpeechRecognition();
                }
            });
            
            
            // Initialize
            loadingScreen.style.display = 'none';
        });  

    let resumeText = "";
    let conversation = "";

async function uploadResume() {
    const fileInput = document.getElementById('resume-input');
    const file = fileInput.files[0];

    if (!file) {
        alert("Please select a resume file.");
        return;
    }

    const formData = new FormData();
    formData.append('resume', file);

    try {
        const response = await fetch('http://localhost:5000/upload_resume', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();
        resumeText = data.resume_text || "";
        resumeUploaded = true;

        document.getElementById('resume-upload-status').innerText = "✅ Resume uploaded successfully!";
    } catch (err) {
        console.error("Resume upload failed", err);
        alert("Failed to upload resume. Please try again.");
    }
}
     
     // Optional: Call to  interview
    async function askNextQuestion(userResponse) {
     if (!interviewActive) {
        alert("Interview is over");
        console.warn("Interview time is over. Blocking further communication.");
        return;
    }

     if (userResponse.trim() !== "") {
            // addMessage("Candidate", userResponse, false);
            conversation += `\nCandidate: ${userResponse}`;
        }

        const response = await fetch('http://localhost:5000/ask', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                resume_text: resumeText,
                conversation: conversation,
                user_response: userResponse
            })
        });

    const data = await response.json();
    console.log("Gemini response:", data)
    
    if (data.question) {
        conversation += `\nCandidate: ${userResponse}\nInterviewer: ${data.question}`;
        addMessage("Interviewer: " , data.question, true);
        speak(data.question);
    } else if (data.error) {
        console.error("No question recieved", data.error);
        alert("Gemini Error: " + data.error);
    }
}
     

     
    function continueInterview() {
        const answer = document.getElementById('answer').value;
        askNextQuestion(answer);
        document.getElementById('answer').value = '';
    }

   
    function addMessage(sender, text, isAI = true) {
                 const messageDiv = document.createElement('div');
                 messageDiv.className = `message ${isAI ? 'ai-message' : 'user-message'}`;
             
                 // Avatar
                 const avatar = document.createElement('div');
                 avatar.className = `avatar ${isAI ? 'ai-avatar' : 'user-avatar'}`;
                 avatar.textContent = isAI ? '🤖' : 'C'; 

                // Message content container
                 const contentDiv = document.createElement('div');
                 contentDiv.className = 'message-content';
             
                 // Sender name (optional)
                 const senderDiv = document.createElement('div');
                 senderDiv.className = 'message-sender';
                 senderDiv.textContent = sender || (isAI ? "Nirmalya AI" : "You");
             
                 // Actual text
                 const textDiv = document.createElement('div');
                 textDiv.className = 'message-text';
                 textDiv.textContent = text;
             
                 // Assemble the message content
                 contentDiv.appendChild(senderDiv);
                 contentDiv.appendChild(textDiv);
             
                 // Order avatar + content depending on sender
                 if (isAI) {
                     messageDiv.appendChild(avatar);
                     messageDiv.appendChild(contentDiv);
                 } else {
                     messageDiv.appendChild(contentDiv);
                     messageDiv.appendChild(avatar);
                 }
                 const chatContainer = document.getElementById('chat-container');
                 chatContainer.appendChild(messageDiv);
                 chatContainer.scrollTop = chatContainer.scrollHeight;
                           } 



    // Speak text with AI voice
    const synth = window.speechSynthesis;
    let voices = [];
    let aiVoice;
    
    function speak(text) {
    const micBtn = document.getElementById('mic-btn');
    if (synth.speaking) {
        synth.cancel();
    }

    const utterance = new SpeechSynthesisUtterance(text);

    // Pick Indian/UK English voice if available
    if (aiVoice) {
        utterance.voice = aiVoice;
        utterance.rate = 0.95;
        utterance.pitch = 0.9;
    }

    // Show AI speaking status and disable mic
    micBtn.disabled = true;
    micBtn.style.opacity = '0.5';
    micBtn.style.cursor = 'not-allowed';
    aiSpeakingIndicator.style.display = 'flex';
    videoStatus.innerHTML = '<i class="fas fa-robot"></i><span>AI is speaking</span>';

    utterance.onend = function () {
        // Hide speaking status and enable mic
        micBtn.disabled = false;
        micBtn.style.opacity = '1';
        micBtn.style.cursor = 'pointer';
        aiSpeakingIndicator.style.display = 'none';

        if (!isAutoProceeding) {
            videoStatus.innerHTML = '<i class="fas fa-microphone"></i><span>Ready to record</span>';
        }
    };

    synth.speak(utterance);
} 

    const aiSpeakingIndicator = document.getElementById('ai-speaking');
    const videoStatus = document.getElementById('video-status');

let interviewTimer;
let totalTimeLeft = 30*60;
let interviewActive = true; 

function startInterviewTimer() { 
    const timerDisplay = document.getElementById('video-timer');

    interviewTimer = setInterval(() => {
        if (totalTimeLeft <= 0) {
            alert("⏰ Interview time is over.");

            document.getElementById('answer').disabled = true;
            clearInterval(interviewTimer);
            interviewActive = false;

            stopSpeechRecognition();
            
            completeInterview(); 

            return;
        }

        const minutes = Math.floor(totalTimeLeft / 60);
        const seconds = totalTimeLeft % 60;
        timerDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

        totalTimeLeft--;
    }, 1000);
}

function stopSpeechRecognition() {
    micBtn.disabled = true;
    micBtn.style.opacity = '0.5';
    micBtn.style.cursor = 'not-allowed';
    if (recognition) {
        recognition.stop();
        isRecording = false;
        clearTimeout(speechTimeout);
    }
}
let isAutoProceeding = false;

 let faceMesh;
let faceCamera;


async function initFaceDetection() {

    faceMesh = new FaceMesh({
        locateFile: (file) =>
            `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`
    });

    faceMesh.setOptions({
        maxNumFaces: 2,
        refineLandmarks: true,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5
    });

    faceMesh.onResults(onFaceResults);

    async function processFrame() {

        if (!interviewActive) return;

        try {
            if (userCamera.readyState >= 2) {
                await faceMesh.send({
                    image: userCamera
                });
            }
        } catch (error) {
            console.error("FaceMesh error:", error);
        }

        if (interviewActive) {
            requestAnimationFrame(processFrame);
        }
    }

    requestAnimationFrame(processFrame);

    console.log("Real-time face tracking started");
}



function onFaceResults(results) {

    if (!interviewActive) return;

    const faces = results.multiFaceLandmarks || [];
    const numberOfFaces = faces.length;
    const now = Date.now();

    const cameraWarning =
        document.getElementById("camera-warning");

    // --- No Face Detection ---
    if (numberOfFaces === 0) {

        overlayCtx.clearRect(
            0,
            0,
            overlayCanvas.width,
            overlayCanvas.height
        );

        console.log("No face detected");

        return;
    }

    // --- Multiple Person Detection ---
    if (numberOfFaces > 1) {

        if (now - lastFaceWarning > 4000) {

            multipleFaceCount++;
            lastFaceWarning = now;

            console.warn(
                "Multiple faces detected:",
                multipleFaceCount
            );

            if (multipleFaceCount >= 10) {

                alert(
                    "Interview terminated due to repeated presence of multiple people."
                );

                interviewActive = false;
                clearInterval(interviewTimer);
                stopSpeechRecognition();
                completeInterview();

                if (faceCamera) faceCamera.stop();

                return;
            }
        }
    }

    // --- Get Facial Landmarks ---
    const landmarks = faces[0];

    highlightFaceBox(landmarks);

    const nose = landmarks[1];
    const leftEye = landmarks[33];
    const rightEye = landmarks[263];

    // --- Calculate Eye Center ---
    const eyeCenterX =
        (leftEye.x + rightEye.x) / 2;

    // --- Calculate Eye Distance ---
    const eyeDistance = Math.hypot(
        rightEye.x - leftEye.x,
        rightEye.y - leftEye.y
    );

    if (eyeDistance < 0.001) return;

    // --- Normalized Head Movement ---
    const noseCenterOffset =
        (nose.x - eyeCenterX) / eyeDistance;

    const threshold = 0.25;

    const isLookingAway =
        Math.abs(noseCenterOffset) > threshold;

    // --- Real-time Debugging ---
    console.log(
        "Faces:", numberOfFaces,
        "| Head offset:", noseCenterOffset.toFixed(4),
        "| Looking away:", isLookingAway
    );

    // --- Look Away Detection ---
    if (isLookingAway &&
        now - lastAlertTime > 4000) {

        lookAwayCount++;
        lastAlertTime = now;

        if (cameraWarning) {

            cameraWarning.style.display = "block";

            setTimeout(() => {
                cameraWarning.style.display = "none";
            }, 3000);
        }

        console.warn(
            "Looked away:", lookAwayCount
        );

        // --- Terminate Interview ---
        if (lookAwayCount > 20) {

            alert(
                "You have reached the limit. Interview will be terminated."
            );

            interviewActive = false;

            clearInterval(interviewTimer);

            stopSpeechRecognition();

            completeInterview();

            if (faceCamera) faceCamera.stop();

            return;
        }
    }
}

    // Complete interview
            function completeInterview() {
                stopRecording();
                stopSpeechRecognition(); 
                addMessage("Interviewer:", "Thank you for completing the interview . Your responses have been recorded and will be reviewed by our team. We'll get back to you soon!", true);
                statusMessage.textContent = "Interview completed successfully";
                videoTimer.style.display = 'none';
                recordBtn.style.display = 'none';
                progressBar.style.width = '100%';
                questionProgress.style.width = '100%';
                statusProgress.style.width = '100%';
                videoStatus.innerHTML = '<i class="fas fa-check-circle"></i><span>Interview completed</span>';
                startBtn.disabled = true;
                document.getElementById("answer").disabled = true;
                
                // Stop camera
                if (userCamera.srcObject) {
                    userCamera.srcObject.getTracks().forEach(track => track.stop());
                }
            }



    // Initialize overlay canvas
    const overlayCanvas = document.getElementById('face-overlay');
    const overlayCtx = overlayCanvas.getContext('2d');

    userCamera.addEventListener('loadeddata', () => {
        overlayCanvas.width = userCamera.videoWidth;
        overlayCanvas.height = userCamera.videoHeight;
    });



    const importantPoints = [
  landmarks[1],   // Nose tip (center)
  landmarks[33],  // Left eye
  landmarks[263], // Right eye
  landmarks[13],  // Mouth center
  landmarks[168], // Forehead between eyes
];
    function highlightFaceBox(landmarks) {
    overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);

    const importantPoints = [
        landmarks[1], landmarks[33], landmarks[263],
        landmarks[13], landmarks[168]
    ];

    const xs = importantPoints.map(pt => pt.x);
    const ys = importantPoints.map(pt => pt.y);

    let minX = Math.min(...xs) * overlayCanvas.width;
    let maxX = Math.max(...xs) * overlayCanvas.width;
    let minY = Math.min(...ys) * overlayCanvas.height;
    let maxY = Math.max(...ys) * overlayCanvas.height;

    const paddingX = (maxX - minX) * 0.9;  // More padding to cover full face comfortably
    const paddingY = (maxY - minY) * 2.0;  // Vertical padding

    minX = Math.max(0, minX - paddingX);
    maxX = Math.min(overlayCanvas.width, maxX + paddingX);
    minY = Math.max(0, minY - paddingY);
    maxY = Math.min(overlayCanvas.height, maxY + paddingY);

    overlayCtx.strokeStyle = 'lightblue';
    overlayCtx.lineWidth = 2;
    overlayCtx.strokeRect(minX, minY, maxX - minX, maxY - minY);
}



async function captureAndSendFrame() {
    if (!userCamera || !userCamera.videoWidth) {
    console.warn("userCamera not ready yet");
    return;
}
    const canvas = document.createElement('canvas');
    canvas.width = userCamera.videoWidth;
    canvas.height = userCamera.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(userCamera, 0, 0, canvas.width, canvas.height);

    const dataURL = canvas.toDataURL('image/jpeg');
    const base64Frame = dataURL.split(',')[1];

    try {
        const response = await fetch('http://localhost:5001/analyze_frame', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ frame: base64Frame })
    });
        if (!response.ok) {
            console.error("Backend error: ", response.status);
            return;
        }

        const data = await response.json();
        handleFaceDetectionResult(data);
    } catch (err) {
        console.error("Error during fetch:", err);
    }
}


function handleFaceDetectionResult(data) {
    if (!interviewActive) return;

    console.log("Face detection results:", data);

    const now = Date.now();

    // 🟡 Handle no face detected (privacy shutter)
    if (data.faces === 0) {
        if (!noFaceStartTime) {
            noFaceStartTime = now;

            // Show warning banner
            if (!faceMissingWarningShown) {
                const noFaceWarning = document.getElementById("no-face-warning");
                noFaceWarning.style.display = "block";
                noFaceWarning.textContent = "⚠️ No face detected. Please open your webcam or remove shutter. Interview will terminate in 1 minute.";
                faceMissingWarningShown = true;
            }

            // Start 60-second timer to terminate
            noFaceTimer = setTimeout(() => {
                alert("❌ Interview terminated. No face detected for over 1 minute.");
                interviewActive = false;
                stopSpeechRecognition();
                clearInterval(interviewTimer);
                completeInterview();
                if (faceCamera) faceCamera.stop();
            }, 60000);
        }
    } 
    else {
        // ✅ Face reappeared — clear no-face timer
        if (noFaceTimer) clearTimeout(noFaceTimer);
        noFaceStartTime = null;

        const noFaceWarning = document.getElementById("no-face-warning");
        noFaceWarning.style.display = "none";
        faceMissingWarningShown = false;
    }

    // 🔴 Handle multiple faces
    if (data.faces > 1) {
        if (now - lastFaceWarning > 4000) {
            multipleFaceCount++;
            lastFaceWarning = now;

            const faceWarning = document.getElementById("face-warning");
            const remaining = 5 - multipleFaceCount;

            faceWarning.textContent = `⚠️ Multiple faces detected! Only you should be in the frame.`;
            faceWarning.style.display = "block";

            setTimeout(() => {
                faceWarning.style.display = "none";
            }, 3000);

            console.warn(`⚠️ Multiple faces detected `);

            if (multipleFaceCount >= 5) {
                alert("❌ Interview terminated due to multiple people present.");
                interviewActive = false;
                clearInterval(interviewTimer);
                stopSpeechRecognition();
                completeInterview();
                if (faceCamera) faceCamera.stop();
            }
        }
    }
}

// Call this after camera starts
setInterval(captureAndSendFrame, 5000);

// Start Recording
async function startRecording() {
    // Get screen stream
    screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: { mediaSource: "screen" },
        audio: true
    });

    // Get camera stream
    cameraStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
    });

    // Combine both streams (screen + camera)
    const audioTracks = [
        ...screenStream.getAudioTracks(),
        ...cameraStream.getAudioTracks()
    ];

    const videoTracks = [
        ...screenStream.getVideoTracks(),
        ...cameraStream.getVideoTracks()
    ];

    const combinedTracks = [...videoTracks, ...audioTracks];

    combinedStream = new MediaStream(combinedTracks);

    mediaRecorder = new MediaRecorder(combinedStream, {
        mimeType: 'video/webm;codecs=vp9'
    });

    mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
            recordedChunks.push(e.data);
        }
    };

    mediaRecorder.start();
    console.log("Recording started");
}

function stopRecording() {
     if (!mediaRecorder) {
        console.warn("MediaRecorder not initialized.");
        return;
    }
    if (mediaRecorder && mediaRecorder.state === "recording") {
        mediaRecorder.onstop = () => {
            const blob = new Blob(recordedChunks, { type: 'video/webm' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'interview_recording.webm';
            a.click();
            URL.revokeObjectURL(url);
            recordedChunks = [];

            // Stop all tracks from recording
            if (screenStream) {
                screenStream.getTracks().forEach(track => track.stop());
            }
            if (cameraStream) {
                cameraStream.getTracks().forEach(track => track.stop());
            }
        };
        mediaRecorder.stop();
        console.log("Recording stopped");
    }
}

    let jobDescriptionText = "";

    async function uploadJobDescription() {
       const fileInput = document.getElementById('job-description-input');
    const file = fileInput.files[0];

    if (!file) {
        alert("Please select a JD file.");
        return;
    }

    const formData = new FormData();
    formData.append('job_description', file);

    try {
        const response = await fetch('http://localhost:5000/upload_job_description', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();
        console.log("JD upload response:", data);

        if (data.job_description_text) {
            jdText = data.job_description_text;
            jdUploaded = true;
            document.getElementById('jd-upload-status').innerText = "✅ JD uploaded successfully!";
        } else {
            throw new Error(data.error || "No JD text in response");
        }
    } catch (err) {
        console.error("JD upload failed:", err);
        document.getElementById('jd-upload-status').innerText = "❌ JD upload failed!";
        alert("Failed to upload job description. See console for error.");
    }
}

    async function verifyLiveFace() {
    if (!interviewActive) return;

    const canvas = document.createElement('canvas');
    canvas.width = userCamera.videoWidth;
    canvas.height = userCamera.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(userCamera, 0, 0, canvas.width, canvas.height);

    const dataURL = canvas.toDataURL('image/jpeg');
    const base64Frame = dataURL.split(',')[1];

    try {
        const response = await fetch('http://localhost:5002/verify_live_face', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ frame: base64Frame })
        });

        const result = await response.json();
        const warningBox = document.getElementById("auth-face-warning");

        if (result.status === 'unauthorized') {
            unauthorizedCount++;
            console.warn(`⚠️ Unauthorized face detected (${unauthorizedCount})`);

              // Show warning
            warningBox.innerHTML = `⚠️ Face not recognized). Please stay in front of the camera.`;
            warningBox.style.display = 'block';
            setTimeout(() => {
                warningBox.style.display = 'none';
            }, 3000);

            if (unauthorizedCount >=7){
            alert("❌ Face not recognized. Interview will now terminate.");
            interviewActive = false;
            clearInterval(interviewTimer);
            stopSpeechRecognition();
            completeInterview();
            if (faceCamera) faceCamera.stop();
            }
        }
        else {
            // Face recognized – reset count and hide warning
            unauthorizedCount = 0;
            warningBox.style.display = 'none';
        }

    } catch (err) {
        console.error("Face verification error:", err);
    }
}
document.addEventListener('DOMContentLoaded', () => {
    if (Notification.permission !== "granted") {
        Notification.requestPermission().then(permission => {
            console.log("Notification permission:", permission);
        });
    }
});

document.addEventListener('visibilitychange', () => {
    if (document.hidden && interviewActive) {
        document.body.style.filter = "blur(10px)";
        const now = Date.now();

        if (now - lastTabSwitchTime > 2000) {
            tabSwitchCount++;
            lastTabSwitchTime = now;

            // ✅ Show Windows notification
            if (Notification.permission === "granted") {
                new Notification("⚠️ AI Interview Alert", {
                    body: `You switched tabs (${tabSwitchCount}/${tabSwitchLimit}).`,
                    icon: "https://cdn-icons-png.flaticon.com/512/1828/1828843.png"
                });
            }

            alert(`⚠️ You switched tabs. Please stay focused.`);

            if (tabSwitchCount >= tabSwitchLimit) {
                alert("❌ Too many tab switches. Interview terminated.");
                completeInterview();
                interviewActive = false;
                stopSpeechRecognition();
                clearInterval(interviewTimer);
                if (faceCamera) faceCamera.stop();
            }
        }
    } else {
        setTimeout(() => {
            document.body.style.filter = "none";
        }, 300);
    }
});



// Request fullscreen
function lockFullscreen() {
    const el = document.documentElement;
    if (el.requestFullscreen) {
        el.requestFullscreen().catch(err => {
            console.warn("Fullscreen failed:", err);
        });
    } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
    } else if (el.msRequestFullscreen) {
        el.msRequestFullscreen();
    } else if (el.mozRequestFullScreen) {
        el.mozRequestFullScreen();
    }
}

// Detect fullscreen exit (all browser variants)
function isNotFullscreen() {
    return !document.fullscreenElement &&
           !document.webkitFullscreenElement &&
           !document.mozFullScreenElement &&
           !document.msFullscreenElement;
}

// Handle fullscreen exit
function handleExitFullscreen() {
    if (isNotFullscreen() && interviewActive) {
        fullscreenExitCount++;
        if (fullscreenExitCount < fullscreenExitLimit) {
            alert("⚠️ You exited fullscreen. Please stay in fullscreen mode during the interview, otherwise it will be terminated automatically.");

           
            // Show retry button (let user click it)
            const fullscreenWarning = document.getElementById("fullscreen-warning");
            fullscreenWarning.style.display = "block";
            return;
        }

        alert("❌ Interview terminated for leaving fullscreen.");
        completeInterview();

        interviewActive = false;
        stopSpeechRecognition();
        clearInterval(interviewTimer);
        if (typeof faceCamera !== "undefined" && faceCamera) faceCamera.stop();
    }
}

// Start speech recognition
function startSpeechRecognition() {
       if (recognition) {
          try {
                recognition.start(); 
                statusMessage.textContent = "Listening to your answer...";
                videoStatus.innerHTML = '<i class="fas fa-circle" style="color: #f72585;"></i><span>Recording</span>';
            } catch (e) {
                alert("Recognition start error: " + e);
                statusMessage.textContent = "Error microphone. Please refresh the page.";
                videoStatus.innerHTML = '<i class="fas fa-exclamation-circle"></i><span>Error</span>';
                    }
                }
            }
            
            // Stop speech recognition
            function stopSpeechRecognition() {
                 if (recognition) {
                     recognition.stop();
                     isRecording = false;
                    //  recordBtn.innerHTML = '<i class="fas fa-microphone"></i>';
                     if (recordBtn) {
                        recordBtn.classList.remove('record');
                     }
                     if (videoStatus) {
                        videoStatus.innerHTML = '<i class="fas fa-check-circle"></i><span>Answer recorded</span>';
                     }
                     clearTimeout(speechTimeout); // avoid duplicate calls
                 }
            }

function handleTabSwitch() {
    if (document.hidden && interviewActive) {
        document.body.style.filter = "blur(10px)";
        const now = Date.now();

        if (now - lastTabSwitchTime > 2000) {
            tabSwitchCount++;
            lastTabSwitchTime = now;

            if (Notification.permission === "granted") {
                new Notification("⚠️ AI Interview Alert", {
                    body: `You switched tabs (${tabSwitchCount}/${tabSwitchLimit}).`,
                    icon: "https://cdn-icons-png.flaticon.com/512/1828/1828843.png"
                });
            }

            alert(`⚠️ You switched tabs ${tabSwitchCount}/${tabSwitchLimit}. Please stay focused.`);

            if (tabSwitchCount >= tabSwitchLimit) {
                alert("❌ Too many tab switches. Interview terminated.");
                interviewActive = false;
                stopSpeechRecognition();
                clearInterval(interviewTimer);
                completeInterview();
                stopRecording();
                if (faceCamera) faceCamera.stop();
            }
        }
    } else {
        setTimeout(() => {
            document.body.style.filter = "none";
        }, 300);
    }
}


document.addEventListener('fullscreenchange', handleExitFullscreen);
document.addEventListener('webkitfullscreenchange', handleExitFullscreen);
document.addEventListener('mozfullscreenchange', handleExitFullscreen);
document.addEventListener('msfullscreenchange', handleExitFullscreen);