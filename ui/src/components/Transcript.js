import React, { useEffect, useState } from "react";
import axios from "axios";

function Transcript({ videoName }) {
  const [transcript, setTranscript] = useState("");

  useEffect(() => {
    axios.get(`http://localhost:5005/subtitles/${videoName}.txt`).then((res) => {
      setTranscript(res.data);
    });
  }, [videoName]);

  return (
    <div className="transcript-box">
      <textarea
        className="transcript-textarea"
        value={transcript}
        readOnly
      />
    </div>
  );
}

export default Transcript;
