# AICTE Meeting System

A web-based video conferencing platform designed for students, teachers, and educational institutions to conduct interactive online meetings.

## Features

- User registration and login.
- Create meetings with unique Meeting IDs.
- Join meetings using a shared Meeting ID.
- Real-time audio and video communication.
- Live polls and quizzes.
- Participant reactions.
- Participant attendance.
- Real-time communication and collaboration.

## Technologies Used

- **Frontend:** React.js, Vite, HTML, CSS, JavaScript
- **Backend:** Python, Flask
- **Real-Time Communication:** Flask-SocketIO, WebRTC
- **Database:** MySQL (Aiven)
- **Deployment:** Vercel (Frontend), Render (Backend)

## Installation

**1. Clone the repository**

```bash
git clone https://github.com/ontimmittasneha/AICTE-Meeting-System.git
cd AICTE-Meeting-System
```

**2. Setup the backend**

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Configure your database environment variables before starting the backend.

**3. Setup the frontend**

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

**4. Open the application**

Visit `http://localhost:5173` in your browser.

## Deployment

- Frontend: Vercel
- Backend: Render
- Database: Aiven MySQL

## Project Objective

To provide an accessible and interactive online meeting platform that combines video conferencing, meeting management, and real-time participant engagement in one application.
