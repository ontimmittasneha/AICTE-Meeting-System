import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import "./MeetingRoom.css";


const SOCKET_URL = "https://aicte-meeting-system.onrender.com";
const API_URL = "https://aicte-meeting-system.onrender.com";


const REACTIONS = ["👍", "❤️", "👏", "😂", "🎉", "😮"];

function MeetingRoom() {
  // =====================================================
  // MEETING
  // =====================================================

  const [meeting, setMeeting] = useState(null);

  // =====================================================
  // MEDIA
  // =====================================================

  const [micOn, setMicOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(true);
  const [mediaError, setMediaError] = useState("");

  // =====================================================
  // PARTICIPANTS
  // =====================================================

  const [participants, setParticipants] = useState([]);
  const [participantsOpen, setParticipantsOpen] =
    useState(false);
  const [participantNames, setParticipantNames] = useState({});

  // =====================================================
  // ATTENDANCE
  // =====================================================

  const [attendance, setAttendance] = useState([]);


  // =====================================================
  // CHAT
  // =====================================================

  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [chatMessage, setChatMessage] = useState("");

  // =====================================================
  // SCREEN SHARING
  // =====================================================

  const [screenSharing, setScreenSharing] = useState(false);

  // =====================================================
  // RECORDING
  // =====================================================

  const [recording, setRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);

  // =====================================================
  // REACTIONS
  // =====================================================

  const [reactionPickerOpen, setReactionPickerOpen] =
    useState(false);

  const [liveReactions, setLiveReactions] = useState([]);

  // =====================================================
  // FILE SHARING
  // =====================================================

  const [filesOpen, setFilesOpen] = useState(false);
  const [sharedFiles, setSharedFiles] = useState([]);
  const [uploadingFile, setUploadingFile] = useState(false);

  // =====================================================
  // WHITEBOARD
  // =====================================================

  const [whiteboardOpen, setWhiteboardOpen] =
    useState(false);

  // =====================================================
  // AI SUMMARY
  // =====================================================

  const [aiSummaryOpen, setAiSummaryOpen] =
    useState(false);

  const [aiSummaryLoading, setAiSummaryLoading] =
    useState(false);

  const [aiSummaryData, setAiSummaryData] =
    useState(null);

  const [aiSummaryMessage, setAiSummaryMessage] =
    useState("");

  // =====================================================
  // SPEECH TO TEXT
  // =====================================================

  const [transcribing, setTranscribing] =
    useState(false);

  const [speechSupported, setSpeechSupported] =
    useState(true);

  const [transcript, setTranscript] =
    useState("");

  const [interimTranscript, setInterimTranscript] =
    useState("");

  const [speechError, setSpeechError] =
    useState("");

  // =====================================================
  // LIVE QUIZ / POLL
  // =====================================================

  const [livePanelOpen, setLivePanelOpen] = useState(false);
  const [quizQuestion, setQuizQuestion] = useState("");
  const [quizOptions, setQuizOptions] = useState(["", "", "", ""]);
  const [quizCorrectIndex, setQuizCorrectIndex] = useState(0);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [quizAnswer, setQuizAnswer] = useState(null);
  const [quizResults, setQuizResults] = useState([]);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState(["", "", "", ""]);
  const [activePoll, setActivePoll] = useState(null);
  const [pollVote, setPollVote] = useState(null);
  const [pollResults, setPollResults] = useState([]);
  const [liveMessage, setLiveMessage] = useState("");

  // =====================================================
  // GENERAL REFS
  // =====================================================

  const localVideoRef = useRef(null);

  const localStreamRef = useRef(null);

  const screenStreamRef = useRef(null);

  const socketRef = useRef(null);

  const peerConnectionsRef = useRef({});

  const remoteVideosRef = useRef({});

  // Stores remote streams until React has rendered the matching <video>.
  const pendingRemoteStreamsRef = useRef({});

  // Stores ICE candidates that arrive before the remote description is ready.
  const pendingIceCandidatesRef = useRef({});

  // Prevent React StrictMode from creating duplicate camera/socket sessions.
  const cameraSessionRef = useRef(0);

  const chatMessagesRef = useRef(null);

  const meetingIdRef = useRef(null);

  const mediaRecorderRef = useRef(null);

  const recordingChunksRef = useRef([]);

  const recordingIntervalRef = useRef(null);

  const reactionCounterRef = useRef(0);

  const fileInputRef = useRef(null);

  // =====================================================
  // WHITEBOARD REFS
  // =====================================================

  const whiteboardCanvasRef = useRef(null);

  const whiteboardDrawingRef = useRef({
    drawing: false,
    lastX: 0,
    lastY: 0
  });

  const whiteboardChannelsRef = useRef({});

  const whiteboardHistoryRef = useRef([]);

  // =====================================================
  // SPEECH RECOGNITION REFS
  // =====================================================

  const speechRecognitionRef = useRef(null);

  const transcriptionShouldRunRef =
    useRef(false);

  const speechRestartTimeoutRef =
    useRef(null);

  const transcriptRef = useRef("");

  // =====================================================
  // CHECK SPEECH SUPPORT
  // =====================================================

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechSupported(false);
    } else {
      setSpeechSupported(true);
    }
  }, []);

  // =====================================================
  // CURRENT USER
  // =====================================================

  const getCurrentUser = () => {
    try {
      const storedUser =
        localStorage.getItem("user");

      if (!storedUser) {
        return {
          id: null,
          name: "Participant",
          email: ""
        };
      }

      return JSON.parse(storedUser);

    } catch (error) {
      console.error(
        "User data error:",
        error
      );

      return {
        id: null,
        name: "Participant",
        email: ""
      };
    }
  };

  // =====================================================
  // GET MEETING ID
  // =====================================================

  useEffect(() => {
    const params =
      new URLSearchParams(
        window.location.search
      );

    const meetingId =
      params.get("meetingId");

    meetingIdRef.current =
      meetingId;

    const storedMeeting =
      localStorage.getItem(
        "currentMeeting"
      );

    if (storedMeeting) {
      try {
        const parsedMeeting =
          JSON.parse(storedMeeting);

        setMeeting(parsedMeeting);

      } catch (error) {
        console.error(
          "Meeting data error:",
          error
        );
      }
    } else if (meetingId) {
      setMeeting({
        meeting_id: meetingId,
        title: "AICTE Online Meeting"
      });
    }
  }, []);

  // =====================================================
  // LOAD MEETING DETAILS
  // =====================================================

  useEffect(() => {
    const loadMeeting = async () => {
      const meetingId =
        meetingIdRef.current;

      if (!meetingId) {
        return;
      }

      try {
        const response =
          await fetch(
            `${API_URL}/api/meetings/id/${meetingId}`
          );

        const data =
          await response.json();

        if (
          response.ok &&
          data.success &&
          data.meeting
        ) {
          setMeeting(data.meeting);

          localStorage.setItem(
            "currentMeeting",
            JSON.stringify(
              data.meeting
            )
          );
        }

      } catch (error) {
        console.error(
          "Meeting details error:",
          error
        );
      }
    };

    loadMeeting();
  }, []);

  // =====================================================
  // START CAMERA
  // =====================================================

  useEffect(() => {
    const sessionId = ++cameraSessionRef.current;

    startCamera(sessionId);

    return () => {
      cameraSessionRef.current += 1;
      stopTranscription();

      stopRecording();

      stopScreenShare();

      stopCamera();

      Object.values(
        peerConnectionsRef.current
      ).forEach((pc) => {
        try {
          pc.close();
        } catch (error) {
          console.error(error);
        }
      });

      Object.values(
        whiteboardChannelsRef.current
      ).forEach((channel) => {
        try {
          channel.close();
        } catch (error) {
          console.error(error);
        }
      });

      peerConnectionsRef.current = {};

      whiteboardChannelsRef.current = {};

      pendingRemoteStreamsRef.current = {};

      pendingIceCandidatesRef.current = {};

      if (socketRef.current) {
        socketRef.current.disconnect();

        socketRef.current = null;
      }

      if (recordingIntervalRef.current) {
        clearInterval(
          recordingIntervalRef.current
        );

        recordingIntervalRef.current =
          null;
      }

      if (speechRestartTimeoutRef.current) {
        clearTimeout(
          speechRestartTimeoutRef.current
        );

        speechRestartTimeoutRef.current =
          null;
      }
    };
  }, []);

  // =====================================================
  // LOAD LIVE ATTENDANCE
  // =====================================================

  useEffect(() => {
    const loadAttendance = async () => {
      const meetingId = meetingIdRef.current;

      if (!meetingId) {
        return;
      }

      try {
        const response = await fetch(
          `${API_URL}/api/meetings/${encodeURIComponent(meetingId)}/attendance`
        );

        const data = await response.json();

        if (response.ok && data.success) {
          setAttendance(Array.isArray(data.attendance) ? data.attendance : []);
        }
      } catch (error) {
        console.error("Attendance load error:", error);
      }
    };

    loadAttendance();
    const interval = setInterval(loadAttendance, 5000);

    return () => clearInterval(interval);
  }, []);

  const formatAttendanceDuration = (seconds) => {
    const totalSeconds = Math.max(0, Number(seconds) || 0);
    const minutes = Math.floor(totalSeconds / 60);

    if (minutes < 1) {
      return "< 1 min";
    }

    return `${minutes} min`;
  };

  // =====================================================
  // AUTO SCROLL CHAT
  // =====================================================

  useEffect(() => {
    if (!chatMessagesRef.current) {
      return;
    }

    chatMessagesRef.current.scrollTop =
      chatMessagesRef.current.scrollHeight;

  }, [messages]);

  // =====================================================
  // WHITEBOARD REDRAW
  // =====================================================

  useEffect(() => {
    if (!whiteboardOpen) {
      return;
    }

    const canvas =
      whiteboardCanvasRef.current;

    if (!canvas) {
      return;
    }

    redrawWhiteboard();

  }, [whiteboardOpen]);

  // =====================================================
  // START CAMERA
  // =====================================================
     
const startCamera = async (sessionId) => {
  let screenStream;

  try {
    setMediaError("");

    // Ask permission to capture the entire screen
    screenStream = await navigator.mediaDevices.getDisplayMedia({
      video: {
        displaySurface: "monitor",
        frameRate: 30,
      },
      audio: true,
    });

    // Get webcam and microphone separately
    const cameraStream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true,
    });

    if (sessionId !== cameraSessionRef.current) {
      screenStream.getTracks().forEach((track) => track.stop());
      cameraStream.getTracks().forEach((track) => track.stop());
      return;
    }

    // Keep webcam stream for meeting participants
    localStreamRef.current = cameraStream;

    if (localVideoRef.current) {
      localVideoRef.current.srcObject = cameraStream;
    }

    // Use screen video + microphone for recording
    const screenAudioTracks = screenStream.getAudioTracks();
    const micTracks = cameraStream.getAudioTracks();

    const recordingStream = new MediaStream([
      ...screenStream.getVideoTracks(),
      ...(screenAudioTracks.length ? screenAudioTracks : micTracks),
    ]);

    recordingStreamRef.current = recordingStream;

    connectSocket(cameraStream);

    // Stop recording capture when screen sharing ends
    screenStream.getVideoTracks()[0].addEventListener("ended", () => {
      recordingStream.getTracks().forEach((track) => track.stop());
    });

  } catch (error) {
    console.error("Screen/Camera error:", error);

    if (screenStream) {
      screenStream.getTracks().forEach((track) => track.stop());
    }

    setMediaError(
      `Screen/Camera error: ${error.name} - ${error.message}`
    );
  }
};

  // =====================================================
  // START TRANSCRIPTION
  // =====================================================

  const startTranscription = async () => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechSupported(false);
      setSpeechError(
        "Speech recognition is not supported in this browser. Please use Google Chrome."
      );
      return;
    }

    try {
      setSpeechError("");
      setInterimTranscript("");

      // Request microphone permission before starting speech recognition.
      const microphoneStream =
        await navigator.mediaDevices.getUserMedia({
          audio: true,
        });

      // The meeting's camera/microphone stream is managed separately.
      microphoneStream
        .getTracks()
        .forEach((track) => track.stop());

      // Stop any previous recognition instance.
      if (speechRecognitionRef.current) {
        try {
          speechRecognitionRef.current.stop();
        } catch (error) {
          console.error(
            "Previous speech recognition stop error:",
            error
          );
        }
      }

      const recognition = new SpeechRecognition();

      speechRecognitionRef.current = recognition;
      transcriptionShouldRunRef.current = true;

      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-IN";
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        console.log("Speech recognition started");
        setTranscribing(true);
        setSpeechError("");
      };

      recognition.onresult = (event) => {
        let finalText = "";
        let interimText = "";

        for (
          let i = event.resultIndex;
          i < event.results.length;
          i++
        ) {
          const result = event.results[i];
          const text = result[0]?.transcript || "";

          if (result.isFinal) {
            finalText += text;
          } else {
            interimText += text;
          }
        }

        if (finalText.trim()) {
          const newText = finalText.trim();

          transcriptRef.current = transcriptRef.current
            ? `${transcriptRef.current} ${newText}`
            : newText;

          setTranscript(transcriptRef.current);
        }

        setInterimTranscript(interimText.trim());
      };

      recognition.onerror = (event) => {
        console.error(
          "Speech recognition error:",
          event.error
        );

        if (event.error === "not-allowed") {
          setSpeechError(
            "Microphone permission was denied. Please allow microphone access in Chrome."
          );
          transcriptionShouldRunRef.current = false;
          setTranscribing(false);
          return;
        }

        if (event.error === "service-not-allowed") {
          setSpeechError(
            "Speech recognition service is not allowed. Please use Google Chrome."
          );
          transcriptionShouldRunRef.current = false;
          setTranscribing(false);
          return;
        }

        if (event.error === "audio-capture") {
          setSpeechError(
            "No microphone was detected. Please check your microphone."
          );
          transcriptionShouldRunRef.current = false;
          setTranscribing(false);
          return;
        }

        if (event.error === "network") {
          setSpeechError(
            "Speech recognition needs an internet connection."
          );
          return;
        }

        if (event.error === "no-speech") {
          console.log("No speech detected.");
        }
      };

      recognition.onend = () => {
        console.log("Speech recognition ended.");

        if (transcriptionShouldRunRef.current) {
          speechRestartTimeoutRef.current = setTimeout(() => {
            try {
              recognition.start();
            } catch (error) {
              console.error(
                "Speech recognition restart error:",
                error
              );
            }
          }, 300);
        } else {
          setTranscribing(false);
          setInterimTranscript("");
        }
      };

      recognition.start();
    } catch (error) {
      console.error("Start transcription error:", error);
      setTranscribing(false);
      setSpeechError(
        `Microphone access failed: ${error.name} - ${error.message}`
      );
    }
  };

  // =====================================================
  // STOP TRANSCRIPTION
  // =====================================================

  const stopTranscription = () => {
    transcriptionShouldRunRef.current =
      false;

    if (speechRestartTimeoutRef.current) {
      clearTimeout(
        speechRestartTimeoutRef.current
      );

      speechRestartTimeoutRef.current =
        null;
    }

    const recognition =
      speechRecognitionRef.current;

    if (recognition) {
      try {
        recognition.stop();
      } catch (error) {
        console.error(
          "Speech stop error:",
          error
        );
      }
    }

    speechRecognitionRef.current =
      null;

    setTranscribing(false);

    setInterimTranscript("");
  };

  // =====================================================
  // TOGGLE TRANSCRIPTION
  // =====================================================

  const toggleTranscription = () => {
    if (transcribing) {
      stopTranscription();
    } else {
      startTranscription();
    }
  };

  // =====================================================
  // CLEAR TRANSCRIPT
  // =====================================================

  const clearTranscript = () => {
    setTranscript("");

    setInterimTranscript("");

    transcriptRef.current = "";

    setAiSummaryData(null);

    setAiSummaryMessage("");
  };

  // =====================================================
  // WHITEBOARD DRAW
  // =====================================================

  const drawWhiteboardAction = (
    action
  ) => {
    const canvas =
      whiteboardCanvasRef.current;

    if (!canvas) {
      return;
    }

    const context =
      canvas.getContext("2d");

    if (!context) {
      return;
    }

    if (
      action.action === "draw"
    ) {
      context.strokeStyle =
        action.color || "#111827";

      context.lineWidth =
        action.lineWidth || 4;

      context.lineCap =
        "round";

      context.lineJoin =
        "round";

      context.beginPath();

      context.moveTo(
        action.x1,
        action.y1
      );

      context.lineTo(
        action.x2,
        action.y2
      );

      context.stroke();
    }
  };

  // =====================================================
  // CLEAR WHITEBOARD CANVAS
  // =====================================================

  const clearWhiteboardCanvas = () => {
    const canvas =
      whiteboardCanvasRef.current;

    if (!canvas) {
      return;
    }

    const context =
      canvas.getContext("2d");

    if (!context) {
      return;
    }

    context.clearRect(
      0,
      0,
      canvas.width,
      canvas.height
    );
  };

  // =====================================================
  // REDRAW WHITEBOARD
  // =====================================================

  const redrawWhiteboard = () => {
    const canvas =
      whiteboardCanvasRef.current;

    if (!canvas) {
      return;
    }

    clearWhiteboardCanvas();

    whiteboardHistoryRef.current.forEach(
      (action) => {
        if (
          action.action === "clear"
        ) {
          clearWhiteboardCanvas();
        } else {
          drawWhiteboardAction(
            action
          );
        }
      }
    );
  };

  // =====================================================
  // WHITEBOARD MESSAGE
  // =====================================================

  const sendWhiteboardMessage = (
    message,
    targetUserId = null
  ) => {
    const serializedMessage =
      JSON.stringify(message);

    if (targetUserId) {
      const channel =
        whiteboardChannelsRef.current[
          targetUserId
        ];

      if (
        channel &&
        channel.readyState === "open"
      ) {
        try {
          channel.send(
            serializedMessage
          );
        } catch (error) {
          console.error(
            "Whiteboard send error:",
            error
          );
        }
      }

      return;
    }

    Object.values(
      whiteboardChannelsRef.current
    ).forEach((channel) => {
      if (
        channel &&
        channel.readyState === "open"
      ) {
        try {
          channel.send(
            serializedMessage
          );
        } catch (error) {
          console.error(
            "Whiteboard broadcast error:",
            error
          );
        }
      }
    });
  };

  // =====================================================
  // SEND WHITEBOARD HISTORY
  // =====================================================

  const sendWhiteboardHistory = (
    userId
  ) => {
    const channel =
      whiteboardChannelsRef.current[
        userId
      ];

    if (
      !channel ||
      channel.readyState !== "open"
    ) {
      return;
    }

    const history =
      whiteboardHistoryRef.current;

    if (!history.length) {
      return;
    }

    try {
      channel.send(
        JSON.stringify({
          type:
            "whiteboard-history-start"
        })
      );

      const chunkSize = 40;

     
      "user-joined",
      async (data) => {
        console.log(
          "New participant:",
          data.userId
        );

        setParticipantNames((previous) => ({
          ...previous,
          [data.userId]: data.userName || "Participant"
        }));

        setParticipants(
          (previous) => {
            if (
              previous.includes(
                data.userId
              )
            ) {
              return previous;
            }

            return [
              ...previous,
              data.userId
            ];
          }
        );

        await createOffer(
          data.userId,
          stream
        );
      }
    );

    // ===================================================
    // OFFER
    // ===================================================

socket.on(
  "offer",
  async (data) => {
    console.log("Offer received");

    setParticipantNames((previous) => ({
      ...previous,
      [data.sender]:
        data.userName || "Participant"
    }));

    setParticipants((previous) => {
      if (previous.includes(data.sender)) {
        return previous;
      }

      return [
        ...previous,
        data.sender
      ];
    });

    await handleOffer(
      data.sender,
      data.offer,
      stream
    );
  }
);

    // ===================================================
    // ANSWER
    // ===================================================

    socket.on(
      "answer",
      async (data) => {
        console.log(
          "Answer received"
        );

        const pc =
          peerConnectionsRef.current[
            data.sender
          ];

        if (!pc) {
          return;
        }

        try {
          await pc.setRemoteDescription(
            new RTCSessionDescription(
              data.answer
            )
          );

          await flushPendingIceCandidates(
            data.sender,
            pc
          );
        } catch (error) {
          console.error(
            "Answer error:",
            error
          );
        }
      }
    );

    // ===================================================
    // ICE
    // ===================================================

    socket.on(
      "ice-candidate",
      async (data) => {
        if (!data.candidate) {
          return;
        }

        const userId = data.sender;
        const pc =
          peerConnectionsRef.current[userId];

        // ICE can arrive before the peer connection or
        // before its remote description. Keep it until ready.
        if (
          !pc ||
          !pc.remoteDescription
        ) {
          if (
            !pendingIceCandidatesRef.current[userId]
          ) {
            pendingIceCandidatesRef.current[userId] = [];
          }

          pendingIceCandidatesRef.current[userId].push(
            data.candidate
          );
          return;
        }

        try {
          await pc.addIceCandidate(
            new RTCIceCandidate(
              data.candidate
            )
          );
        } catch (error) {
          console.error(
            "ICE candidate error:",
            error
          );
        }
      }
    );

    // ===================================================
    // USER LEFT
    // ===================================================

    socket.on(
      "user-left",
      (data) => {
        console.log(
          "Participant left:",
          data.userId
        );

        setParticipantNames((previous) => {
          const next = { ...previous };
          delete next[data.userId];
          return next;
        });

        removePeer(
          data.userId
        );
      }
    );

    // ===================================================
    // CHAT
    // ===================================================

    socket.on(
      "chat-message",
      (data) => {
        console.log(
          "Chat message received:",
          data
        );

        setMessages(
          (previous) => [
            ...previous,
            data
          ]
        );
      }
    );

    // ===================================================
    // REACTION
    // ===================================================

    socket.on(
      "reaction",
      (data) => {
        console.log(
          "Reaction received:",
          data
        );

        const reactionId =
          `${Date.now()}-${reactionCounterRef.current++}`;

        const reactionItem = {
          ...data,
          id: reactionId
        };

        setLiveReactions(
          (previous) => [
            ...previous,
            reactionItem
          ]
        );

        setTimeout(() => {
          setLiveReactions(
            (previous) =>
              previous.filter(
                (item) =>
                  item.id !==
                  reactionId
              )
          );
        }, 3000);
      }
    );

    // ===================================================
    // FILE SHARED
    // ===================================================

    socket.on(
      "file-shared",
      (data) => {
        console.log(
          "File shared:",
          data
        );

        setSharedFiles(
          (previous) => [ for (
        let index = 0;
        index < history.length;
        index += chunkSize
      ) {
        const chunk =
          history.slice(
            index,
            index + chunkSize
          );

        channel.send(
          JSON.stringify({
            type:
              "whiteboard-history-chunk",
            actions:
              chunk
          })
        );
      }

      channel.send(
        JSON.stringify({
          type:
            "whiteboard-history-end"
        })
      );

    } catch (error) {
      console.error(
        "Whiteboard history error:",
        error
      );
    }
  };

  // =====================================================
  // SETUP WHITEBOARD DATA CHANNEL
  // =====================================================

  const setupWhiteboardDataChannel = (
    userId,
    channel
  ) => {
    if (!channel) {
      return;
    }

    whiteboardChannelsRef.current[
      userId
    ] = channel;

    channel.onopen = () => {
      console.log(
        "Whiteboard connected:",
        userId
      );

      setTimeout(() => {
        sendWhiteboardHistory(
          userId
        );
      }, 300);
    };

    channel.onmessage = (event) => {
      try {
        const data =
          JSON.parse(
            event.data
          );

        if (
          data.type ===
          "whiteboard-draw"
        ) {
          const action =
            data.action;

          if (!action) {
            return;
          }

          whiteboardHistoryRef.current.push(
            action
          );

          drawWhiteboardAction(
            action
          );
        }

        else if (
          data.type ===
          "whiteboard-clear"
        ) {
          whiteboardHistoryRef.current =
            [];

          clearWhiteboardCanvas();
        }

        else if (
          data.type ===
          "whiteboard-history-start"
        ) {
          whiteboardHistoryRef.current =
            [];

          clearWhiteboardCanvas();
        }

        else if (
          data.type ===
          "whiteboard-history-chunk"
        ) {
          const actions =
            data.actions || [];

          actions.forEach(
            (action) => {
              whiteboardHistoryRef.current.push(
                action
              );

              if (
                action.action ===
                "clear"
              ) {
                clearWhiteboardCanvas();
              } else {
                drawWhiteboardAction(
                  action
                );
              }
            }
          );
        }

        else if (
          data.type ===
          "whiteboard-history-end"
        ) {
          redrawWhiteboard();
        }

      } catch (error) {
        console.error(
          "Whiteboard receive error:",
          error
        );
      }
    };

    channel.onclose = () => {
      console.log(
        "Whiteboard disconnected:",
        userId
      );

      delete whiteboardChannelsRef.current[
        userId
      ];
    };

    channel.onerror = (error) => {
      console.error(
        "Whiteboard channel error:",
        error
      );
    };
  };

  // =====================================================
  // WHITEBOARD COORDINATES
  // =====================================================

  const getWhiteboardCoordinates = (
    event
  ) => {
    const canvas =
      whiteboardCanvasRef.current;

    if (!canvas) {
      return null;
    }

    const rect =
      canvas.getBoundingClientRect();

    if (
      rect.width === 0 ||
      rect.height === 0
    ) {
      return null;
    }

    return {
      x:
        (event.clientX - rect.left) *
        (canvas.width / rect.width),

      y:
        (event.clientY - rect.top) *
        (canvas.height / rect.height)
    };
  };

  // =====================================================
  // WHITEBOARD POINTER DOWN
  // =====================================================

  const handleWhiteboardPointerDown = (
    event
  ) => {
    const coordinates =
      getWhiteboardCoordinates(
        event
      );

    if (!coordinates) {
      return;
    }

    whiteboardDrawingRef.current = {
      drawing: true,
      lastX: coordinates.x,
      lastY: coordinates.y
    };

    try {
      event.currentTarget.setPointerCapture(
        event.pointerId
      );
    } catch (error) {
      console.error(error);
    }
  };

  // =====================================================
  // WHITEBOARD POINTER MOVE
  // =====================================================

  const handleWhiteboardPointerMove = (
    event
  ) => {
    if (
      !whiteboardDrawingRef.current
        .drawing
    ) {
      return;
    }

    const coordinates =
      getWhiteboardCoordinates(
        event
      );

    if (!coordinates) {
      return;
    }

    const lastX =
      whiteboardDrawingRef.current
        .lastX;

    const lastY =
      whiteboardDrawingRef.current
        .lastY;

    const action = {
      action: "draw",
      x1: lastX,
      y1: lastY,
      x2: coordinates.x,
      y2: coordinates.y,
      color: "#111827",
      lineWidth: 4
    };

    drawWhiteboardAction(
      action
    );

    whiteboardHistoryRef.current.push(
      action
    );

    sendWhiteboardMessage({
      type:
        "whiteboard-draw",
      action
    });

    whiteboardDrawingRef.current.lastX =
      coordinates.x;

    whiteboardDrawingRef.current.lastY =
      coordinates.y;
  };

  // =====================================================
  // WHITEBOARD POINTER UP
  // =====================================================

  const handleWhiteboardPointerUp = (
    event
  ) => {
    whiteboardDrawingRef.current.drawing =
      false;

    try {
      event.currentTarget.releasePointerCapture(
        event.pointerId
      );
    } catch (error) {
      console.error(error);
    }
  };

  // =====================================================
  // CLEAR WHITEBOARD
  // =====================================================

  const clearWhiteboard = () => {
    whiteboardHistoryRef.current =
      [];

    clearWhiteboardCanvas();

    sendWhiteboardMessage({
      type:
        "whiteboard-clear"
    });
  };

  // =====================================================
  // OPEN WHITEBOARD
  // =====================================================

  const openWhiteboard = () => {
    setWhiteboardOpen(true);

    setChatOpen(false);

    setFilesOpen(false);

    setParticipantsOpen(false);

    setReactionPickerOpen(false);

    setAiSummaryOpen(false);
  };

  // =====================================================
  // CLOSE WHITEBOARD
  // =====================================================

  const closeWhiteboard = () => {
    setWhiteboardOpen(false);
  };

  // =====================================================
  // OPEN AI SUMMARY
  // =====================================================

  const openAiSummary = () => {
    setAiSummaryOpen(true);

    setChatOpen(false);

    setFilesOpen(false);

    setParticipantsOpen(false);

    setReactionPickerOpen(false);

    setWhiteboardOpen(false);

    setAiSummaryMessage("");
  };

  // =====================================================
  // CLOSE AI SUMMARY
  // =====================================================

  const closeAiSummary = () => {
    setAiSummaryOpen(false);
  };

  // =====================================================
  // GENERATE AI MEETING SUMMARY
  // =====================================================

  const generateAiMeetingSummary =
    async () => {

      let summarySource = "";

      // Prefer speech transcript
      if (transcript.trim()) {
        summarySource =
          transcript.trim();
      }

      // Use chat if transcript is empty
      else if (messages.length) {
        summarySource = messages
          .map((message) => {
            const sender =
              message.senderName ||
              "Participant";

            const text =
              message.message ||
              "";

            return `${sender}: ${text}`;
          })
          .join(". ");
      }

      if (!summarySource) {
        setAiSummaryData(null);

        setAiSummaryMessage(
          "There is no meeting speech or chat available to summarize yet."
        );

        return;
      }

      try {
        setAiSummaryLoading(true);

        setAiSummaryMessage("");

        const response =
          await fetch(
            `${API_URL}/api/ai-summary`,
            {
              method: "POST",

              headers: {
                "Content-Type":
                  "application/json"
              },

              body: JSON.stringify({
                transcript:
                  summarySource,
                max_sentences: 5
              })
            }
          );

        const data =
          await response.json();

        if (
          !response.ok ||
          !data.success
        ) {
          throw new Error(
            data.message ||
            "Unable to generate AI summary."
          );
        }

        setAiSummaryData({
          summary:
            data.summary ||
            "",

          key_points:
            Array.isArray(
              data.key_points
            )
              ? data.key_points
              : [],

          topics:
            Array.isArray(
              data.topics
            )
              ? data.topics
              : [],

          action_items:
            Array.isArray(
              data.action_items
            )
              ? data.action_items
              : []
        });

      } catch (error) {
        console.error(
          "AI summary error:",
          error
        );

        setAiSummaryData(null);

        setAiSummaryMessage(
          error.message ||
          "Unable to generate AI summary."
        );

      } finally {
        setAiSummaryLoading(false);
      }
    };

  // =====================================================
  // SOCKET CONNECTION
  // =====================================================

  const connectSocket = (stream) => {
    const socket =
      io(SOCKET_URL);

    socketRef.current =
      socket;

    // ===================================================
    // CONNECT
    // ===================================================

    socket.on("connect", () => {
      console.log(
        "Socket connected:",
        socket.id
      );

      const meetingId =
        meetingIdRef.current;

      if (meetingId) {
        const user = getCurrentUser();
        socket.emit(
          "join-meeting",
          {
            meetingId,
            userId: user.id,
            userName: user.name || "Participant"
          }
        );
      }
    });

    // ===================================================
    // USER JOINED
    // ===================================================

    socket.on(
            ...previous,
            data
          ]
        );

        setFilesOpen(true);

        setChatOpen(false);

        setParticipantsOpen(false);

        setWhiteboardOpen(false);

        setAiSummaryOpen(false);
      }
    );

    socket.on("quiz-created", (data) => {
      setActiveQuiz(data);
      setQuizAnswer(null);
      setQuizResults([]);
      setLivePanelOpen(true);
      setLiveMessage("A new quiz is live.");
    });

    socket.on("quiz-results", (data) => {
      setQuizResults(data.counts || []);
    });

    socket.on("quiz-error", (data) => {
      setLiveMessage(data.message || "Quiz error.");
    });

    socket.on("poll-created", (data) => {
      setActivePoll(data);
      setPollVote(null);
      setPollResults([]);
      setLivePanelOpen(true);
      setLiveMessage("A new poll is live.");
    });

    socket.on("poll-results", (data) => {
      setPollResults(data.counts || []);
    });

    socket.on("poll-error", (data) => {
      setLiveMessage(data.message || "Poll error.");
    });

    socket.on("meeting-error", (data) => {
      setLiveMessage(data.message || "Meeting error.");
    });

    socket.on("meeting-ended", () => {
      alert("The host has ended this meeting.");
      window.location.href = "/dashboard";
    });
  };

  // =====================================================
  // CREATE PEER CONNECTION
  // =====================================================

  const createPeerConnection = (
    userId,
    stream
  ) => {
    let existingPC =
      peerConnectionsRef.current[
        userId
      ];

    if (existingPC) {
      return existingPC;
    }

    const pc =
      new RTCPeerConnection({
        iceServers: [
          {
            urls:
              "stun:stun.l.google.com:19302"
          }
        ]
      });

    // ===================================================
    // ADD LOCAL TRACKS
    // ===================================================

    if (stream) {
      stream
        .getTracks()
        .forEach((track) => {
          pc.addTrack(
            track,
            stream
          );
        });
    }

    // ===================================================
    // WHITEBOARD DATA CHANNEL
    // ===================================================

    pc.ondatachannel = (
      event
    ) => {
      console.log(
        "Whiteboard data channel received:",
        userId
      );

      setupWhiteboardDataChannel(
        userId,
        event.channel
      );
    };

    // ===================================================
    // REMOTE TRACK
    // ===================================================

    pc.ontrack = (event) => {
      console.log(
        "Remote track received:",
        userId
      );

      const remoteStream =
        event.streams && event.streams[0];

      if (!remoteStream) {
        return;
      }

      const remoteVideo =
        remoteVideosRef.current[userId];

      // React may not have rendered the participant's
      // <video> element yet. Keep the stream until it does.
      if (!remoteVideo) {
        pendingRemoteStreamsRef.current[userId] =
          remoteStream;
        return;
      }

      if (
        remoteVideo.srcObject !==
        remoteStream
      ) {
        remoteVideo.srcObject =
          remoteStream;
      }
    };

    // ===================================================
    // ICE CANDIDATE
    // ===================================================

    pc.onicecandidate = (
      event
    ) => {
      if (
        event.candidate &&
        socketRef.current
      ) {
        socketRef.current.emit(
          "ice-candidate",
          {
            target: userId,
            candidate:
              event.candidate
          }
        );
      }
    };

    // ===================================================
    // CONNECTION STATE
    // ===================================================

    pc.onconnectionstatechange =
      () => {
        console.log(
          "Connection with",
          userId,
          ":",
          pc.connectionState
        );

        if (
          pc.connectionState ===
          "failed"
        ) {
          try {
            pc.restartIce();
          } catch (error) {
            console.error(
              "Restart ICE error:",
              error
            );
          }
        }
      };

    peerConnectionsRef.current[
      userId
    ] = pc;

    return pc;
  };

  // =====================================================
  // CREATE OFFER
  // =====================================================

  const createOffer = async (
    userId,
    stream
  ) => {
    try {
      if (!socketRef.current) {
        return;
      }

      const pc =
        createPeerConnection(
          userId,
          stream
        );

      if (
        !pc.__aicteWhiteboardCreated
      ) {
        try {
          const channel =
            pc.createDataChannel(
              "aicte-whiteboard",
              {
                ordered: true
              }
            );

          pc.__aicteWhiteboardCreated =
            true;

          setupWhiteboardDataChannel(
            userId,
            channel
          );

        } catch (error) {
          console.error(
            "Whiteboard channel creation error:",
            error
          );
        }
      }

      const offer =
  await pc.createOffer();

await pc.setLocalDescription(
  offer
);

const currentUser = getCurrentUser();

socketRef.current.emit(
  "offer",
  {
    target: userId,
    offer,
    userName:
      currentUser.name || "Participant",
    userDbId: currentUser.id
  }
);

    } catch (error) {
      console.error(
        "Offer error:",
        error
      );
    }
  };

  // =====================================================
  // HANDLE OFFER
  // =====================================================

  const flushPendingIceCandidates = async (
    userId,
    pc
  ) => {
    const candidates =
      pendingIceCandidatesRef.current[userId] || [];

    if (!pc || !pc.remoteDescription) {
      return;
    }

    for (const candidate of candidates) {
      try {
        await pc.addIceCandidate(
          new RTCIceCandidate(candidate)
        );
      } catch (error) {
        console.error(
          "Queued ICE candidate error:",
          error
        );
      }
    }

    delete pendingIceCandidatesRef.current[userId];
  };

  const handleOffer = async (
    userId,
    offer,
    stream
  ) => {
    try {
      let pc =
        peerConnectionsRef.current[userId];

      if (!pc) {
        pc =
          createPeerConnection(
            userId,
            stream
          );
      }

      await pc.setRemoteDescription(
        new RTCSessionDescription(offer)
      );

      // Some ICE candidates may have arrived before the offer.
      await flushPendingIceCandidates(
        userId,
        pc
      );

      const answer =
        await pc.createAnswer();

      await pc.setLocalDescription(answer);

      if (socketRef.current) {
        socketRef.current.emit(
          "answer",
          {
            target: userId,
            answer
          }
        );
      }

      setParticipants(
        (previous) => {
          if (previous.includes(userId)) {
            return previous;
          }

          return [
            ...previous,
            userId
          ];
        }
      );

    } catch (error) {
      console.error(
        "Handle offer error:",
        error
      );
    }
  };

  // =====================================================
  // REMOVE PEER
  // =====================================================

  const removePeer = (
    userId
  ) => {
    const pc =
      peerConnectionsRef.current[
        userId
      ];

    if (pc) {
      try {
        pc.close();
      } catch (error) {
        console.error(error);
      }

      delete peerConnectionsRef.current[
        userId
      ];
    }

    const channel =
      whiteboardChannelsRef.current[
        userId
      ];

    if (channel) {
      try {
        channel.close();
      } catch (error) {
        console.error(error);
      }

      delete whiteboardChannelsRef.current[
        userId
      ];
    }

    delete remoteVideosRef.current[
      userId
    ];

    delete pendingRemoteStreamsRef.current[
      userId
    ];

    delete pendingIceCandidatesRef.current[
      userId
    ];

    setParticipants(
      (previous) =>
        previous.filter(
          (id) =>
            id !== userId
        )
    );
  };

  // =====================================================
  // STOP CAMERA
  // =====================================================

  const stopCamera = () => {
    if (
      localStreamRef.current
    ) {
      localStreamRef.current
        .getTracks()
        .forEach((track) => {
          try {
            track.stop();
          } catch (error) {
            console.error(error);
          }
        });

      localStreamRef.current =
        null;
    }
  };

  // =====================================================
  // MICROPHONE
  // =====================================================

  const toggleMicrophone = () => {
    if (
      !localStreamRef.current
    ) {
      return;
    }

    const audioTracks =
      localStreamRef.current
        .getAudioTracks();

    if (audioTracks.length === 0) {
      return;
    }

    audioTracks.forEach(
      (track) => {
        track.enabled =
          !track.enabled;
      }
    );

    setMicOn(
      (previous) =>
        !previous
    );
  };

  // =====================================================
  // CAMERA
  // =====================================================

  const toggleCamera = () => {
    if (
      !localStreamRef.current
    ) {
      return;
    }

    const videoTracks =
      localStreamRef.current
        .getVideoTracks();

    if (videoTracks.length === 0) {
      return;
    }

    videoTracks.forEach(
      (track) => {
        track.enabled =
          !track.enabled;
      }
    );

    setCameraOn(
      (previous) =>
        !previous
    );
  };

  // =====================================================
  // CHAT
  // =====================================================

  const sendChatMessage = () => {
    const text =
      chatMessage.trim();

    if (!text) {
      return;
    }

    if (
      !socketRef.current ||
      !socketRef.current.connected
    ) {
      alert(
        "Meeting connection is not ready."
      );

      return;
    }

    const meetingId =
      meetingIdRef.current;

    if (!meetingId) {
      alert(
        "Meeting ID is missing."
      );

      return;
    }

    const user =
      getCurrentUser();

    socketRef.current.emit(
      "chat-message",
      {
        meetingId,
        message: text,
        senderName:
          user.name ||
          "Participant"
      }
    );

    setChatMessage("");
  };

  // =====================================================
  // CHAT ENTER
  // =====================================================

  const handleChatKeyDown = (
    event
  ) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();

      sendChatMessage();
    }
  };

  // =====================================================
  // OPEN CHAT
  // =====================================================

  const openChat = () => {
    setChatOpen(true);

    setParticipantsOpen(false);

    setFilesOpen(false);

    setReactionPickerOpen(false);

    setWhiteboardOpen(false);

    setAiSummaryOpen(false);
  };

  // =====================================================
  // OPEN PARTICIPANTS
  // =====================================================

  const openParticipants = () => {
    setParticipantsOpen(true);

    setChatOpen(false);

    setFilesOpen(false);

    setReactionPickerOpen(false);

    setWhiteboardOpen(false);

    setAiSummaryOpen(false);
  };

  // =====================================================
  // OPEN FILES
  // =====================================================

  const openFiles = () => {
    setFilesOpen(true);

    setChatOpen(false);

    setParticipantsOpen(false);

    setReactionPickerOpen(false);

    setWhiteboardOpen(false);

    setAiSummaryOpen(false);
  };

  // =====================================================
  // SCREEN SHARING
  // =====================================================

  const startScreenShare = async () => {
    try {
      if (screenSharing) {
        return;
      }

      const displayStream =
        await navigator.mediaDevices.getDisplayMedia(
          {
            video: true,
            audio: false
          }
        );

      const screenTrack =
        displayStream.getVideoTracks()[0];

      if (!screenTrack) {
        return;
      }

      screenStreamRef.current =
        displayStream;

      if (localVideoRef.current) {
        localVideoRef.current.srcObject =
          displayStream;
      }

      Object.values(
        peerConnectionsRef.current
      ).forEach((pc) => {
        const sender =
          pc.getSenders().find(
            (item) =>
              item.track &&
              item.track.kind ===
                "video"
          );

        if (sender) {
          sender.replaceTrack(
            screenTrack
          );
        }
      });

      setScreenSharing(true);

      screenTrack.onended = () => {
        stopScreenShare();
      };

    } catch (error) {
      console.error(
        "Screen sharing error:",
        error
      );
    }
  };

  // =====================================================
  // STOP SCREEN SHARING
  // =====================================================

  const stopScreenShare = async () => {
    if (
      screenStreamRef.current
    ) {
      screenStreamRef.current
        .getTracks()
        .forEach((track) => {
          try {
            track.stop();
          } catch (error) {
            console.error(error);
          }
        });

      screenStreamRef.current =
        null;
    }

    const cameraTrack =
      localStreamRef.current
        ?.getVideoTracks()[0];

    if (cameraTrack) {
      Object.values(
        peerConnectionsRef.current
      ).forEach((pc) => {
        const sender =
          pc.getSenders().find(
            (item) =>
              item.track &&
              item.track.kind ===
                "video"
          );

        if (sender) {
          sender.replaceTrack(
            cameraTrack
          );
        }
      });
    }

    if (
      localVideoRef.current &&
      localStreamRef.current
    ) {
      localVideoRef.current.srcObject =
        localStreamRef.current;
    }

    setScreenSharing(false);
  };

  // =====================================================
  // TOGGLE SCREEN SHARE
  // =====================================================

  const toggleScreenShare = () => {
    if (screenSharing) {
      stopScreenShare();
    } else {
      startScreenShare();
    }
  };

  // =====================================================
  // START RECORDING
  // =====================================================

  const startRecording = () => {
    if (
      !localStreamRef.current
    ) {
      alert(
        "Camera and microphone are not ready."
      );

      return;
    }

    try {
      recordingChunksRef.current =
        [];

      const stream =
        localStreamRef.current;

      let mimeType =
        "video/webm;codecs=vp9,opus";

      if (
        !MediaRecorder.isTypeSupported(
          mimeType
        )
      ) {
        mimeType =
          "video/webm;codecs=vp8,opus";
      }

      if (
        !MediaRecorder.isTypeSupported(
          mimeType
        )
      ) {
        mimeType =
          "video/webm";
      }

      const recorder =
        new MediaRecorder(
          stream,
          {
            mimeType
          }
        );

      mediaRecorderRef.current =
        recorder;

      recorder.ondataavailable =
        (event) => {
          if (
            event.data &&
            event.data.size > 0
          ) {
            recordingChunksRef.current.push(
              event.data
            );
          }
        };

      recorder.onstop = () => {
        const blob =
          new Blob(
            recordingChunksRef.current,
            {
              type:
                recorder.mimeType ||
                "video/webm"
            }
          );

        const url =
          URL.createObjectURL(
            blob
          );

        const link =
          document.createElement(
            "a"
          );

        const meetingId =
          meetingIdRef.current ||
          "meeting";

        link.href =
          url;

        link.download =
          `AICTE-${meetingId}-recording.webm`;

        document.body.appendChild(
          link
        );

        link.click();

        document.body.removeChild(
          link
        );

        setTimeout(() => {
          URL.revokeObjectURL(
            url
          );
        }, 1000);

        recordingChunksRef.current =
          [];
      };

      recorder.start(1000);

      setRecording(true);

      setRecordingTime(0);

      recordingIntervalRef.current =
        setInterval(() => {
          setRecordingTime(
            (previous) =>
              previous + 1
          );
        }, 1000);

    } catch (error) {
      console.error(
        "Recording error:",
        error
      );

      alert(
        "Unable to start recording."
      );
    }
  };

  // =====================================================
  // STOP RECORDING
  // =====================================================

  const stopRecording = () => {
    if (
      recordingIntervalRef.current
    ) {
      clearInterval(
        recordingIntervalRef.current
      );

      recordingIntervalRef.current =
        null;
    }

    const recorder =
      mediaRecorderRef.current;

    if (
      recorder &&
      recorder.state !==
        "inactive"
    ) {
      try {
        recorder.stop();
      } catch (error) {
        console.error(error);
      }
    }

    mediaRecorderRef.current =
      null;

    setRecording(false);

    setRecordingTime(0);
  };

  // =====================================================
  // TOGGLE RECORDING
  // =====================================================

  const toggleRecording = () => {
    if (recording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  // =====================================================
  // FORMAT RECORDING TIME
  // =====================================================

  const formatRecordingTime = (
    totalSeconds
  ) => {
    const minutes =
      Math.floor(
        totalSeconds / 60
      );

    const seconds =
      totalSeconds % 60;

    return (
      `${String(minutes).padStart(2, "0")}:` +
      `${String(seconds).padStart(2, "0")}`
    );
  };

  // =====================================================
  // SEND REACTION
  // =====================================================

  const sendReaction = (
    reaction
  ) => {
    if (
      !socketRef.current ||
      !socketRef.current.connected
    ) {
      return;
    }

    const meetingId =
      meetingIdRef.current;

    if (!meetingId) {
      return;
    }

    const user =
      getCurrentUser();

    socketRef.current.emit(
      "reaction",
      {
        meetingId,
        reaction,
        senderName:
          user.name ||
          "Participant"
      }
    );

    setReactionPickerOpen(
      false
    );
  };

  // =====================================================
  // FILE UPLOAD
  // =====================================================

  const handleFileUpload = async (
    event
  ) => {
    const file =
      event.target.files?.[0];

    if (!file) {
      return;
    }

    if (
      file.size >
      50 * 1024 * 1024
    ) {
      alert(
        "File size must be 50 MB or less."
      );

      event.target.value =
        "";

      return;
    }

    try {
      setUploadingFile(
        true
      );

      const formData =
        new FormData();

      formData.append(
        "file",
        file
      );

      const response =
        await fetch(
          `${API_URL}/api/upload-file`,
          {
            method: "POST",
            body: formData
          }
        );

      const data =
        await response.json();

      if (
        !response.ok ||
        !data.success
      ) {
        throw new Error(
          data.message ||
          "File upload failed"
        );
      }

      const meetingId =
        meetingIdRef.current;

      if (!meetingId) {
        throw new Error(
          "Meeting ID is missing."
        );
      }

      const user =
        getCurrentUser();

      if (
        !socketRef.current ||
        !socketRef.current.connected
      ) {
        throw new Error(
          "Meeting connection is not ready."
        );
      }

      socketRef.current.emit(
        "share-file",
        {
          meetingId,
          fileName:
            data.file.name,
          fileUrl:
            data.file.url,
          senderName:
            user.name ||
            "Participant"
        }
      );

      setFilesOpen(true);

      setChatOpen(false);

      setParticipantsOpen(false);

      setWhiteboardOpen(false);

      setAiSummaryOpen(false);

    } catch (error) {
      console.error(
        "File upload error:",
        error
      );

      alert(
        error.message ||
        "Unable to upload file."
      );

    } finally {
      setUploadingFile(
        false
      );

      event.target.value =
        "";
    }
  };

  // =====================================================
  // OPEN FILE SELECTOR
  // =====================================================

  const chooseFile = () => {
    if (
      uploadingFile
    ) {
      return;
    }

    if (
      fileInputRef.current
    ) {
      fileInputRef.current.click();
    }
  };

  // =====================================================
  // QUIZ / POLL ACTIONS
  // =====================================================

  const liveUser = getCurrentUser();
  const isHost = Number(liveUser?.id) === Number(meeting?.created_by);

  const createQuiz = () => {
    const options = quizOptions.map((item) => item.trim()).filter(Boolean);
    if (!quizQuestion.trim() || options.length < 2) {
      setLiveMessage("Enter a question and at least two options.");
      return;
    }
    if (!socketRef.current?.connected) return;
    socketRef.current.emit("quiz-create", {
      meetingId: meetingIdRef.current,
      userId: liveUser.id,
      question: quizQuestion.trim(),
      options,
      correctIndex: Math.min(quizCorrectIndex, options.length - 1)
    });
    setQuizQuestion("");
    setQuizOptions(["", "", "", ""]);
    setQuizCorrectIndex(0);
  };

  const answerQuiz = (index) => {
    if (!activeQuiz || quizAnswer !== null) return;
    setQuizAnswer(index);
    socketRef.current?.emit("quiz-answer", {
      quizId: activeQuiz.id,
      meetingId: meetingIdRef.current,
      userId: liveUser.id,
      userName: liveUser.name || "Participant",
      answerIndex: index
    });
  };

  const createPoll = () => {
    const options = pollOptions.map((item) => item.trim()).filter(Boolean);
    if (!pollQuestion.trim() || options.length < 2) {
      setLiveMessage("Enter a question and at least two options.");
      return;
    }
    socketRef.current?.emit("poll-create", {
      meetingId: meetingIdRef.current,
      userId: liveUser.id,
      question: pollQuestion.trim(),
      options
    });
    setPollQuestion("");
    setPollOptions(["", "", "", ""]);
  };

  const votePoll = (index) => {
    if (!activePoll || pollVote !== null) return;
    setPollVote(index);
    socketRef.current?.emit("poll-vote", {
      pollId: activePoll.id,
      meetingId: meetingIdRef.current,
      userId: liveUser.id,
      userName: liveUser.name || "Participant",
      optionIndex: index
    });
  };

  const endMeeting = async () => {
    if (!isHost) return;
    const confirmed = window.confirm("End this meeting for everyone and generate the PDF summary?");
    if (!confirmed) return;
    try {
      const response = await fetch(`${API_URL}/api/meetings/${encodeURIComponent(meetingIdRef.current)}/end`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: currentUser.id, transcript })
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Unable to end meeting.");
      socketRef.current?.emit("meeting-ended", { meetingId: meetingIdRef.current });
      const link = document.createElement("a");
      link.href = data.pdf_url;
      link.target = "_blank";
      link.rel = "noreferrer";
      link.click();
      window.location.href = "/dashboard";
    } catch (error) {
      alert(error.message || "Unable to end meeting.");
    }
  };

  // =====================================================
  // LEAVE MEETING
  // =====================================================

  const handleLeaveMeeting =
    () => {

      const meetingId =
        meetingIdRef.current;

      stopTranscription();

      if (
        socketRef.current
      ) {
        if (meetingId) {
          socketRef.current.emit(
            "leave-meeting",
            {
              meetingId
            }
          );
        }

        socketRef.current.disconnect();

        socketRef.current =
          null;
      }

      Object.values(
        whiteboardChannelsRef.current
      ).forEach((channel) => {
        try {
          channel.close();
        } catch (error) {
          console.error(error);
        }
      });

      whiteboardChannelsRef.current =
        {};

      Object.values(
        peerConnectionsRef.current
      ).forEach((pc) => {
        try {
          pc.close();
        } catch (error) {
          console.error(error);
        }
      });

      peerConnectionsRef.current =
        {};

      stopScreenShare();

      stopRecording();

      stopCamera();

      localStorage.removeItem(
        "currentMeeting"
      );

      window.location.href =
        "/dashboard";
    };

  // =====================================================
  // MAIN CLASS
  // =====================================================

  const mainClassName =
    chatOpen ||
    filesOpen ||
    participantsOpen ||
    aiSummaryOpen || livePanelOpen
      ? "meeting-main chat-active"
      : "meeting-main";

  // =====================================================
  // CURRENT USER
  // =====================================================

  const currentUser =
    getCurrentUser();

  // =====================================================
  // UI
  // =====================================================

  return (
    <div className="meeting-room">

      {/* =================================================
          HEADER
      ================================================= */}

      <header className="meeting-header">

        <div className="meeting-brand">

          <div className="meeting-logo">
            AI
          </div>

          <div>
            <h2>
              AICTE Meeting
            </h2>

            <p>
              Personalized Online Meeting System
            </p>
          </div>

        </div>

        <div className="meeting-information">

          <span>
            Meeting ID
          </span>

          <strong>
            {meeting?.meeting_id ||
              meetingIdRef.current ||
              "Loading..."}
          </strong>

        </div>

      </header>

      {/* =================================================
          MAIN
      ================================================= */}

      <main className={mainClassName}>

        {mediaError && (
          <div className="media-error">
            ⚠️ {mediaError}
          </div>
        )}

        <div className="video-area">

          {/* LOCAL VIDEO */}

          <div className="video-box">

            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className="local-video"
            />

            {!cameraOn &&
              !screenSharing && (
                <div className="camera-off-overlay">

                  <div className="user-circle">
                    👤
                  </div>

                  <p>
                    Camera Off
                  </p>

                </div>
              )}

            {screenSharing && (
              <div className="screen-sharing-label">
                🖥️ You are sharing your screen
              </div>
            )}

            {transcribing && (
              <div
                style={{
                  position:
                    "absolute",
                  top:
                    "12px",
                  left:
                    "12px",
                  background:
                    "#dc2626",
                  color:
                    "white",
                  borderRadius:
                    "20px",
                  padding:
                    "7px 12px",
                  fontSize:
                    "12px",
                  fontWeight:
                    "600",
                  zIndex:
                    5
                }}
              >
                🎙️ Transcribing
              </div>
            )}

            <div className="video-name">
              {currentUser.name ||
                "You"}
            </div>

          </div>

          {/* REMOTE VIDEOS */}

          {participants.length === 0 ? (

            <div className="video-box">

              <div className="participant-placeholder">

                <div className="user-circle">
                  👤
                </div>

                <p>
                  Waiting for participant...
                </p>

              </div>

              <div className="video-name">
                Participant
              </div>

            </div>

          ) : (

            participants.map(
              (userId) => (

                <div
                  className="video-box"
                  key={userId}
                >

                  <video
                    autoPlay
                    playsInline
                    ref={(element) => {
                      if (!element) {
                        delete remoteVideosRef.current[
                          userId
                        ];
                        return;
                      }

                      remoteVideosRef.current[
                        userId
                      ] = element;

                      const pendingStream =
                        pendingRemoteStreamsRef.current[
                          userId
                        ];

                      if (
                        pendingStream &&
                        element.srcObject !==
                          pendingStream
                      ) {
                        element.srcObject =
                          pendingStream;

                        delete pendingRemoteStreamsRef.current[
                          userId
                        ];
                      }
                    }}
                    className="remote-video"
                  />

                  <div className="video-name">
                    {participantNames[userId] || "Participant"}
                  </div>

                </div>

              )
            )

          )}

        </div>

        {/* MEETING TITLE */}

        <div className="meeting-title">

          <h1>
            {meeting?.title ||
              "AICTE Online Meeting"}
          </h1>

          <p>
            Participants:{" "}
            {participants.length + 1}
          </p>

        </div>

        {/* LIVE REACTIONS */}

        <div
          style={{
            position: "fixed",
            top: "90px",
            left: "50%",
            transform:
              "translateX(-50%)",
            zIndex: 1000,
            display: "flex",
            flexDirection:
              "column",
            alignItems: "center",
            gap: "8px",
            pointerEvents:
              "none"
          }}
        >

          {liveReactions.map(
            (item) => (

              <div
                key={item.id}
                style={{
                  fontSize: "38px",
                  background:
                    "rgba(255,255,255,0.95)",
                  borderRadius:
                    "50px",
                  padding:
                    "8px 18px",
                  boxShadow:
                    "0 8px 25px rgba(0,0,0,0.20)",
                  animation:
                    "reactionFloat 3s ease-out"
                }}
                title={
                  item.senderName ||
                  "Participant"
                }
              >
                {item.reaction}
              </div>

            )
          )}

        </div>

      </main>

      {/* =================================================
          AI SUMMARY PANEL
      ================================================= */}

      {aiSummaryOpen && (

        <aside className="chat-panel">

          <div className="chat-header">

            <div>

              <h3>
                🤖 AI Meeting Summary
              </h3>

              <span>
                {transcript.trim()
                  ? "Based on speech transcription"
                  : "Based on meeting chat"}
              </span>

            </div>

            <button
              className="chat-close-button"
              onClick={
                closeAiSummary
              }
            >
              ✕
            </button>

          </div>

          <div
            className="chat-messages"
            style={{
              padding:
                "16px"
            }}
          >

            <div
              style={{
                marginBottom: "18px",
                overflowX: "auto"
              }}
            >
              <h4
                style={{
                  margin: "0 0 10px",
                  fontSize: "15px"
                }}
              >
                Attendance
              </h4>

              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  fontSize: "12px",
                  background: "#ffffff"
                }}
              >
                <thead>
                  <tr>
                    {['Person', 'Login', 'Logout', 'Total Time'].map((heading) => (
                      <th
                        key={heading}
                        style={{
                          textAlign: "left",
                          padding: "8px 6px",
                          borderBottom: "1px solid #e5e7eb",
                          color: "#475569",
                          whiteSpace: "nowrap"
                        }}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {attendance.map((person) => (
                    <tr key={person.user_id}>
                      <td style={{ padding: "8px 6px", borderBottom: "1px solid #f1f5f9", fontWeight: "600" }}>
                        {person.name || "Participant"}
                      </td>
                      <td style={{ padding: "8px 6px", borderBottom: "1px solid #f1f5f9" }}>
                        {person.login_count}
                      </td>
                      <td style={{ padding: "8px 6px", borderBottom: "1px solid #f1f5f9" }}>
                        {person.logout_count}
                      </td>
                      <td style={{ padding: "8px 6px", borderBottom: "1px solid #f1f5f9", whiteSpace: "nowrap" }}>
                        {formatAttendanceDuration(person.total_seconds)}
                      </td>
                    </tr>
                  ))}

                  {!attendance.length && (
                    <tr>
                      <td
                        colSpan={4}
                        style={{
                          padding: "12px 6px",
                          color: "#64748b",
                          textAlign: "center"
                        }}
                      >
                        No attendance data yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* SPEECH SUPPORT */}

            {!speechSupported && (

              <div
                style={{
                  background:
                    "#fff7ed",
                  border:
                    "1px solid #fed7aa",
                  color:
                    "#9a3412",
                  borderRadius:
                    "10px",
                  padding:
                    "12px",
                  fontSize:
                    "13px",
                  marginBottom:
                    "14px"
                }}
              >
                ⚠️ Speech-to-text is not supported
                in this browser. You can still
                generate a summary from chat.
              </div>

            )}

            {/* TRANSCRIPTION STATUS */}

            <div
              style={{
                border:
                  "1px solid #e2e8f0",
                borderRadius:
                  "12px",
                padding:
                  "12px",
                marginBottom:
                  "16px",
                background:
                  "#f8fafc"
              }}
            >

              <div
                style={{
                  display:
                    "flex",
                  justifyContent:
                    "space-between",
                  alignItems:
                    "center",
                  gap:
                    "10px"
                }}
              >

                <strong
                  style={{
                    fontSize:
                      "14px"
                  }}
                >
                  🎙️ Speech-to-Text
                </strong>

                <button
                  type="button"
                  onClick={
                    toggleTranscription
                  }
                  disabled={
                    !speechSupported
                  }
                  style={{
                    border:
                      "none",
                    borderRadius:
                      "8px",
                    padding:
                      "8px 12px",
                    background:
                      transcribing
                        ? "#dc2626"
                        : "#2563eb",
                    color:
                      "white",
                    fontWeight:
                      "600",
                    cursor:
                      speechSupported
                        ? "pointer"
                        : "not-allowed"
                  }}
                >
                  {transcribing
                    ? "⏹ Stop"
                    : "🎙️ Start"}
                </button>

              </div>

              {transcribing && (
                <p
                  style={{
                    margin:
                      "8px 0 0",
                    fontSize:
                      "12px",
                    color:
                      "#dc2626"
                  }}
                >
                  ● Listening to your microphone...
                </p>
              )}

              {speechError && (
                <p
                  style={{
                    margin:
                      "8px 0 0",
                    fontSize:
                      "12px",
                    color:
                      "#b91c1c"
                  }}
                >
                  ⚠️ {speechError}
                </p>
              )}

            </div>

            {/* TRANSCRIPT */}

            <div
              style={{
                marginBottom:
                  "18px"
              }}
            >

              <div
                style={{
                  display:
                    "flex",
                  justifyContent:
                    "space-between",
                  alignItems:
                    "center",
                  marginBottom:
                    "8px"
                }}
              >

                <h4
                  style={{
                    margin:
                      "0",
                    fontSize:
                      "16px"
                  }}
                >
                  📝 Transcript
                </h4>

                {transcript.trim() && (
                  <button
                    type="button"
                    onClick={
                      clearTranscript
                    }
                    style={{
                      border:
                        "none",
                      background:
                        "transparent",
                      color:
                        "#dc2626",
                      fontSize:
                        "12px",
                      fontWeight:
                        "600",
                      cursor:
                        "pointer"
                    }}
                  >
                    Clear
                  </button>
                )}

              </div>

              <div
                style={{
                  minHeight:
                    "100px",
                  maxHeight:
                    "180px",
                  overflowY:
                    "auto",
                  background:
                    "white",
                  border:
                    "1px solid #e2e8f0",
                  borderRadius:
                    "10px",
                  padding:
                    "12px",
                  fontSize:
                    "13px",
                  lineHeight:
                    "1.6"
                }}
              >

                {transcript ? (
                  <span>
                    {transcript}
                  </span>
                ) : (
                  <span
                    style={{
                      color:
                        "#94a3b8"
                    }}
                  >
                    Start transcription and speak
                    during the meeting. Your speech
                    will appear here.
                  </span>
                )}

                {interimTranscript && (
                  <span
                    style={{
                      color:
                        "#64748b"
                    }}
                  >
                    {" "}
                    {interimTranscript}
                  </span>
                )}

              </div>

            </div>

            {/* AI SUMMARY MESSAGE */}

            {aiSummaryMessage && (

              <div
                style={{
                  background:
                    "#fff7ed",
                  border:
                    "1px solid #fed7aa",
                  borderRadius:
                    "10px",
                  padding:
                    "12px",
                  marginBottom:
                    "16px",
                  color:
                    "#9a3412",
                  fontSize:
                    "13px"
                }}
              >
                ⚠️ {aiSummaryMessage}
              </div>

            )}

            {/* SUMMARY DATA */}

            {aiSummaryData && (

              <div>

                {/* SUMMARY */}

                <div
                  style={{
                    marginBottom:
                      "20px"
                  }}
                >

                  <h4
                    style={{
                      margin:
                        "0 0 8px",
                      fontSize:
                        "16px"
                    }}
                  >
                    📝 Summary
                  </h4>

                  <div
                    style={{
                      background:
                        "#f8fafc",
                      border:
                        "1px solid #e2e8f0",
                      borderRadius:
                        "10px",
                      padding:
                        "12px",
                      fontSize:
                        "13px",
                      lineHeight:
                        "1.6"
                    }}
                  >
                    {aiSummaryData.summary ||
                      "No summary available."}
                  </div>

                </div>

                {/* KEY POINTS */}

                <div
                  style={{
                    marginBottom:
                      "20px"
                  }}
                >

                  <h4
                    style={{
                      margin:
                        "0 0 8px",
                      fontSize:
                        "16px"
                    }}
                  >
                    📌 Key Points
                  </h4>

                  {aiSummaryData.key_points
                    .length === 0 ? (

                    <p
                      style={{
                        color:
                          "#64748b",
                        fontSize:
                          "13px"
                      }}
                    >
                      No key points found.
                    </p>

                  ) : (

                    <div>

                      {aiSummaryData.key_points.map(
                        (point, index) => (

                          <div
                            key={`${point}-${index}`}
                            style={{
                              background:
                                "#f8fafc",
                              border:
                                "1px solid #e2e8f0",
                              borderRadius:
                                "10px",
                              padding:
                                "10px",
                              marginBottom:
                                "8px",
                              fontSize:
                                "13px",
                              lineHeight:
                                "1.5"
                            }}
                          >
                            {index + 1}.{" "}
                            {point}
                          </div>

                        )
                      )}

                    </div>

                  )}

                </div>

                {/* TOPICS */}

                <div
                  style={{
                    marginBottom:
                      "20px"
                  }}
                >

                  <h4
                    style={{
                      margin:
                        "0 0 8px",
                      fontSize:
                        "16px"
                    }}
                  >
                    🏷️ Topics
                  </h4>

                  {aiSummaryData.topics
                    .length === 0 ? (

                    <p
                      style={{
                        color:
                          "#64748b",
                        fontSize:
                          "13px"
                      }}
                    >
                      No topics found.
                    </p>

                  ) : (

                    <div
                      style={{
                        display:
                          "flex",
                        flexWrap:
                          "wrap",
                        gap:
                          "7px"
                      }}
                    >

                      {aiSummaryData.topics.map(
                        (topic, index) => (

                          <span
                            key={`${topic}-${index}`}
                            style={{
                              background:
                                "#eef2ff",
                              color:
                                "#3730a3",
                              borderRadius:
                                "20px",
                              padding:
                                "7px 10px",
                              fontSize:
                                "12px",
                              fontWeight:
                                "600"
                            }}
                          >
                            {topic}
                          </span>

                        )
                      )}

                    </div>

                  )}

                </div>

                {/* ACTION ITEMS */}

                <div
                  style={{
                    marginBottom:
                      "10px"
                  }}
                >

                  <h4
                    style={{
                      margin:
                        "0 0 8px",
                      fontSize:
                        "16px"
                    }}
                  >
                    ✅ Action Items
                  </h4>

                  {aiSummaryData.action_items
                    .length === 0 ? (

                    <p
                      style={{
                        color:
                          "#64748b",
                        fontSize:
                          "13px"
                      }}
                    >
                      No action items identified.
                    </p>

                  ) : (

                    <div>

                      {aiSummaryData.action_items.map(
                        (item, index) => (

                          <div
                            key={`${item}-${index}`}
                            style={{
                              background:
                                "#f0fdf4",
                              border:
                                "1px solid #bbf7d0",
                              borderRadius:
                                "10px",
                              padding:
                                "10px",
                              marginBottom:
                                "8px",
                              fontSize:
                                "13px",
                              lineHeight:
                                "1.5"
                            }}
                          >
                            ✓ {item}
                          </div>

                        )
                      )}

                    </div>

                  )}

                </div>

              </div>

            )}

          </div>

          {/* AI SUMMARY BUTTON */}

          <div
            style={{
              padding:
                "14px",
              borderTop:
                "1px solid #e5e7eb"
            }}
          >

            <button
              type="button"
              onClick={
                generateAiMeetingSummary
              }
              disabled={
                aiSummaryLoading
              }
              style={{
                width:
                  "100%",
                padding:
                  "12px",
                border:
                  "none",
                borderRadius:
                  "10px",
                background:
                  aiSummaryLoading
                    ? "#94a3b8"
                    : "#2563eb",
                color:
                  "white",
                cursor:
                  aiSummaryLoading
                    ? "not-allowed"
                    : "pointer",
                fontWeight:
                  "600"
              }}
            >
              {aiSummaryLoading
                ? "🤖 Generating..."
                : aiSummaryData
                  ? "🔄 Generate Again"
                  : "🤖 Generate AI Summary"}
            </button>

          </div>

        </aside>

      )}

      {/* =================================================
          WHITEBOARD
      ================================================= */}

      {whiteboardOpen && (

        <div
          style={{
            position:
              "fixed",
            top:
              "78px",
            left:
              "16px",
            right:
              "16px",
            bottom:
              "100px",
            zIndex:
              950,
            background:
              "rgba(15, 23, 42, 0.96)",
            borderRadius:
              "18px",
            padding:
              "14px",
            boxShadow:
              "0 15px 50px rgba(0,0,0,0.35)",
            display:
              "flex",
            flexDirection:
              "column",
            gap:
              "12px"
          }}
        >

          <div
            style={{
              display:
                "flex",
              alignItems:
                "center",
              justifyContent:
                "space-between",
              gap:
                "10px",
              color:
                "white"
            }}
          >

            <div>

              <h3
                style={{
                  margin:
                    0,
                  fontSize:
                    "20px"
                }}
              >
                📝 Collaborative Whiteboard
              </h3>

              <p
                style={{
                  margin:
                    "4px 0 0",
                  fontSize:
                    "12px",
                  opacity:
                    0.8
                }}
              >
                Draw here and the other participants
                will see it.
              </p>

            </div>

            <div
              style={{
                display:
                  "flex",
                gap:
                  "8px"
              }}
            >

              <button
                type="button"
                onClick={
                  clearWhiteboard
                }
                style={{
                  border:
                    "none",
                  borderRadius:
                    "9px",
                  padding:
                    "9px 14px",
                  background:
                    "#ef4444",
                  color:
                    "white",
                  fontWeight:
                    "600",
                  cursor:
                    "pointer"
                }}
              >
                🗑️ Clear
              </button>

              <button
                type="button"
                onClick={
                  closeWhiteboard
                }
                style={{
                  border:
                    "none",
                  borderRadius:
                    "9px",
                  padding:
                    "9px 14px",
                  background:
                    "#475569",
                  color:
                    "white",
                  fontWeight:
                    "600",
                  cursor:
                    "pointer"
                }}
              >
                ✕ Close
              </button>

            </div>

          </div>

          <div
            style={{
              flex:
                1,
              minHeight:
                0,
              background:
                "white",
              borderRadius:
                "14px",
              padding:
                "8px",
              overflow:
                "hidden"
            }}
          >

            <canvas
              ref={
                whiteboardCanvasRef
              }
              width={
                1200
              }
              height={
                650
              }
              onPointerDown={
                handleWhiteboardPointerDown
              }
              onPointerMove={
                handleWhiteboardPointerMove
              }
              onPointerUp={
                handleWhiteboardPointerUp
              }
              onPointerCancel={
                handleWhiteboardPointerUp
              }
              onPointerLeave={(event) => {
                if (
                  whiteboardDrawingRef.current
                    .drawing
                ) {
                  handleWhiteboardPointerUp(
                    event
                  );
                }
              }}
              style={{
                width:
                  "100%",
                height:
                  "100%",
                display:
                  "block",
                cursor:
                  "crosshair",
                touchAction:
                  "none",
                borderRadius:
                  "10px"
              }}
            />

          </div>

          <div
            style={{
              color:
                "white",
              fontSize:
                "12px",
              opacity:
                0.8,
              textAlign:
                "center"
            }}
          >
            ✏️ Use your mouse, touchpad, or finger to draw
          </div>

        </div>

      )}

      {/* =================================================
          CHAT PANEL
      ================================================= */}

      {chatOpen && (

        <aside className="chat-panel">

          <div className="chat-header">

            <div>

              <h3>
                Meeting Chat
              </h3>

              <span>
                {participants.length + 1} participant
                {participants.length + 1 !== 1
                  ? "s"
                  : ""}
              </span>

            </div>

            <button
              className="chat-close-button"
              onClick={() =>
                setChatOpen(false)
              }
            >
              ✕
            </button>

          </div>

          <div
            className="chat-messages"
            ref={
              chatMessagesRef
            }
          >

            {messages.length === 0 ? (

              <div className="empty-chat">

                <div
                  style={{
                    fontSize:
                      "42px",
                    marginBottom:
                      "10px"
                  }}
                >
                  💬
                </div>

                <p>
                  No messages yet.
                </p>

                <p>
                  Start the conversation.
                </p>

              </div>

            ) : (

              messages.map(
                (message, index) => {

                  const isMine =
                    message.senderId ===
                    socketRef.current?.id;

                  return (

                    <div
                      key={`${message.time}-${index}`}
                      className={
                        isMine
                          ? "chat-message mine"
                          : "chat-message"
                      }
                    >

                      {!isMine && (
                        <div className="chat-sender">
                          {message.senderName ||
                            "Participant"}
                        </div>
                      )}

                      <div className="chat-bubble">
                        {message.message}
                      </div>

                      <div className="chat-time">
                        {message.time ||
                          ""}
                      </div>

                    </div>

                  );
                }
              )

            )}

          </div>

          <div className="chat-input-area">

            <input
              type="text"
              value={
                chatMessage
              }
              onChange={(event) =>
                setChatMessage(
                  event.target.value
                )
              }
              onKeyDown={
                handleChatKeyDown
              }
              placeholder="Type a message..."
            />

            <button
              className="chat-send-button"
              onClick={
                sendChatMessage
              }
            >
              ➤
            </button>

          </div>

        </aside>

      )}

      {/* =================================================
          PARTICIPANTS PANEL
      ================================================= */}

      {participantsOpen && (

        <aside className="chat-panel">

          <div className="chat-header">

            <div>

              <h3>
                Participants
              </h3>

              <span>
                {participants.length + 1} total
              </span>

            </div>

            <button
              className="chat-close-button"
              onClick={() =>
                setParticipantsOpen(
                  false
                )
              }
            >
              ✕
            </button>

          </div>

          <div
            className="chat-messages"
            style={{
              padding:
                "16px"
            }}
          >

            <div
              style={{
                display:
                  "flex",
                alignItems:
                  "center",
                gap:
                  "12px",
                padding:
                  "12px",
                border:
                  "1px solid #e5e7eb",
                borderRadius:
                  "12px",
                marginBottom:
                  "10px",
                background:
                  "#f8fafc"
              }}
            >

              <div
                style={{
                  width:
                    "42px",
                  height:
                    "42px",
                  borderRadius:
                    "50%",
                  display:
                    "flex",
                  alignItems:
                    "center",
                  justifyContent:
                    "center",
                  background:
                    "#2563eb",
                  color:
                    "white",
                  fontWeight:
                    "700"
                }}
              >
                {(currentUser.name ||
                  "Y")
                  .charAt(0)
                  .toUpperCase()}
              </div>

              <div>

                <div
                  style={{
                    fontWeight:
                      "600"
                  }}
                >
                  {currentUser.name ||
                    "You"}
                  {" "}(
                  You
                  )
                </div>

                <div
                  style={{
                    fontSize:
                      "12px",
                    color:
                      "#16a34a"
                  }}
                >
                  ● Online
                </div>

              </div>

            </div>

            {participants.map(
              (userId, index) => (

                <div
                  key={userId}
                  style={{
                    display:
                      "flex",
                    alignItems:
                      "center",
                    gap:
                      "12px",
                    padding:
                      "12px",
                    border:
                      "1px solid #e5e7eb",
                    borderRadius:
                      "12px",
                    marginBottom:
                      "10px",
                    background:
                      "#ffffff"
                  }}
                >

                  <div
                    style={{
                      width:
                        "42px",
                      height:
                        "42px",
                      borderRadius:
                        "50%",
                      display:
                        "flex",
                      alignItems:
                        "center",
                      justifyContent:
                        "center",
                      background:
                        "#eef2ff",
                      color:
                        "#4338ca",
                      fontWeight:
                        "700"
                    }}
                  >
                    P
                  </div>

                  <div>

                    <div
  style={{
    fontWeight: "600"
  }}
>
  {participantNames[userId] || "Participant"}
</div>
                      
                    <div
                      style={{
                        fontSize:
                          "12px",
                        color:
                          "#16a34a"
                      }}
                    >
                      ● Online
                    </div>

                  </div>

                </div>

              )
            )}

          </div>

        </aside>

      )}

      {/* =================================================
          FILES PANEL
      ================================================= */}

      {filesOpen && (

        <aside className="chat-panel">

          <div className="chat-header">

            <div>

              <h3>
                Shared Files
              </h3>

              <span>
                {sharedFiles.length} file
                {sharedFiles.length !== 1
                  ? "s"
                  : ""}
              </span>

            </div>

            <button
              className="chat-close-button"
              onClick={() =>
                setFilesOpen(
                  false
                )
              }
            >
              ✕
            </button>

          </div>

          <div
            className="chat-messages"
            style={{
              padding:
                "16px"
            }}
          >

            {sharedFiles.length ===
            0 ? (

              <div className="empty-chat">

                <div
                  style={{
                    fontSize:
                      "42px",
                    marginBottom:
                      "10px"
                  }}
                >
                  📎
                </div>

                <p>
                  No files shared yet.
                </p>

                <p>
                  Select a file below
                  to share it.
                </p>

              </div>

            ) : (

              sharedFiles.map(
                (file, index) => (

                  <div
                    key={`${file.fileUrl}-${index}`}
                    style={{
                      border:
                        "1px solid #e5e7eb",
                      borderRadius:
                        "12px",
                      padding:
                        "14px",
                      marginBottom:
                        "12px",
                      background:
                        "#f8fafc"
                    }}
                  >

                    <div
                      style={{
                        display:
                          "flex",
                        alignItems:
                          "center",
                        gap:
                          "10px"
                      }}
                    >

                      <div
                        style={{
                          fontSize:
                            "30px"
                        }}
                      >
                        📄
                      </div>

                      <div
                        style={{
                          flex:
                            1,
                          minWidth:
                            0
                        }}
                      >

                        <div
                          style={{
                            fontWeight:
                              "600",
                            wordBreak:
                              "break-word"
                          }}
                        >
                          {file.fileName}
                        </div>

                        <div
                          style={{
                            fontSize:
                              "12px",
                            color:
                              "#6b7280",
                            marginTop:
                              "4px"
                          }}
                        >
                          {file.senderName ||
                            "Participant"}

                          {" • "}

                          {file.time ||
                            ""}
                        </div>

                      </div>

                    </div>

                    <a
                      href={
                        file.fileUrl
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display:
                          "block",
                        marginTop:
                          "12px",
                        textAlign:
                          "center",
                        padding:
                          "9px 12px",
                        borderRadius:
                          "8px",
                        background:
                          "#2563eb",
                        color:
                          "white",
                        textDecoration:
                          "none",
                        fontWeight:
                          "600"
                      }}
                    >
                      Open / Download
                    </a>

                  </div>

                )
              )

            )}

          </div>

          <div
            style={{
              padding:
                "14px",
              borderTop:
                "1px solid #e5e7eb"
            }}
          >

            <button
              type="button"
              onClick={
                chooseFile
              }
              disabled={
                uploadingFile
              }
              style={{
                width:
                  "100%",
                padding:
                  "12px",
                border:
                  "none",
                borderRadius:
                  "10px",
                background:
                  uploadingFile
                    ? "#94a3b8"
                    : "#2563eb",
                color:
                  "white",
                cursor:
                  uploadingFile
                    ? "not-allowed"
                    : "pointer",
                fontWeight:
                  "600"
              }}
            >

              {uploadingFile
                ? "Uploading..."
                : "📎 Select File"}

            </button>

          </div>

        </aside>

      )}

      {/* =================================================
          FILE INPUT
      ================================================= */}

      <input
        ref={
          fileInputRef
        }
        type="file"
        hidden
        accept="
          .pdf,
          .doc,
          .docx,
          .txt,
          .png,
          .jpg,
          .jpeg,
          .gif,
          .webp,
          .ppt,
          .pptx,
          .xls,
          .xlsx,
          .csv
        "
        onChange={
          handleFileUpload
        }
      />

      {/* =================================================
          REACTION PICKER
      ================================================= */}

      {reactionPickerOpen && (

        <div
          style={{
            position:
              "fixed",
            bottom:
              "95px",
            left:
              "50%",
            transform:
              "translateX(-50%)",
            zIndex:
              1000,
            background:
              "white",
            padding:
              "10px",
            borderRadius:
              "16px",
            boxShadow:
              "0 8px 30px rgba(0,0,0,0.20)",
            display:
              "flex",
            gap:
              "8px"
          }}
        >

          {REACTIONS.map(
            (reaction) => (

              <button
                key={
                  reaction
                }
                type="button"
                onClick={() =>
                  sendReaction(
                    reaction
                  )
                }
                style={{
                  width:
                    "42px",
                  height:
                    "42px",
                  border:
                    "none",
                  borderRadius:
                    "50%",
                  background:
                    "#f1f5f9",
                  fontSize:
                    "22px",
                  cursor:
                    "pointer"
                }}
              >
                {reaction}
              </button>

            )
          )}

        </div>

      )}



      {/* =================================================
          LIVE QUIZ / POLL PANEL
      ================================================= */}

      {livePanelOpen && (
        <aside className="chat-panel">
          <div className="chat-header">
            <div>
              <h3>🧩 Live Quiz & Poll</h3>
              <span>{isHost ? "Host controls" : "Live activities"}</span>
            </div>
            <button className="chat-close-button" onClick={() => setLivePanelOpen(false)}>✕</button>
          </div>

          <div className="chat-messages" style={{ padding: "16px" }}>
            {liveMessage && <div style={{background:"#eff6ff",padding:"10px",borderRadius:"8px",marginBottom:"12px",fontSize:"13px"}}>{liveMessage}</div>}

            {isHost && (
              <>
                <h4>➕ Create Quiz</h4>
                <input value={quizQuestion} onChange={(e) => setQuizQuestion(e.target.value)} placeholder="Quiz question" style={{width:"100%",boxSizing:"border-box",padding:"9px",marginBottom:"7px"}} />
                {quizOptions.map((option, index) => (
                  <div key={index} style={{display:"flex",gap:"6px",marginBottom:"6px"}}>
                    <input value={option} onChange={(e) => setQuizOptions((old) => old.map((v,i)=>i===index?e.target.value:v))} placeholder={`Option ${index+1}`} style={{flex:1,padding:"8px"}} />
                    <button type="button" onClick={() => setQuizCorrectIndex(index)} style={{padding:"6px",borderRadius:"6px",border:"1px solid #cbd5e1",background:quizCorrectIndex===index?"#dcfce7":"white"}}>✓</button>
                  </div>
                ))}
                <button type="button" onClick={createQuiz} style={{width:"100%",padding:"9px",marginBottom:"18px"}}>Launch Quiz</button>

                <h4>📊 Create Poll</h4>
                <input value={pollQuestion} onChange={(e) => setPollQuestion(e.target.value)} placeholder="Poll question" style={{width:"100%",boxSizing:"border-box",padding:"9px",marginBottom:"7px"}} />
                {pollOptions.map((option, index) => (
                  <input key={index} value={option} onChange={(e) => setPollOptions((old) => old.map((v,i)=>i===index?e.target.value:v))} placeholder={`Option ${index+1}`} style={{width:"100%",boxSizing:"border-box",padding:"8px",marginBottom:"6px"}} />
                ))}
                <button type="button" onClick={createPoll} style={{width:"100%",padding:"9px",marginBottom:"18px"}}>Launch Poll</button>
              </>
            )}

            {activeQuiz && (
              <div style={{border:"1px solid #e2e8f0",borderRadius:"10px",padding:"12px",marginBottom:"14px"}}>
                <strong>📝 {activeQuiz.question}</strong>
                {activeQuiz.options.map((option, index) => (
                  <button key={index} type="button" disabled={quizAnswer !== null} onClick={() => answerQuiz(index)} style={{display:"block",width:"100%",textAlign:"left",padding:"9px",marginTop:"7px",borderRadius:"7px",border:"1px solid #cbd5e1",background:quizAnswer===index?"#dbeafe":"white"}}>{index+1}. {option}</button>
                ))}
                {quizResults.length > 0 && <div style={{marginTop:"10px",fontSize:"12px"}}>Responses: {quizResults.reduce((a,b)=>a+b,0)}{isHost && activeQuiz.correctIndex !== undefined ? ` • Correct: ${quizResults[activeQuiz.correctIndex] || 0}` : ""}</div>}
              </div>
            )}

            {activePoll && (
              <div style={{border:"1px solid #e2e8f0",borderRadius:"10px",padding:"12px",marginBottom:"14px"}}>
                <strong>📊 {activePoll.question}</strong>
                {activePoll.options.map((option, index) => (
                  <button key={index} type="button" disabled={pollVote !== null} onClick={() => votePoll(index)} style={{display:"block",width:"100%",textAlign:"left",padding:"9px",marginTop:"7px",borderRadius:"7px",border:"1px solid #cbd5e1",background:pollVote===index?"#dbeafe":"white"}}>{index+1}. {option}</button>
                ))}
                {pollResults.length > 0 && <div style={{marginTop:"10px",fontSize:"12px"}}>Total votes: {pollResults.reduce((a,b)=>a+b,0)}</div>}
              </div>
            )}

            {isHost && (
              <button type="button" onClick={endMeeting} style={{width:"100%",padding:"11px",background:"#dc2626",color:"white",border:"none",borderRadius:"8px",fontWeight:"700"}}>End Meeting & Generate PDF</button>
            )}
          </div>
        </aside>
      )}

      {/* =================================================
          CONTROLS
      ================================================= */}

      <footer className="meeting-controls">

        {/* MUTE */}

        <button
          className={
            micOn
              ? "control-button"
              : "control-button active-control"
          }
          onClick={
            toggleMicrophone
          }
        >

          <span>
            {micOn
              ? "🎤"
              : "🔇"}
          </span>

          <small>
            {micOn
              ? "Mute"
              : "Unmute"}
          </small>

        </button>

        {/* CAMERA */}

        <button
          className={
            cameraOn
              ? "control-button"
              : "control-button active-control"
          }
          onClick={
            toggleCamera
          }
        >

          <span>
            {cameraOn
              ? "📹"
              : "📷"}
          </span>

          <small>
            {cameraOn
              ? "Camera"
              : "Camera Off"}
          </small>

        </button>

        {/* PARTICIPANTS */}

        <button
          className="control-button"
          onClick={
            participantsOpen
              ? () =>
                  setParticipantsOpen(
                    false
                  )
              : openParticipants
          }
        >

          <span>
            👥
          </span>

          <small>
            Participants
          </small>

        </button>

        {/* CHAT */}

        <button
          className="control-button"
          onClick={
            chatOpen
              ? () =>
                  setChatOpen(
                    false
                  )
              : openChat
          }
        >

          <span>
            💬
          </span>

          <small>
            Chat
          </small>

        </button>

        {/* FILES */}

        <button
          className="control-button"
          onClick={
            filesOpen
              ? () =>
                  setFilesOpen(
                    false
                  )
              : openFiles
          }
        >

          <span>
            📎
          </span>

          <small>
            Files
          </small>

        </button>

        {/* SCREEN SHARE */}

        <button
          className={
            screenSharing
              ? "control-button active-control"
              : "control-button"
          }
          onClick={
            toggleScreenShare
          }
        >

          <span>
            🖥️
          </span>

          <small>
            {screenSharing
              ? "Stop Share"
              : "Share Screen"}
          </small>

        </button>

        {/* RECORD */}

        <button
          className={
            recording
              ? "control-button active-control"
              : "control-button"
          }
          onClick={
            toggleRecording
          }
        >

          <span>
            {recording
              ? "⏹️"
              : "⏺️"}
          </span>

          <small>
            {recording
              ? formatRecordingTime(
                  recordingTime
                )
              : "Record"}
          </small>

        </button>

        {/* WHITEBOARD */}

        <button
          className={
            whiteboardOpen
              ? "control-button active-control"
              : "control-button"
          }
          onClick={
            whiteboardOpen
              ? closeWhiteboard
              : openWhiteboard
          }
        >

          <span>
            📝
          </span>

          <small>
            {whiteboardOpen
              ? "Close Board"
              : "Whiteboard"}
          </small>

        </button>

        {/* AI SUMMARY */}

        <button
          className={
            aiSummaryOpen
              ? "control-button active-control"
              : "control-button"
          }
          onClick={
            aiSummaryOpen
              ? closeAiSummary
              : openAiSummary
          }
        >

          <span>
            🤖
          </span>

          <small>
            AI Summary
          </small>

        </button>

        {/* TRANSCRIBE */}

        <button
          className={
            transcribing
              ? "control-button active-control"
              : "control-button"
          }
          onClick={
            toggleTranscription
          }
          disabled={
            !speechSupported
          }
          title={
            speechSupported
              ? "Convert speech to text"
              : "Speech recognition not supported"
          }
        >

          <span>
            {transcribing
              ? "⏹️"
              : "🎙️"}
          </span>

          <small>
            {transcribing
              ? "Stop"
              : "Transcribe"}
          </small>

        </button>

        {/* REACTION */}

        <button
          className="control-button"
          onClick={() => {

            setReactionPickerOpen(
              (previous) =>
                !previous
            );

            setChatOpen(false);

            setFilesOpen(false);

            setParticipantsOpen(
              false
            );

            setWhiteboardOpen(
              false
            );

            setAiSummaryOpen(
              false
            );

          }}
        >

          <span>
            😊
          </span>

          <small>
            React
          </small>

        </button>

        {/* LIVE QUIZ / POLL */}

        <button
          className={livePanelOpen ? "control-button active-control" : "control-button"}
          onClick={() => {
            setLivePanelOpen((previous) => !previous);
            setChatOpen(false);
            setFilesOpen(false);
            setParticipantsOpen(false);
            setWhiteboardOpen(false);
            setAiSummaryOpen(false);
            setReactionPickerOpen(false);
          }}
        >
          <span>🧩</span>
          <small>Quiz / Poll</small>
        </button>

        {/* LEAVE */}

        <button
          className="leave-button"
          onClick={
            handleLeaveMeeting
          }
        >

          <span>
            📞
          </span>

          <small>
            Leave
          </small>

        </button>

      </footer>

      {/* =================================================
          RECORDING INDICATOR
      ================================================= */}

      {recording && (

        <div
          style={{
            position:
              "fixed",
            top:
              "20px",
            right:
              "20px",
            zIndex:
              1200,
            background:
              "#dc2626",
            color:
              "white",
            borderRadius:
              "20px",
            padding:
              "8px 14px",
            fontWeight:
              "600",
            display:
              "flex",
            alignItems:
              "center",
            gap:
              "8px"
          }}
        >

          <span>
            ●
          </span>

          Recording{" "}
          {formatRecordingTime(
            recordingTime
          )}

        </div>

      )}

    </div>
  );
}

export default MeetingRoom;