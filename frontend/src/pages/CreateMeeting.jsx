import { useState } from "react";
import "./CreateMeeting.css";

function CreateMeeting() {

  const [title, setTitle] = useState("");
  const [meetingDate, setMeetingDate] = useState("");
  const [meetingTime, setMeetingTime] = useState("");

  const [message, setMessage] = useState("");
  const [meeting, setMeeting] = useState(null);

  const [loading, setLoading] = useState(false);


  const handleCreateMeeting = async (e) => {

    e.preventDefault();

    setMessage("");
    setMeeting(null);
    setLoading(true);


    try {

      const storedUser =
        localStorage.getItem("user");


      if (!storedUser) {

        setMessage(
          "Please login first."
        );

        setLoading(false);

        return;
      }


      const user =
        JSON.parse(storedUser);


      const response = await fetch(
        "https://identified-aids-moderator-adjustable.trycloudflare.com/api/create-meeting",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({

            title: title,

            meeting_date: meetingDate,

            meeting_time: meetingTime,

            created_by: user.id,

          }),
        }
      );


      const data =
        await response.json();


      if (data.success) {

        setMessage(
          data.message
        );

        setMeeting(
          data.meeting
        );


        setTitle("");
        setMeetingDate("");
        setMeetingTime("");

      } else {

        setMessage(
          data.message
        );

      }


    } catch (error) {

      console.error(error);

      setMessage(
        "Cannot connect to backend. Make sure Flask is running."
      );

    }


    setLoading(false);

  };


  return (

    <div className="create-meeting-page">


      <div className="create-meeting-card">


        <button
          className="back-button"
          onClick={() => {
            window.location.href =
              "/dashboard";
          }}
        >
          ← Back to Dashboard
        </button>


        <div className="meeting-icon">
          📅
        </div>


        <h1>
          Create Meeting
        </h1>


        <p className="meeting-subtitle">
          Schedule a new AICTE online meeting
        </p>


        <form
          onSubmit={handleCreateMeeting}
        >


          {/* Title */}

          <div className="input-group">

            <label>
              Meeting Title
            </label>

            <input
              type="text"
              placeholder="Enter meeting title"
              value={title}
              onChange={(e) =>
                setTitle(e.target.value)
              }
              required
            />

          </div>


          {/* Date */}

          <div className="input-group">

            <label>
              Meeting Date
            </label>

            <input
              type="date"
              value={meetingDate}
              onChange={(e) =>
                setMeetingDate(
                  e.target.value
                )
              }
              required
            />

          </div>


          {/* Time */}

          <div className="input-group">

            <label>
              Meeting Time
            </label>

            <input
              type="time"
              value={meetingTime}
              onChange={(e) =>
                setMeetingTime(
                  e.target.value
                )
              }
              required
            />

          </div>


          {/* Button */}

          <button
            type="submit"
            className="create-button"
            disabled={loading}
          >

            {loading
              ? "Creating..."
              : "Create Meeting"}

          </button>


        </form>


        {/* Message */}

        {message && (

          <p className="meeting-message">
            {message}
          </p>

        )}


        {/* Meeting Details */}

        {meeting && (

          <div className="meeting-result">


            <h2>
              Meeting Created 🎉
            </h2>


            <p>
              Your Meeting ID is:
            </p>


            <div className="meeting-id">

              {meeting.meeting_id}

            </div>


            <div className="meeting-details">

              <p>
                <strong>
                  Title:
                </strong>{" "}
                {meeting.title}
              </p>


              <p>
                <strong>
                  Date:
                </strong>{" "}
                {meeting.meeting_date}
              </p>


              <p>
                <strong>
                  Time:
                </strong>{" "}
                {meeting.meeting_time}
              </p>

            </div>


            <p className="share-text">

              Share this Meeting ID
              with participants.

            </p>


          </div>

        )}

      </div>

    </div>

  );
}

export default CreateMeeting;