// import React, { useState, useEffect } from "react";
// import VideoPlayer from "./VideoPlayer";
// import Transcript from "./Transcript";
// import ChatBox from "./ChatBox";
// import axios from "axios";
// import "./PlaylistView.css";
// // Quiz component will be dynamically required if needed
// // import Quiz from "./Quiz"; 

// function PlaylistView({ playlist, playlistName, onBack, username, initialProgress, onProgressUpdate }) {
//   const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
//   const [activeTab, setActiveTab] = useState("video");
//   const [progress, setProgress] = useState(initialProgress || {});
//   const [videoError, setVideoError] = useState(null);
//   const [transcriptError, setTranscriptError] = useState(null);
//   const [isLoading, setIsLoading] = useState(true);
//   const [loadingQuiz, setLoadingQuiz] = useState(false); // Renamed for clarity
//   const [quiz, setQuiz] = useState(null);
//   const [showQuiz, setShowQuiz] = useState(false);
  
//   const getCleanVideoName = (videoNameWithExtension) => {
//     // Removes .mp4 and also handles cases where it might already be clean
//     return videoNameWithExtension ? String(videoNameWithExtension).replace(/\.mp4$/, "") : "";
//   };

//   // currentVideo will be like "video1.mp4" or "video1"
//   const currentVideoWithPossibleExtension = playlist[currentVideoIndex]; 
//   // cleanVideoName will always be like "video1"
//   const cleanVideoName = getCleanVideoName(currentVideoWithPossibleExtension); 
  
//   useEffect(() => {
//     const findStartIndex = () => {
//       if (!playlist || playlist.length === 0) return 0;
//       for (let i = 0; i < playlist.length; i++) {
//         const video = playlist[i];
//         const cleanName = getCleanVideoName(video);
//         if (!progress[cleanName] || progress[cleanName].progress < 1) {
//           return i;
//         }
//       }
//       return 0; 
//     };
    
//     if (playlist && playlist.length > 0) {
//       const startIndex = findStartIndex();
//       console.log(`[PlaylistView] Initializing. Playlist length: ${playlist.length}, Start index: ${startIndex}`);
//       setCurrentVideoIndex(startIndex);
//       setIsLoading(false);
//     } else {
//       setIsLoading(false); // Stop loading if playlist is empty
//     }
//   }, [playlist, progress]); // Removed getCleanVideoName from deps as it's stable

//   useEffect(() => {
//     setVideoError(null);
//     setTranscriptError(null);
//     setActiveTab("video");
//     setShowQuiz(false);
//     setQuiz(null);
    
//     if (cleanVideoName) { // Check if cleanVideoName is valid
//       console.log("[PlaylistView] Current video changed to:", cleanVideoName);
//     }
//   }, [currentVideoIndex, cleanVideoName]); // cleanVideoName will update when currentVideoIndex changes
  
//   const handleNextVideo = () => {
//     if (currentVideoIndex < playlist.length - 1) {
//       setCurrentVideoIndex(currentVideoIndex + 1);
//     }
//   };
  
//   const handlePreviousVideo = () => {
//     if (currentVideoIndex > 0) {
//       setCurrentVideoIndex(currentVideoIndex - 1);
//     }
//   };
  
//   const handleVideoProgress = (videoProgress) => {
//     if (!cleanVideoName) return; // Ensure we have a valid video name
    
//     onProgressUpdate(cleanVideoName, videoProgress); // cleanVideoName is already without .mp4
    
//     setProgress(prev => ({
//       ...prev,
//       [cleanVideoName]: {
//         progress: videoProgress,
//         last_watched: new Date().toISOString()
//       }
//     }));
    
//     if (videoProgress >= 0.98 && currentVideoIndex < playlist.length - 1) {
//       setTimeout(() => {
//         handleNextVideo();
//       }, 1500);
//     }
//   };

//   const handleTabChange = (tab) => {
//     if (tab === "video") setTranscriptError(null);
//     else setVideoError(null);
//     setActiveTab(tab);
//   };

//   const handleError = (error, type) => {
//     console.error(`[PlaylistView] Error loading ${type} for ${cleanVideoName}:`, error);
//     if (type === "video") setVideoError(`Failed to load video. ${error.message || ""}`);
//     else if (type === "transcript") setTranscriptError(`Failed to load transcript. ${error.message || ""}`);
//   };
  
//   const handleGenerateQuiz = async () => {
//     if (!cleanVideoName) {
//         alert("Cannot generate quiz. Video name is missing.");
//         return;
//     }
//     console.log(`[PlaylistView] Attempting to get quiz for: ${cleanVideoName}`);
//     setLoadingQuiz(true);
//     setQuiz(null); // Reset previous quiz
//     setShowQuiz(false); // Hide previous quiz view
//     try {
//       // Changed endpoint to /getQuiz and method to POST
//       const res = await axios.post("http://localhost:5005/getQuiz", {
//         // username, // Keep if your /getQuiz endpoint uses it (e.g., for logging)
//         video_name: cleanVideoName,
//       });
//       if (res.data && res.data.success && res.data.quiz) {
//         console.log(`[PlaylistView] Quiz received for ${cleanVideoName}:`, res.data.quiz);
//         setQuiz(res.data.quiz);
//         setShowQuiz(true);
//       } else {
//         console.error(`[PlaylistView] Failed to get quiz for ${cleanVideoName}:`, res.data.error);
//         alert(res.data.error || "Quiz data not found or error in response.");
//       }
//     } catch (err) {
//       console.error(`[PlaylistView] Error getting quiz for ${cleanVideoName}:`, err);
//       alert(err.response?.data?.error || "Failed to get quiz. The question bank might not be available.");
//     } finally {
//       setLoadingQuiz(false);
//     }
//   };

//   const handleQuizBack = () => {
//     setShowQuiz(false);
//     setQuiz(null); // Clear quiz data
//   };
  
//   if (isLoading) {
//     return (
//       <div className="playlist-view">
//         <div className="playlist-header">
//           <button className="back-button" onClick={onBack}> Back </button>
//           <h1>{playlistName}</h1> {/* Simplified, playlistName should be just the name */}
//         </div>
//         <div className="loading-container"><div className="loading-spinner"></div><p>Loading playlist...</p></div>
//       </div>
//     );
//   }

//   if (!playlist || playlist.length === 0) {
//     return (
//       <div className="playlist-view">
//         <div className="playlist-header">
//           <button className="back-button" onClick={onBack}>Back </button>
//           <h1>{playlistName}</h1>
//         </div>
//         <div className="empty-playlist-message"><p>This playlist is empty.</p></div>
//       </div>
//     );
//   }

//   // Dynamically import Quiz component only when needed
//   if (showQuiz && quiz) {
//     const Quiz = require("./Quiz").default; // Assuming Quiz.js is in the same folder
//     return (
//       <Quiz 
//         questions={quiz} 
//         onBack={handleQuizBack} 
//         username={username}
//         videoName={cleanVideoName} // Pass the clean video name
//       />
//     );
//   }
  
//   return (
//     <div className="playlist-view">
//       <div className="playlist-header">
//         <button className="back-button" onClick={onBack}> Back </button>
//         <div className="playlist-title-container">
//             <h1>{playlistName}</h1>
//             {cleanVideoName && <h2 className="current-video-title">Now Playing: {cleanVideoName.replace(/_/g, ' ')}</h2>} 
//         </div>
//         <div className="playlist-progress">
//           Video {currentVideoIndex + 1} of {playlist.length}
//         </div>
//       </div>
      
//       <div className="playlist-content">
//         <div className="video-section">
//           <div className="video-transcript-toggle">
//             <button className={activeTab === "video" ? "active" : ""} onClick={() => handleTabChange("video")}>Video</button>
//             <button className={activeTab === "transcript" ? "active" : ""} onClick={() => handleTabChange("transcript")}>Transcript</button>
//           </div>
          
          
//           {activeTab === "video" ? (
//             videoError ? (
//               <div className="error-container"><p>{videoError}</p><button onClick={() => setVideoError(null)}>Try Again</button></div>
//             ) : (
//               <>
//                 <VideoPlayer 
//                   key={`video-${cleanVideoName}`} 
//                   videoName={cleanVideoName} 
//                   onProgressUpdate={handleVideoProgress}
//                   onError={(error) => handleError(error, "video")}
//                 />
//                 {!videoError && cleanVideoName && ( // Ensure cleanVideoName is available
//                   <div className="quiz-button-loader-container">
//                     <button className="generate-quiz-button" onClick={handleGenerateQuiz} disabled={loadingQuiz}>
//                       {loadingQuiz ? "Loading Quiz..." : "Take Quiz"}
//                     </button>
//                     {loadingQuiz && <div className="loader inline-loader"><div className="loader-icon"></div><span>Loading quiz...</span></div>}
//                   </div>
//                 )}
//               </>
//             )
//           ) : (
//             transcriptError ? (
//               <div className="error-container"><p>{transcriptError}</p><button onClick={() => setTranscriptError(null)}>Try Again</button></div>
//             ) : (
//               <Transcript 
//                 key={`transcript-${cleanVideoName}`} 
//                 videoName={cleanVideoName}
//                 onError={(error) => handleError(error, "transcript")}
//               />
//             )
//           )}
//         </div>
        
//         <div className="chat-section">
//           <ChatBox key={`chat-${cleanVideoName}`} videoName={cleanVideoName} username={username} /> {/* Added username to ChatBox if needed */}
//         </div>
//       </div>
      
//       <div className="playlist-controls">
//         <button className="playlist-button previous" onClick={handlePreviousVideo} disabled={currentVideoIndex === 0}> ← Previous </button>
//         <div className="playlist-navigation">
//           {playlist.map((videoItem, index) => {
//             const navCleanName = getCleanVideoName(videoItem);
//             return (
//               <div 
//                 key={index} // Using index as key if videoItem might not be unique string
//                 className={`playlist-dot ${index === currentVideoIndex ? 'active' : ''} ${progress[navCleanName] && progress[navCleanName].progress >= 0.98 ? 'completed' : ''}`}
//                 onClick={() => setCurrentVideoIndex(index)}
//                 title={navCleanName.replace(/_/g, ' ')} // Show cleaned name on hover
//               />
//             );
//           })}
//         </div>
//         <button className="playlist-button next" onClick={handleNextVideo} disabled={currentVideoIndex === playlist.length - 1}>Next →</button>
//       </div>
//     </div>
//   );
// }

// export default PlaylistView;



import React, { useState, useEffect } from "react";
import VideoPlayer from "./VideoPlayer";
import Transcript from "./Transcript";
import ChatBox from "./ChatBox";
import axios from "axios";
import "./PlaylistView.css";
// import Quiz from "./Quiz"; // Dynamically imported if needed

function PlaylistView({ playlist, playlistName, onBack, username }) { // REMOVED: initialProgress and onProgressUpdate props
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const [activeTab, setActiveTab] = useState("video");
  const [videoError, setVideoError] = useState(null);
  const [transcriptError, setTranscriptError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingQuiz, setLoadingQuiz] = useState(false);
  const [quiz, setQuiz] = useState(null);
  const [showQuiz, setShowQuiz] = useState(false);

  const getCleanVideoName = (videoNameWithExtension) => {
    return videoNameWithExtension ? String(videoNameWithExtension).replace(/\.mp4$/, "") : "";
  };

  const currentVideoWithPossibleExtension = playlist[currentVideoIndex];
  const cleanVideoName = getCleanVideoName(currentVideoWithPossibleExtension);

  useEffect(() => {
    // Simplified effect: Always start from the first video.
    if (playlist && playlist.length > 0) {
      setCurrentVideoIndex(0);
      setIsLoading(false);
    } else {
      setIsLoading(false);
    }
  }, [playlist]);

  useEffect(() => {
    setVideoError(null);
    setTranscriptError(null);
    setActiveTab("video");
    setShowQuiz(false);
    setQuiz(null);

    if (cleanVideoName) {
      console.log("[PlaylistView] Current video changed to:", cleanVideoName);
    }
  }, [currentVideoIndex, cleanVideoName]);

  const handleNextVideo = () => {
    if (currentVideoIndex < playlist.length - 1) {
      setCurrentVideoIndex(currentVideoIndex + 1);
    }
  };

  const handlePreviousVideo = () => {
    if (currentVideoIndex > 0) {
      setCurrentVideoIndex(currentVideoIndex - 1);
    }
  };

  // REMOVED: handleVideoProgress function is no longer needed.

  const handleTabChange = (tab) => {
    setActiveTab(tab);
  };

  const handleError = (error, type) => {
    console.error(`[PlaylistView] Error loading ${type} for ${cleanVideoName}:`, error);
    if (type === "video") setVideoError(`Failed to load video. ${error.message || ""}`);
    else if (type === "transcript") setTranscriptError(`Failed to load transcript. ${error.message || ""}`);
  };

  const handleGenerateQuiz = async () => {
    if (!cleanVideoName) {
      alert("Cannot generate quiz. Video name is missing.");
      return;
    }
    setLoadingQuiz(true);
    setQuiz(null);
    setShowQuiz(false);
    try {
      const res = await axios.post("http://localhost:5005/getQuiz", {
        video_name: cleanVideoName,
      });
      if (res.data?.success && res.data.quiz) {
        setQuiz(res.data.quiz);
        setShowQuiz(true);
      } else {
        alert(res.data.error || "Quiz data not found or error in response.");
      }
    } catch (err) {
      alert(err.response?.data?.error || "Failed to get quiz. The question bank might not be available.");
    } finally {
      setLoadingQuiz(false);
    }
  };

  const handleQuizBack = () => {
    setShowQuiz(false);
    setQuiz(null);
  };

  if (isLoading) {
    return (
      <div className="playlist-view">
        <div className="playlist-header">
          <button className="back-button" onClick={onBack}> Back </button>
          <h1>{playlistName}</h1>
        </div>
        <div className="loading-container"><div className="loading-spinner"></div><p>Loading playlist...</p></div>
      </div>
    );
  }

  if (!playlist || playlist.length === 0) {
    return (
      <div className="playlist-view">
        <div className="playlist-header">
          <button className="back-button" onClick={onBack}>Back </button>
          <h1>{playlistName}</h1>
        </div>
        <div className="empty-playlist-message"><p>This playlist is empty.</p></div>
      </div>
    );
  }

  if (showQuiz && quiz) {
    const Quiz = require("./Quiz").default;
    return (
      <Quiz
        questions={quiz}
        onBack={handleQuizBack}
        username={username}
        videoName={cleanVideoName}
      />
    );
  }

  return (
    <div className="playlist-view">
      <div className="playlist-header">
        <button className="back-button" onClick={onBack}> Back </button>
        <div className="playlist-title-container">
            <h1>{playlistName}</h1>
            {cleanVideoName && <h2 className="current-video-title">Now Playing: {cleanVideoName.replace(/_/g, ' ')}</h2>}
        </div>
        <div className="playlist-progress">
          Video {currentVideoIndex + 1} of {playlist.length}
        </div>
      </div>

      <div className="playlist-content">
        <div className="video-section">
          <div className="video-transcript-toggle">
            <button className={activeTab === "video" ? "active" : ""} onClick={() => handleTabChange("video")}>Video</button>
            <button className={activeTab === "transcript" ? "active" : ""} onClick={() => handleTabChange("transcript")}>Transcript</button>
          </div>

          {activeTab === "video" ? (
            videoError ? (
              <div className="error-container"><p>{videoError}</p><button onClick={() => setVideoError(null)}>Try Again</button></div>
            ) : (
              <>
                <VideoPlayer
                  key={`video-${cleanVideoName}`}
                  videoName={cleanVideoName}
                  // REMOVED: onProgressUpdate prop is gone
                  onError={(error) => handleError(error, "video")}
                />
                {!videoError && cleanVideoName && (
                  <div className="quiz-button-loader-container">
                    <button className="generate-quiz-button" onClick={handleGenerateQuiz} disabled={loadingQuiz}>
                      {loadingQuiz ? "Loading Quiz..." : "Take Quiz"}
                    </button>
                    {loadingQuiz && <div className="loader inline-loader"><div className="loader-icon"></div><span>Loading quiz...</span></div>}
                  </div>
                )}
              </>
            )
          ) : (
            transcriptError ? (
              <div className="error-container"><p>{transcriptError}</p><button onClick={() => setTranscriptError(null)}>Try Again</button></div>
            ) : (
              <Transcript
                key={`transcript-${cleanVideoName}`}
                videoName={cleanVideoName}
                onError={(error) => handleError(error, "transcript")}
              />
            )
          )}
        </div>

        <div className="chat-section">
          <ChatBox key={`chat-${cleanVideoName}`} videoName={cleanVideoName} username={username} />
        </div>
      </div>

      <div className="playlist-controls">
        <button className="playlist-button previous" onClick={handlePreviousVideo} disabled={currentVideoIndex === 0}> ← Previous </button>
        <div className="playlist-navigation">
          {playlist.map((videoItem, index) => {
            const navCleanName = getCleanVideoName(videoItem);
            return (
              <div
                key={index}
                // REMOVED: 'completed' class logic is gone
                className={`playlist-dot ${index === currentVideoIndex ? 'active' : ''}`}
                onClick={() => setCurrentVideoIndex(index)}
                title={navCleanName.replace(/_/g, ' ')}
              />
            );
          })}
        </div>
        <button className="playlist-button next" onClick={handleNextVideo} disabled={currentVideoIndex === playlist.length - 1}>Next →</button>
      </div>
    </div>
  );
}

export default PlaylistView;