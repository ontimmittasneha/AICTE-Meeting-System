
import { useState } from "react";
import "./JoinMeeting.css";

function JoinMeeting() {
  const [meetingId, setMeetingId] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleJoinMeeting = async (event) => {
    event.preventDefault();

    const id = meetingId.trim();

    if (!id) {
      setMessage("Please enter a Meeting ID.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(
        `https://identified-aids-moderator-adjustable.trycloudflare.com/api/meetings/id/${encodeURIComponent(id)}`
      );

      if (!response.ok) {
        throw new Error("Meeting request failed");
      }

      const data = await response.json();

      if (!data.success) {
        setMessage(data.message || "Meeting not found.");
        setLoading(false);
        return;
      }

      localStorage.setItem(
        "currentMeeting",
        JSON.stringify(data.meeting)
      );

      localStorage.setItem("meetingId", id);

      window.location.href = `/meeting?meetingId=${encodeURIComponent(id)}`;
    } catch (error) {
      console.error("Join meeting error:", error);

      setMessage(
        "Cannot connect to backend. Make sure the Flask server is running."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="join-meeting-page">
      <div className="join-meeting-card">

        <button
          type="button"
          className="back-button"
          onClick={() => {
            window.location.href = "/dashboard";
          }}
        >
          ← Back to Dashboard
        </button>

        <div className="join-meeting-icon">
          🚀
        </div>

        <h1>Join Meeting</h1>

        <p className="join-subtitle">
          Enter the Meeting ID to join your AICTE meeting
        </p>

        <form onSubmit={handleJoinMeeting}>
          <div className="input-group">

            <label htmlFor="meetingId">
              Meeting ID
            </label>

            <input
              id="meetingId"
              type="text"
              placeholder="Enter Meeting ID"
              value={meetingId}
              onChange={(event) =>
                setMeetingId(event.target.value)
              }
              required
            />

          </div>

          <button
            type="submit"
            className="join-button"
            disabled={loading}
          >
            {loading ? "Joining..." : "Join Meeting"}
          </button>
        </form>

        {message && (
          <div className="join-message">
            {message}
          </div>
        )}

      </div>
    </div>
  );
}

export default JoinMeeting;
