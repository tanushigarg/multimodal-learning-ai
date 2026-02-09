/*VideoPlayer.js*/

import React from "react";

function VideoPlayer({ videoName }) {
  return (
    <div className="video-frame">
      <video width="100%" height="360" controls>
        <source src={`http://localhost:5005/videos/${videoName}.mp4`} type="video/mp4" />
        Your browser does not support the video tag.
      </video>
    </div>
  );
}

export default VideoPlayer;
