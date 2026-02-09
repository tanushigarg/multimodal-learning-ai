import React, { useState } from "react";
import axios from "axios";
import "./ChatBox.css"; 

function ChatBox({ videoName }) {
  const [query, setQuery] = useState("");
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);

  const askQuery = async () => {
    if (!query.trim()) return;

    setLoading(true);
    setResponse("");

    try {
      const res = await axios.post("http://localhost:5005/askQuery", {
        video_name: videoName,
        query,
      });

      setResponse(res.data.answer);
    } catch (error) {
      setResponse("Failed to get response. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
      <div className="chat-box">
        <textarea
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask something about the video..."
        />
        <button disabled={loading} onClick={askQuery}>
          Send
        </button>

        {loading && (
          <div className="loader">
            <div className="loader-icon"></div>
            <div>Loading...</div>
          </div>
        )}

        {response && <div className="response">{response}</div>}
      </div>
  );
}

export default ChatBox;
