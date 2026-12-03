from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_socketio import SocketIO, join_room, leave_room, emit


from datetime import datetime

import random
import string
import os
import uuid
import re
import json

from werkzeug.utils import secure_filename

try:
    from reportlab.lib.pagesizes import A4
    from reportlab.pdfgen import canvas
except ImportError:
    A4 = None
    canvas = None

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


# =========================================================
# FLASK SETUP
# =========================================================

app = Flask(__name__)

CORS(app)


# =========================================================
# SOCKET.IO SETUP
# =========================================================

socketio = SocketIO(
    app,
    cors_allowed_origins="*"
)

# Socket SID -> open attendance session id
active_attendance = {}


# =========================================================
# DATABASE CONFIGURATION
# =========================================================

# =========================================================
# DATABASE CONFIGURATION - AIVEN MYSQL / LOCAL SQLITE
# =========================================================

from sqlalchemy.engine import URL

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

DATABASE_HOST = os.getenv("DATABASE_HOST")
DATABASE_PORT = os.getenv("DATABASE_PORT", "3306")
DATABASE_USER = os.getenv("DATABASE_USER")
DATABASE_PASSWORD = os.getenv("DATABASE_PASSWORD")
DATABASE_NAME = os.getenv("DATABASE_NAME")

if DATABASE_HOST:
    # Check that all required Aiven environment variables exist.
    required_variables = {
        "DATABASE_USER": DATABASE_USER,
        "DATABASE_PASSWORD": DATABASE_PASSWORD,
        "DATABASE_NAME": DATABASE_NAME,
    }

    missing_variables = [
        name for name, value in required_variables.items()
        if not value
    ]

    if missing_variables:
        raise RuntimeError(
            "Missing required database environment variables: "
            + ", ".join(missing_variables)
        )

    # Aiven CA certificate
    CA_CERT_PATH = os.path.join(BASE_DIR, "aiven-ca.pem")

    if not os.path.isfile(CA_CERT_PATH):
        raise FileNotFoundError(
            f"Aiven CA certificate not found: {CA_CERT_PATH}"
        )

    database_url = URL.create(
        drivername="mysql+pymysql",
        username=DATABASE_USER,
        password=DATABASE_PASSWORD,
        host=DATABASE_HOST,
        port=int(DATABASE_PORT),
        database=DATABASE_NAME,
    )

    app.config["SQLALCHEMY_DATABASE_URI"] = database_url

    app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {
        "pool_pre_ping": True,
        "connect_args": {
            "ssl": {
                "ca": CA_CERT_PATH
            },
            "connect_timeout": 15
        }
    }

    print("Database configuration: Aiven MySQL")

else:
    # Local development only
    DATABASE_PATH = os.path.join(BASE_DIR, "aicte_meeting.db")

    app.config["SQLALCHEMY_DATABASE_URI"] = (
        "sqlite:///" + DATABASE_PATH.replace("\\", "/")
    )

    print("Database configuration: Local SQLite")

app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

# =========================================================
# FILE UPLOAD CONFIGURATION
# =========================================================

UPLOAD_FOLDER = os.path.join(
    app.root_path,
    "uploads"
)

os.makedirs(
    UPLOAD_FOLDER,
    exist_ok=True
)

app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER

# Maximum file upload size = 50 MB
app.config["MAX_CONTENT_LENGTH"] = 50 * 1024 * 1024


# =========================================================
# ALLOWED FILE TYPES
# =========================================================

ALLOWED_EXTENSIONS = {
    "pdf",
    "doc",
    "docx",
    "txt",
    "png",
    "jpg",
    "jpeg",
    "gif",
    "webp",
    "ppt",
    "pptx",
    "xls",
    "xlsx",
    "csv"
}


def allowed_file(filename):

    if not filename:
        return False

    if "." not in filename:
        return False

    extension = filename.rsplit(
        ".",
        1
    )[1].lower()

    return extension in ALLOWED_EXTENSIONS


# =========================================================
# DATABASE
# =========================================================

db = SQLAlchemy(app)


# =========================================================
# USER MODEL
# =========================================================

class User(db.Model):

    __tablename__ = "users"

    id = db.Column(
        db.Integer,
        primary_key=True
    )

    name = db.Column(
        db.String(100),
        nullable=False
    )

    email = db.Column(
        db.String(150),
        unique=True,
        nullable=False
    )

    password = db.Column(
        db.String(255),
        nullable=False
    )

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow
    )


# =========================================================
# MEETING MODEL
# =========================================================

class Meeting(db.Model):

    __tablename__ = "meetings"

    id = db.Column(
        db.Integer,
        primary_key=True
    )

    meeting_id = db.Column(
        db.String(50),
        unique=True,
        nullable=False
    )

    title = db.Column(
        db.String(200),
        nullable=False
    )

    meeting_date = db.Column(
        db.Date,
        nullable=False
    )

    meeting_time = db.Column(
        db.Time,
        nullable=False
    )

    created_by = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False
    )

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow
    )


# =========================================================
# LIVE MEETING DATA MODELS
# =========================================================

class AttendanceSession(db.Model):
    __tablename__ = "attendance_sessions"

    id = db.Column(db.Integer, primary_key=True)
    meeting_id = db.Column(db.String(50), nullable=False, index=True)
    user_id = db.Column(db.Integer, nullable=False, index=True)
    user_name = db.Column(db.String(100), nullable=False)
    socket_id = db.Column(db.String(100), nullable=False)
    joined_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    left_at = db.Column(db.DateTime, nullable=True)


class Quiz(db.Model):
    __tablename__ = "meeting_quizzes"

    id = db.Column(db.Integer, primary_key=True)
    meeting_id = db.Column(db.String(50), nullable=False, index=True)
    question = db.Column(db.Text, nullable=False)
    options_json = db.Column(db.Text, nullable=False)
    correct_index = db.Column(db.Integer, nullable=False)
    created_by = db.Column(db.Integer, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)


class QuizResponse(db.Model):
    __tablename__ = "quiz_responses"

    id = db.Column(db.Integer, primary_key=True)
    quiz_id = db.Column(db.Integer, nullable=False, index=True)
    meeting_id = db.Column(db.String(50), nullable=False, index=True)
    user_id = db.Column(db.Integer, nullable=False)
    user_name = db.Column(db.String(100), nullable=False)
    answer_index = db.Column(db.Integer, nullable=False)
    is_correct = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)


class Poll(db.Model):
    __tablename__ = "meeting_polls"

    id = db.Column(db.Integer, primary_key=True)
    meeting_id = db.Column(db.String(50), nullable=False, index=True)
    question = db.Column(db.Text, nullable=False)
    options_json = db.Column(db.Text, nullable=False)
    created_by = db.Column(db.Integer, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)


class PollVote(db.Model):
    __tablename__ = "poll_votes"

    id = db.Column(db.Integer, primary_key=True)
    poll_id = db.Column(db.Integer, nullable=False, index=True)
    meeting_id = db.Column(db.String(50), nullable=False, index=True)
    user_id = db.Column(db.Integer, nullable=False)
    user_name = db.Column(db.String(100), nullable=False)
    option_index = db.Column(db.Integer, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)


# =========================================================
# HOME
# =========================================================

@app.route("/")
def home():

    return jsonify({
        "success": True,
        "message": "AICTE Meeting Backend is running"
    })


# =========================================================
# TEST DATABASE
# =========================================================

@app.route(
    "/api/test-db",
    methods=["GET"]
)
def test_db():

    try:

        users_count = User.query.count()

        meetings_count = Meeting.query.count()

        return jsonify({

            "success": True,

            "message":
                "Database connected successfully",

            "users":
                users_count,

            "meetings":
                meetings_count

        })

    except Exception as error:

        print(
            "DATABASE TEST ERROR:",
            error
        )

        return jsonify({

            "success": False,

            "message":
                str(error)

        }), 500


# =========================================================
# REGISTER
# =========================================================

@app.route(
    "/api/register",
    methods=["POST"]
)
def register():

    try:

        data = request.get_json()

        if not data:

            return jsonify({

                "success": False,

                "message":
                    "Request data is missing"

            }), 400


        name = data.get(
            "name"
        )

        email = data.get(
            "email"
        )

        password = data.get(
            "password"
        )


        if not name or not email or not password:

            return jsonify({

                "success": False,

                "message":
                    "All fields are required"

            }), 400


        existing_user = User.query.filter_by(
            email=email
        ).first()


        if existing_user:

            return jsonify({

                "success": False,

                "message":
                    "Email already registered"

            }), 400


        new_user = User(

            name=name,

            email=email,

            password=password

        )


        db.session.add(
            new_user
        )

        db.session.commit()


        return jsonify({

            "success": True,

            "message":
                "Registration successful"

        })


    except Exception as error:

        db.session.rollback()

        print(
            "REGISTER ERROR:",
            error
        )

        return jsonify({

            "success": False,

            "message":
                str(error)

        }), 500


# =========================================================
# LOGIN
# =========================================================

@app.route(
    "/api/login",
    methods=["POST"]
)
def login():

    try:

        data = request.get_json()

        if not data:

            return jsonify({

                "success": False,

                "message":
                    "Request data is missing"

            }), 400


        email = data.get(
            "email"
        )

        password = data.get(
            "password"
        )


        if not email or not password:

            return jsonify({

                "success": False,

                "message":
                    "Email and password are required"

            }), 400


        user = User.query.filter_by(
            email=email
        ).first()


        if not user:

            return jsonify({

                "success": False,

                "message":
                    "User not found"

            }), 401


        if user.password != password:

            return jsonify({

                "success": False,

                "message":
                    "Incorrect password"

            }), 401


        return jsonify({

            "success": True,

            "message":
                "Login successful",

            "user": {

                "id":
                    user.id,

                "name":
                    user.name,

                "email":
                    user.email

            }

        })


    except Exception as error:

        print(
            "LOGIN ERROR:",
            error
        )

        return jsonify({

            "success": False,

            "message":
                str(error)

        }), 500


# =========================================================
# GENERATE MEETING ID
# =========================================================

def generate_meeting_id():

    characters = (
        string.ascii_uppercase +
        string.digits
    )


    random_part = "".join(

        random.choice(
            characters
        )

        for _ in range(8)

    )


    return "AICTE-" + random_part


# =========================================================
# CREATE MEETING
# =========================================================

@app.route(
    "/api/create-meeting",
    methods=["POST"]
)
def create_meeting():

    try:

        data = request.get_json()

        if not data:

            return jsonify({

                "success": False,

                "message":
                    "Request data is missing"

            }), 400


        title = data.get(
            "title"
        )

        meeting_date = data.get(
            "meeting_date"
        )

        meeting_time = data.get(
            "meeting_time"
        )

        created_by = data.get(
            "created_by"
        )


        if not title:

            return jsonify({

                "success": False,

                "message":
                    "Meeting title is required"

            }), 400


        if not meeting_date:

            return jsonify({

                "success": False,

                "message":
                    "Meeting date is required"

            }), 400


        if not meeting_time:

            return jsonify({

                "success": False,

                "message":
                    "Meeting time is required"

            }), 400


        if not created_by:

            return jsonify({

                "success": False,

                "message":
                    "User information is missing"

            }), 400


        user = db.session.get(

            User,

            int(created_by)

        )


        if not user:

            return jsonify({

                "success": False,

                "message":
                    "User not found"

            }), 404


        new_meeting_id = (
            generate_meeting_id()
        )


        while Meeting.query.filter_by(
            meeting_id=new_meeting_id
        ).first():

            new_meeting_id = (
                generate_meeting_id()
            )


        date_object = datetime.strptime(

            meeting_date,

            "%Y-%m-%d"

        ).date()


        time_object = datetime.strptime(

            meeting_time,

            "%H:%M"

        ).time()


        new_meeting = Meeting(

            meeting_id=
                new_meeting_id,

            title=
                title,

            meeting_date=
                date_object,

            meeting_time=
                time_object,

            created_by=
                int(created_by)

        )


        db.session.add(
            new_meeting
        )

        db.session.commit()


        return jsonify({

            "success":
                True,

            "message":
                "Meeting created successfully",

            "meeting": {

                "id":
                    new_meeting.id,

                "meeting_id":
                    new_meeting.meeting_id,

                "title":
                    new_meeting.title,

                "meeting_date":
                    str(
                        new_meeting.meeting_date
                    ),

                "meeting_time":
                    str(
                        new_meeting.meeting_time
                    )

            }

        })


    except Exception as error:

        db.session.rollback()

        print(
            "CREATE MEETING ERROR:",
            error
        )

        return jsonify({

            "success":
                False,

            "message":
                str(error)

        }), 500


# =========================================================
# GET USER MEETINGS
# =========================================================

@app.route(
    "/api/meetings/<int:user_id>",
    methods=["GET"]
)
def get_user_meetings(user_id):

    try:

        meetings = Meeting.query.filter_by(

            created_by=
                user_id

        ).order_by(

            Meeting.created_at.desc()

        ).all()


        result = []


        for meeting in meetings:

            result.append({

                "id":
                    meeting.id,

                "meeting_id":
                    meeting.meeting_id,

                "title":
                    meeting.title,

                "meeting_date":
                    str(
                        meeting.meeting_date
                    ),

                "meeting_time":
                    str(
                        meeting.meeting_time
                    ),

                "created_by":
                    meeting.created_by

            })


        return jsonify({

            "success":
                True,

            "meetings":
                result

        })


    except Exception as error:

        print(
            "GET MEETINGS ERROR:",
            error
        )

        return jsonify({

            "success":
                False,

            "message":
                str(error)

        }), 500


# =========================================================
# FIND MEETING BY MEETING ID
# =========================================================

@app.route(
    "/api/meetings/id/<string:meeting_id>",
    methods=["GET"]
)
def get_meeting_by_id(meeting_id):

    try:

        meeting = Meeting.query.filter_by(

            meeting_id=
                meeting_id

        ).first()


        if not meeting:

            return jsonify({

                "success":
                    False,

                "message":
                    "Meeting not found"

            }), 404


        return jsonify({

            "success":
                True,

            "meeting": {

                "id":
                    meeting.id,

                "meeting_id":
                    meeting.meeting_id,

                "title":
                    meeting.title,

                "meeting_date":
                    str(
                        meeting.meeting_date
                    ),

                "meeting_time":
                    str(
                        meeting.meeting_time
                    ),

                "created_by":
                    meeting.created_by

            }

        })


    except Exception as error:

        print(
            "FIND MEETING ERROR:",
            error
        )

        return jsonify({

            "success":
                False,

            "message":
                str(error)

        }), 500


# =========================================================
# AI MEETING SUMMARY
# =========================================================

def split_into_sentences(text):

    cleaned_text = re.sub(

        r"\s+",

        " ",

        text

    ).strip()


    if not cleaned_text:

        return []


    sentences = re.split(

        r"(?<=[.!?])\s+",

        cleaned_text

    )


    return [

        sentence.strip()

        for sentence in sentences

        if sentence.strip()

    ]


# =========================================================
# FIND ACTION ITEMS
# =========================================================

def find_action_items(sentences):

    action_keywords = [

        "action",

        "assigned",

        "task",

        "todo",

        "to do",

        "next step",

        "deadline",

        "should",

        "need to",

        "will",

        "must",

        "responsible"

    ]


    action_items = []


    for sentence in sentences:

        lower_sentence = (
            sentence.lower()
        )


        for keyword in action_keywords:

            if keyword in lower_sentence:

                if sentence not in action_items:

                    action_items.append(
                        sentence
                    )

                break


    return action_items[:5]


# =========================================================
# EXTRACT IMPORTANT TOPICS
# =========================================================

def extract_topics(sentences):

    if not sentences:

        return []


    try:

        vectorizer = TfidfVectorizer(

            stop_words=
                "english"

        )


        matrix = vectorizer.fit_transform(

            sentences

        )


        feature_names = (
            vectorizer.get_feature_names_out()
        )


        term_scores = (
            matrix.sum(
                axis=0
            ).A1
        )


        ranked_terms = (
            term_scores.argsort()[::-1]
        )


        topics = []


        for index in ranked_terms:

            term = (
                feature_names[index]
            )


            if len(term) < 3:

                continue


            if term.isnumeric():

                continue


            if term not in topics:

                topics.append(
                    term
                )


            if len(topics) >= 8:

                break


        return topics


    except Exception as error:

        print(
            "TOPIC EXTRACTION ERROR:",
            error
        )

        return []


# =========================================================
# GENERATE AI SUMMARY
# =========================================================

def generate_ai_summary(

    transcript,

    max_sentences=5

):

    sentences = split_into_sentences(

        transcript

    )


    if not sentences:

        return {

            "summary":
                "",

            "key_points":
                [],

            "topics":
                [],

            "action_items":
                []

        }


    topics = extract_topics(

        sentences

    )


    action_items = find_action_items(

        sentences

    )


    # -----------------------------------------------------
    # SMALL TRANSCRIPT
    # -----------------------------------------------------

    if len(sentences) <= max_sentences:

        return {

            "summary":
                " ".join(
                    sentences
                ),

            "key_points":
                sentences,

            "topics":
                topics,

            "action_items":
                action_items

        }


    try:

        # -------------------------------------------------
        # TF-IDF REPRESENTATION
        # -------------------------------------------------

        vectorizer = TfidfVectorizer(

            stop_words=
                "english"

        )


        sentence_matrix = (
            vectorizer.fit_transform(
                sentences
            )
        )


        # -------------------------------------------------
        # FIND CENTRAL INFORMATION
        # -------------------------------------------------

        centroid = (
            sentence_matrix.mean(
                axis=0
            )
        )


        sentence_scores = (
            cosine_similarity(

                sentence_matrix,

                centroid

            ).ravel()
        )


        # -------------------------------------------------
        # RANK SENTENCES
        # -------------------------------------------------

        ranked_indexes = sorted(

            range(
                len(sentences)
            ),

            key=lambda index:
                sentence_scores[index],

            reverse=True

        )


        # Select important sentences

        selected_indexes = (
            ranked_indexes[
                :max_sentences
            ]
        )


        # Restore original order

        selected_indexes = sorted(

            selected_indexes

        )


        selected_sentences = [

            sentences[index]

            for index
            in selected_indexes

        ]


        # -------------------------------------------------
        # RETURN RESULT
        # -------------------------------------------------

        return {

            "summary":
                " ".join(
                    selected_sentences
                ),

            "key_points":
                selected_sentences,

            "topics":
                topics,

            "action_items":
                action_items

        }


    except Exception as error:

        print(

            "AI SUMMARY GENERATION ERROR:",

            error

        )


        fallback_sentences = (
            sentences[
                :max_sentences
            ]
        )


        return {

            "summary":
                " ".join(
                    fallback_sentences
                ),

            "key_points":
                fallback_sentences,

            "topics":
                topics,

            "action_items":
                action_items

        }


# =========================================================
# AI SUMMARY API
# =========================================================

@app.route(
    "/api/ai-summary",
    methods=["POST"]
)
def ai_summary():

    try:

        data = request.get_json()


        if not data:

            return jsonify({

                "success":
                    False,

                "message":
                    "Request data is missing"

            }), 400


        transcript = data.get(

            "transcript",

            ""

        )


        # Also support "text"

        if not transcript:

            transcript = data.get(

                "text",

                ""

            )


        if (
            not transcript
            or not transcript.strip()
        ):

            return jsonify({

                "success":
                    False,

                "message":
                    "Meeting transcript is required"

            }), 400


        # Maximum input length

        transcript = transcript[
            :100000
        ]


        max_sentences = data.get(

            "max_sentences",

            5

        )


        try:

            max_sentences = int(

                max_sentences

            )

        except (
            TypeError,
            ValueError
        ):

            max_sentences = 5


        if max_sentences < 1:

            max_sentences = 1


        if max_sentences > 10:

            max_sentences = 10


        result = generate_ai_summary(

            transcript,

            max_sentences

        )


        return jsonify({

            "success":
                True,

            "message":
                "AI meeting summary generated successfully",

            "summary":
                result["summary"],

            "key_points":
                result["key_points"],

            "topics":
                result["topics"],

            "action_items":
                result["action_items"]

        })


    except Exception as error:

        print(

            "AI SUMMARY API ERROR:",

            error

        )


        return jsonify({

            "success":
                False,

            "message":
                str(error)

        }), 500


# =========================================================
# FILE UPLOAD
# =========================================================

@app.route(
    "/api/upload-file",
    methods=["POST"]
)
def upload_file():

    try:

        if "file" not in request.files:

            return jsonify({

                "success":
                    False,

                "message":
                    "No file selected"

            }), 400


        file = request.files["file"]


        if not file or not file.filename:

            return jsonify({

                "success":
                    False,

                "message":
                    "No file selected"

            }), 400


        if not allowed_file(
            file.filename
        ):

            return jsonify({

                "success":
                    False,

                "message":
                    "File type is not allowed"

            }), 400


        original_filename = (
            secure_filename(
                file.filename
            )
        )


        if not original_filename:

            return jsonify({

                "success":
                    False,

                "message":
                    "Invalid file name"

            }), 400


        unique_name = (

            uuid.uuid4().hex

            + "_"

            + original_filename

        )


        file_path = os.path.join(

            app.config[
                "UPLOAD_FOLDER"
            ],

            unique_name

        )


        file.save(
            file_path
        )


        file_url = (

            request.host_url.rstrip("/")

            + "/uploads/"

            + unique_name

        )


        file_size = os.path.getsize(

            file_path

        )


        return jsonify({

            "success":
                True,

            "message":
                "File uploaded successfully",

            "file": {

                "name":
                    original_filename,

                "stored_name":
                    unique_name,

                "size":
                    file_size,

                "url":
                    file_url

            }

        })


    except Exception as error:

        print(

            "FILE UPLOAD ERROR:",

            error

        )


        return jsonify({

            "success":
                False,

            "message":
                str(error)

        }), 500


# =========================================================
# SERVE UPLOADED FILES
# =========================================================

@app.route(
    "/uploads/<path:filename>",
    methods=["GET"]
)
def uploaded_file(filename):

    return send_from_directory(

        app.config[
            "UPLOAD_FOLDER"
        ],

        filename

    )


# =========================================================
# SOCKET.IO
# USER JOINS MEETING
# =========================================================

@socketio.on(
    "join-meeting"
)
def handle_join_meeting(data):
    try:
        if not data:
            return

        meeting_id = str(data.get("meetingId") or "").strip()
        user_id = data.get("userId")
        user_name = str(data.get("userName") or "Participant").strip() or "Participant"

        if not meeting_id:
            return

        if not user_id:
            user_id = 0

        room = meeting_id
        meeting = Meeting.query.filter_by(meeting_id=meeting_id).first()
        if not meeting:
            emit("meeting-error", {"message": "Meeting not found."}, to=request.sid)
            return

        join_room(room)

        session = AttendanceSession(
            meeting_id=meeting_id,
            user_id=int(user_id),
            user_name=user_name[:100],
            socket_id=request.sid,
            joined_at=datetime.utcnow()
        )
        db.session.add(session)
        db.session.commit()
        active_attendance[request.sid] = session.id

        emit("user-joined", {
            "userId": request.sid,
            "userName": user_name,
            "userDbId": int(user_id)
        }, to=room, include_self=False)

        emit("attendance-started", {
            "sessionId": session.id,
            "meetingId": meeting_id
        }, to=request.sid)

        # Send currently active quiz/poll to a newly joined participant.
        latest_quiz = Quiz.query.filter_by(meeting_id=meeting_id).order_by(Quiz.id.desc()).first()
        if latest_quiz:
            emit("quiz-created", {
                "id": latest_quiz.id,
                "question": latest_quiz.question,
                "options": json.loads(latest_quiz.options_json),
                "correctIndex": latest_quiz.correct_index if int(user_id) == meeting.created_by else None,
                "createdBy": latest_quiz.created_by
            }, to=request.sid)

        latest_poll = Poll.query.filter_by(meeting_id=meeting_id).order_by(Poll.id.desc()).first()
        if latest_poll:
            emit("poll-created", {
                "id": latest_poll.id,
                "question": latest_poll.question,
                "options": json.loads(latest_poll.options_json),
                "createdBy": latest_poll.created_by
            }, to=request.sid)

        print(f"User {request.sid} ({user_name}) joined meeting {room}")

    except Exception as error:
        db.session.rollback()
        print("JOIN MEETING ERROR:", error)
        emit("meeting-error", {"message": str(error)}, to=request.sid)


# =========================================================
# OFFER
# =========================================================

@socketio.on(
    "offer"
)
def handle_offer(data):

    try:

        if not data:

            return


        target = data.get(

            "target"

        )

        offer = data.get(

            "offer"

        )


        if not target:

            return


        print(

            f"Sending offer from "
            f"{request.sid} to {target}"

        )


        emit(

            "offer",

            {

                "offer":
                    offer,

                "sender":
                    request.sid

            },

            to=target

        )


    except Exception as error:

        print(

            "OFFER ERROR:",

            error

        )


# =========================================================
# ANSWER
# =========================================================

@socketio.on(
    "answer"
)
def handle_answer(data):

    try:

        if not data:

            return


        target = data.get(

            "target"

        )

        answer = data.get(

            "answer"

        )


        if not target:

            return


        print(

            f"Sending answer from "
            f"{request.sid} to {target}"

        )


        emit(

            "answer",

            {

                "answer":
                    answer,

                "sender":
                    request.sid

            },

            to=target

        )


    except Exception as error:

        print(

            "ANSWER ERROR:",

            error

        )


# =========================================================
# ICE CANDIDATE
# =========================================================

@socketio.on(
    "ice-candidate"
)
def handle_ice_candidate(data):

    try:

        if not data:

            return


        target = data.get(

            "target"

        )

        candidate = data.get(

            "candidate"

        )


        if not target:

            return


        emit(

            "ice-candidate",

            {

                "candidate":
                    candidate,

                "sender":
                    request.sid

            },

            to=target

        )


    except Exception as error:

        print(

            "ICE CANDIDATE ERROR:",

            error

        )


# =========================================================
# CHAT MESSAGE
# =========================================================

@socketio.on(
    "chat-message"
)
def handle_chat_message(data):

    try:

        if not data:

            return


        meeting_id = data.get(

            "meetingId"

        )

        message = data.get(

            "message"

        )

        sender_name = data.get(

            "senderName",

            "Participant"

        )


        if not meeting_id:

            return


        if not message:

            return


        room = str(

            meeting_id

        )


        print(

            f"Chat message in "
            f"{room}: {message}"

        )


        emit(

            "chat-message",

            {

                "senderId":
                    request.sid,

                "senderName":
                    sender_name,

                "message":
                    message,

                "time":
                    datetime.now().strftime(
                        "%H:%M"
                    )

            },

            to=room

        )


    except Exception as error:

        print(

            "CHAT ERROR:",

            error

        )


# =========================================================
# REACTION
# =========================================================

@socketio.on(
    "reaction"
)
def handle_reaction(data):

    try:

        if not data:

            return


        meeting_id = data.get(

            "meetingId"

        )

        reaction = data.get(

            "reaction"

        )

        sender_name = data.get(

            "senderName",

            "Participant"

        )


        if not meeting_id:

            return


        if not reaction:

            return


        room = str(

            meeting_id

        )


        emit(

            "reaction",

            {

                "senderId":
                    request.sid,

                "senderName":
                    sender_name,

                "reaction":
                    reaction,

                "time":
                    datetime.now().strftime(
                        "%H:%M"
                    )

            },

            to=room

        )


    except Exception as error:

        print(

            "REACTION ERROR:",

            error

        )


# =========================================================
# FILE SHARING
# =========================================================

@socketio.on(
    "share-file"
)
def handle_share_file(data):

    try:

        if not data:

            return


        meeting_id = data.get(

            "meetingId"

        )

        file_name = data.get(

            "fileName"

        )

        file_url = data.get(

            "fileUrl"

        )

        sender_name = data.get(

            "senderName",

            "Participant"

        )


        if not meeting_id:

            return


        if not file_name:

            return


        if not file_url:

            return


        room = str(

            meeting_id

        )


        print(

            f"File shared in "
            f"{room}: {file_name}"

        )


        emit(

            "file-shared",

            {

                "senderId":
                    request.sid,

                "senderName":
                    sender_name,

                "fileName":
                    file_name,

                "fileUrl":
                    file_url,

                "time":
                    datetime.now().strftime(
                        "%H:%M"
                    )

            },

            to=room

        )


    except Exception as error:

        print(

            "FILE SHARE ERROR:",

            error

        )


# =========================================================
# QUIZ EVENTS
# =========================================================

@socketio.on("quiz-create")
def handle_quiz_create(data):
    try:
        meeting_id = str((data or {}).get("meetingId") or "").strip()
        user_id = int((data or {}).get("userId") or 0)
        question = str((data or {}).get("question") or "").strip()
        options = (data or {}).get("options") or []
        correct_index = int((data or {}).get("correctIndex", 0))
        if not meeting_id or not question or len(options) < 2:
            return
        meeting = Meeting.query.filter_by(meeting_id=meeting_id).first()
        if not meeting or meeting.created_by != user_id:
            emit("quiz-error", {"message": "Only the meeting host can create a quiz."}, to=request.sid)
            return
        quiz = Quiz(meeting_id=meeting_id, question=question, options_json=json.dumps(options[:6]), correct_index=correct_index, created_by=user_id)
        db.session.add(quiz)
        db.session.commit()
        emit("quiz-created", {"id": quiz.id, "question": question, "options": options[:6], "correctIndex": correct_index, "createdBy": user_id}, to=meeting_id)
    except Exception as error:
        db.session.rollback()
        emit("quiz-error", {"message": str(error)}, to=request.sid)

@socketio.on("quiz-answer")
def handle_quiz_answer(data):
    try:
        quiz_id = int((data or {}).get("quizId"))
        meeting_id = str((data or {}).get("meetingId") or "").strip()
        user_id = int((data or {}).get("userId") or 0)
        user_name = str((data or {}).get("userName") or "Participant")
        answer_index = int((data or {}).get("answerIndex"))
        quiz = db.session.get(Quiz, quiz_id)
        if not quiz or quiz.meeting_id != meeting_id:
            return
        existing = QuizResponse.query.filter_by(quiz_id=quiz_id, user_id=user_id).first()
        is_correct = answer_index == quiz.correct_index
        if existing:
            existing.answer_index = answer_index
            existing.is_correct = is_correct
            existing.created_at = datetime.utcnow()
        else:
            db.session.add(QuizResponse(quiz_id=quiz_id, meeting_id=meeting_id, user_id=user_id, user_name=user_name[:100], answer_index=answer_index, is_correct=is_correct))
        db.session.commit()
        counts = [0] * len(json.loads(quiz.options_json))
        for response in QuizResponse.query.filter_by(quiz_id=quiz_id).all():
            if 0 <= response.answer_index < len(counts): counts[response.answer_index] += 1
        emit("quiz-results", {"quizId": quiz_id, "counts": counts, "correctIndex": quiz.correct_index}, to=meeting_id)
    except Exception as error:
        db.session.rollback()
        print("QUIZ ANSWER ERROR:", error)

# =========================================================
# POLL EVENTS
# =========================================================

@socketio.on("poll-create")
def handle_poll_create(data):
    try:
        meeting_id = str((data or {}).get("meetingId") or "").strip()
        user_id = int((data or {}).get("userId") or 0)
        question = str((data or {}).get("question") or "").strip()
        options = (data or {}).get("options") or []
        if not meeting_id or not question or len(options) < 2:
            return
        meeting = Meeting.query.filter_by(meeting_id=meeting_id).first()
        if not meeting or meeting.created_by != user_id:
            emit("poll-error", {"message": "Only the meeting host can create a poll."}, to=request.sid)
            return
        poll = Poll(meeting_id=meeting_id, question=question, options_json=json.dumps(options[:6]), created_by=user_id)
        db.session.add(poll)
        db.session.commit()
        emit("poll-created", {"id": poll.id, "question": question, "options": options[:6], "createdBy": user_id}, to=meeting_id)
    except Exception as error:
        db.session.rollback()
        emit("poll-error", {"message": str(error)}, to=request.sid)

@socketio.on("poll-vote")
def handle_poll_vote(data):
    try:
        poll_id = int((data or {}).get("pollId"))
        meeting_id = str((data or {}).get("meetingId") or "").strip()
        user_id = int((data or {}).get("userId") or 0)
        user_name = str((data or {}).get("userName") or "Participant")
        option_index = int((data or {}).get("optionIndex"))
        poll = db.session.get(Poll, poll_id)
        if not poll or poll.meeting_id != meeting_id: return
        existing = PollVote.query.filter_by(poll_id=poll_id, user_id=user_id).first()
        if existing:
            existing.option_index = option_index
            existing.created_at = datetime.utcnow()
        else:
            db.session.add(PollVote(poll_id=poll_id, meeting_id=meeting_id, user_id=user_id, user_name=user_name[:100], option_index=option_index))
        db.session.commit()
        counts = [0] * len(json.loads(poll.options_json))
        for vote in PollVote.query.filter_by(poll_id=poll_id).all():
            if 0 <= vote.option_index < len(counts): counts[vote.option_index] += 1
        emit("poll-results", {"pollId": poll_id, "counts": counts}, to=meeting_id)
    except Exception as error:
        db.session.rollback()
        print("POLL VOTE ERROR:", error)


@socketio.on("meeting-ended")
def handle_meeting_ended(data):
    try:
        meeting_id = str((data or {}).get("meetingId") or "").strip()
        if meeting_id:
            emit("meeting-ended", {"meetingId": meeting_id}, to=meeting_id, include_self=False)
    except Exception as error:
        print("MEETING ENDED EVENT ERROR:", error)


# =========================================================
# LEAVE MEETING
# =========================================================

@socketio.on(
    "leave-meeting"
)
def handle_leave_meeting(data):
    try:
        meeting_id = str((data or {}).get("meetingId") or "").strip()
        session_id = active_attendance.pop(request.sid, None)
        if session_id:
            session = db.session.get(AttendanceSession, session_id)
            if session and not session.left_at:
                session.left_at = datetime.utcnow()
                db.session.commit()

        if meeting_id:
            room = meeting_id
            leave_room(room)
            emit("user-left", {"userId": request.sid}, to=room, include_self=False)
            print(f"User {request.sid} left meeting {room}")
    except Exception as error:
        db.session.rollback()
        print("LEAVE MEETING ERROR:", error)


# =========================================================
# DISCONNECT
# =========================================================

@socketio.on(
    "disconnect"
)
def handle_disconnect():
    try:
        session_id = active_attendance.pop(request.sid, None)
        if session_id:
            session = db.session.get(AttendanceSession, session_id)
            if session and not session.left_at:
                session.left_at = datetime.utcnow()
                db.session.commit()
    except Exception as error:
        db.session.rollback()
        print("DISCONNECT ATTENDANCE ERROR:", error)

    print(f"User {request.sid} disconnected")


# =========================================================
# LIVE ATTENDANCE
# =========================================================

@app.route("/api/meetings/<string:meeting_id>/attendance", methods=["GET"])
def get_meeting_attendance(meeting_id):
    try:
        meeting = Meeting.query.filter_by(meeting_id=meeting_id).first()

        if not meeting:
            return jsonify({"success": False, "message": "Meeting not found."}), 404

        now = datetime.utcnow()
        sessions = (
            AttendanceSession.query
            .filter_by(meeting_id=meeting_id)
            .order_by(AttendanceSession.joined_at.asc())
            .all()
        )

        people = {}

        for session in sessions:
            key = session.user_id
            item = people.setdefault(
                key,
                {
                    "user_id": key,
                    "name": session.user_name,
                    "login_count": 0,
                    "logout_count": 0,
                    "total_seconds": 0
                }
            )

            item["login_count"] += 1

            if session.left_at:
                item["logout_count"] += 1
                end_time = session.left_at
            else:
                end_time = now

            item["total_seconds"] += max(
                0,
                int((end_time - session.joined_at).total_seconds())
            )

        return jsonify({
            "success": True,
            "attendance": list(people.values())
        })

    except Exception as error:
        print("ATTENDANCE ERROR:", error)
        return jsonify({
            "success": False,
            "message": "Unable to load attendance."
        }), 500


# =========================================================
# END MEETING + PDF SUMMARY
# =========================================================

@app.route("/api/meetings/<string:meeting_id>/end", methods=["POST"])
def end_meeting(meeting_id):
    try:
        data = request.get_json() or {}
        user_id = int(data.get("user_id") or 0)
        meeting = Meeting.query.filter_by(meeting_id=meeting_id).first()
        if not meeting:
            return jsonify({"success": False, "message": "Meeting not found."}), 404
        if meeting.created_by != user_id:
            return jsonify({"success": False, "message": "Only the meeting host can end this meeting."}), 403
        if canvas is None:
            return jsonify({"success": False, "message": "PDF support is missing. Run: pip install reportlab"}), 500

        now = datetime.utcnow()
        for session in AttendanceSession.query.filter_by(meeting_id=meeting_id).all():
            if not session.left_at:
                session.left_at = now
        db.session.commit()

        sessions = AttendanceSession.query.filter_by(meeting_id=meeting_id).order_by(AttendanceSession.joined_at.asc()).all()
        people = {}
        for session in sessions:
            key = session.user_id
            duration = ((session.left_at or now) - session.joined_at).total_seconds()
            item = people.setdefault(key, {"name": session.user_name, "joins": 0, "duration": 0})
            item["joins"] += 1
            item["duration"] += max(0, int(duration))

        quizzes = Quiz.query.filter_by(meeting_id=meeting_id).order_by(Quiz.id.asc()).all()
        polls = Poll.query.filter_by(meeting_id=meeting_id).order_by(Poll.id.asc()).all()
        transcript = str(data.get("transcript") or "")[:100000]
        ai = generate_ai_summary(transcript) if transcript.strip() else {"summary":"", "key_points":[], "topics":[], "action_items":[]}

        filename = f"AICTE-{meeting_id}-summary.pdf"
        path = os.path.join(UPLOAD_FOLDER, filename)
        pdf = canvas.Canvas(path, pagesize=A4)
        width, height = A4
        y = height - 45
        pdf.setTitle(f"AICTE Meeting Summary - {meeting_id}")
        pdf.setFont("Helvetica-Bold", 18)
        pdf.drawString(40, y, "AICTE Meeting Summary")
        y -= 28
        pdf.setFont("Helvetica", 10)
        for line in [f"Meeting ID: {meeting_id}", f"Title: {meeting.title}", f"Generated: {now.strftime('%Y-%m-%d %H:%M UTC')}", f"Unique participants: {len(people)}"]:
            pdf.drawString(40, y, line); y -= 16

        def wrap(text, max_chars=95):
            words = str(text).split(); lines=[]; cur=""
            for word in words:
                if len(cur)+len(word)+1 > max_chars:
                    lines.append(cur); cur=word
                else: cur=(cur+" "+word).strip()
            if cur: lines.append(cur)
            return lines
        def section(title):
            nonlocal y
            y -= 8
            if y < 70: pdf.showPage(); y=height-45
            pdf.setFont("Helvetica-Bold", 13); pdf.drawString(40,y,title); y-=18; pdf.setFont("Helvetica",10)
        def lines(items):
            nonlocal y
            for item in items:
                for part in wrap(item):
                    if y < 55: pdf.showPage(); y=height-45; pdf.setFont("Helvetica",10)
                    pdf.drawString(50,y,"• "+part); y-=14

        section("Summary")
        lines([ai.get("summary") or "No transcript summary was available."])
        section("Key Points")
        lines(ai.get("key_points") or ["No key points recorded."])
        section("Action Items")
        lines(ai.get("action_items") or ["No action items detected."])
        section("Attendance")
        lines([f"{v['name']}: {v['joins']} join(s), {v['duration']//60} min {v['duration']%60} sec total" for v in people.values()] or ["No attendance records."])
        section("Quizzes")
        for quiz in quizzes:
            responses=QuizResponse.query.filter_by(quiz_id=quiz.id).all()
            correct=sum(1 for r in responses if r.is_correct)
            lines([f"{quiz.question} — {len(responses)} response(s), {correct} correct"])
        section("Polls")
        for poll in polls:
            opts=json.loads(poll.options_json); votes=PollVote.query.filter_by(poll_id=poll.id).all(); counts=[0]*len(opts)
            for vote in votes:
                if 0 <= vote.option_index < len(counts): counts[vote.option_index]+=1
            lines([f"{poll.question}: " + ", ".join(f"{opts[i]}={counts[i]}" for i in range(len(opts)))])
        pdf.save()

        return jsonify({"success": True, "message": "Meeting ended and PDF generated.", "pdf_url": f"{request.host_url.rstrip('/')}/uploads/{filename}", "filename": filename})
    except Exception as error:
        db.session.rollback()
        print("END MEETING ERROR:", error)
        return jsonify({"success": False, "message": str(error)}), 500


# =========================================================
# CREATE DATABASE TABLES
# =========================================================

with app.app_context():

    db.create_all()


# =========================================================
# START SERVER
# =========================================================

if __name__ == "__main__":
    socketio.run(
        app,
        host="0.0.0.0",
        port=5000,
        debug=True,
        allow_unsafe_werkzeug=True
    )