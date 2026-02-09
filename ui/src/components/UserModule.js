import React, { useState, useEffect } from "react";
import axios from "axios";
import VideoPlayer from "./VideoPlayer";
import Transcript from "./Transcript";
import ChatBox from "./ChatBox";
import Quiz from "./Quiz";
import PlaylistView from "./PlaylistView";
import VideoThumbnail from "./VideoThumbnail";
import "./UserModule.css";

export default function UserModule({ username }) {
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [activeTab, setActiveTab] = useState("video");
  const [quiz, setQuiz] = useState(null);
  const [loadingQuiz, setLoadingQuiz] = useState(false);
  const [showQuiz, setShowQuiz] = useState(false);
  const [recommendedVideos, setRecommendedVideos] = useState([]);
  const [allVideos, setAllVideos] = useState([]);
  const [categoryVideos, setCategoryVideos] = useState({});
  const [categories, setCategories] = useState([]);
  const [showLearningView, setShowLearningView] = useState(false);
  const [showPlaylistView, setShowPlaylistView] = useState(false);
  const [currentPlaylist, setCurrentPlaylist] = useState([]);
  const [currentPlaylistName, setCurrentPlaylistName] = useState("");
  const [videoError, setVideoError] = useState(null);
  const [transcriptError, setTranscriptError] = useState(null);
  const [previousView, setPreviousView] = useState("main");

  const getCleanVideoName = (videoNameWithExtension) => {
    return videoNameWithExtension ? String(videoNameWithExtension).replace(/\.mp4$/, "") : "";
  };

  useEffect(() => {
    fetchRecommendedVideos();
    fetchAllVideos();
  }, [username]);

  const fetchRecommendedVideos = async () => {
    try {
      const response = await axios.post("http://localhost:5005/getRecommendedVideos", { username });
      setRecommendedVideos(response.data.videos || []);
      const categoryResponse = await axios.get(`http://localhost:5005/get-user-category/${username}`);
      const userCategories = categoryResponse.data.category || [];
      setCategories(userCategories);
      const categoryData = {};
      for (const category of userCategories) {
        try {
          const videosResponse = await axios.post("http://localhost:5005/getVideosByCategory", { category });
          categoryData[category] = videosResponse.data?.videos || [];
        } catch (categoryErr) {
          console.error(`Error fetching videos for category ${category}:`, categoryErr);
          categoryData[category] = [];
        }
      }
      setCategoryVideos(categoryData);
    } catch (err) {
      console.error("Error fetching recommendations:", err);
    }
  };

  const fetchAllVideos = async () => {
    try {
      const res = await axios.get("http://localhost:5005/listVideos");
      setAllVideos(res.data.videos || []);
    } catch (err) {
      console.error("Error fetching videos:", err);
    }
  };

  const handleGenerateQuiz = async () => {
    if (!selectedVideo) {
        alert("Cannot generate quiz. No video selected.");
        return;
    }
    console.log(`[UserModule] Attempting to get quiz for: ${selectedVideo}`);
    setLoadingQuiz(true);
    setQuiz(null);
    setShowQuiz(false);
    try {
      const res = await axios.post("http://localhost:5005/getQuiz", {
        video_name: selectedVideo,
      });
      if (res.data?.success && res.data.quiz) {
        setQuiz(res.data.quiz);
        setShowQuiz(true);
      } else {
        console.error(`[UserModule] Failed to get quiz for ${selectedVideo}:`, res.data.error);
        alert(res.data.error || "Quiz data not found or error in response.");
      }
    } catch (err) {
      console.error(`[UserModule] Error getting quiz for ${selectedVideo}:`, err);
      alert(err.response?.data?.error || "Failed to get quiz. The question bank might not be available.");
    } finally {
      setLoadingQuiz(false);
    }
  };

  const handleQuizBack = () => {
    setShowQuiz(false);
    setQuiz(null);
  };

  const handleVideoSelect = (videoWithExtension, source = "main") => {
    setVideoError(null);
    setTranscriptError(null);
    setActiveTab("video");
    setShowQuiz(false);
    setQuiz(null);

    const cleanVideo = getCleanVideoName(videoWithExtension);
    console.log("[UserModule] Selected video:", cleanVideo, "from source:", source);

    if (showLearningView) setPreviousView("learning");
    else if (showPlaylistView) setPreviousView("playlist");
    else setPreviousView("main");

    setShowLearningView(false);
    setShowPlaylistView(false);
    setSelectedVideo(cleanVideo);
  };

  const handleCloseVideo = () => {
    setSelectedVideo(null);
    setShowQuiz(false);
    setQuiz(null);

    if (previousView === "learning") setShowLearningView(true);
    else if (previousView === "playlist") setShowPlaylistView(true);
  };

  const handleStartLearning = () => {
    setPreviousView("main");
    setShowLearningView(true);
  };

  const handleBackToMain = () => {
    setPreviousView("main");
    setShowLearningView(false);
    setShowPlaylistView(false);
    setSelectedVideo(null);
    setShowQuiz(false);
    setQuiz(null);
  };

  const startPlaylist = (category = null) => {
    let playlistVideos = [];
    let playlistTitle = "";

    if (category) {
      playlistVideos = categoryVideos[category] || [];
      playlistTitle = category;
    } else {
      playlistVideos = recommendedVideos || [];
      playlistTitle = "Recommended For You";
    }

    if (playlistVideos.length > 0) {
      setCurrentPlaylist(playlistVideos);
      setCurrentPlaylistName(playlistTitle);
      setPreviousView(showLearningView ? "learning" : "main");
      setShowLearningView(false);
      setShowPlaylistView(true);
    } else {
      alert(`No videos available in the ${playlistTitle} playlist.`);
    }
  };

  // REMOVED: updateVideoProgress function

  const handleTabChange = (tab) => {
    if (tab === "video") setTranscriptError(null);
    else setVideoError(null);
    setActiveTab(tab);
  };

  const handleError = (error, type) => {
    console.error(`[UserModule] Error loading ${type} for ${selectedVideo}:`, error);
    if (type === "video") setVideoError(`Failed to load video. ${error.message || ""}`);
    else if (type === "transcript") setTranscriptError(`Failed to load transcript. ${error.message || ""}`);
  };

  if (showPlaylistView) {
    return (
      <PlaylistView
        playlist={currentPlaylist}
        playlistName={currentPlaylistName}
        onBack={handleBackToMain}
        username={username}
        // REMOVED: progress-related props
      />
    );
  }

  if (selectedVideo) {
    if (showQuiz && quiz) {
      return (
        <Quiz
          questions={quiz}
          onBack={handleQuizBack}
          username={username}
          videoName={selectedVideo}
        />
      );
    }
    return (
      <div className="video-player-overlay">
        <div className="video-player-container">
          <div className="video-player-header">
            <h2>{selectedVideo.replace(/_/g, ' ')}</h2>
            <button className="close-button" onClick={handleCloseVideo}>×</button>
          </div>
          <div className="video-transcript-toggle">
            <button className={activeTab === "video" ? "active" : ""} onClick={() => handleTabChange("video")}>Video</button>
            <button className={activeTab === "transcript" ? "active" : ""} onClick={() => handleTabChange("transcript")}>Transcript</button>
          </div>
          <div className="video-player-content">
            <div className="left-panel">
              {activeTab === "video" ? (
                videoError ? (
                  <div className="error-container"><p>{videoError}</p><button onClick={() => setVideoError(null)}>Try Again</button></div>
                ) : (
                  <VideoPlayer
                    key={`video-${selectedVideo}`}
                    videoName={selectedVideo}
                    // REMOVED: onProgressUpdate prop
                    onError={(error) => handleError(error, "video")}
                  />
                )
              ) : (
                transcriptError ? (
                  <div className="error-container"><p>{transcriptError}</p><button onClick={() => setTranscriptError(null)}>Try Again</button></div>
                ) : (
                  <Transcript
                    key={`transcript-${selectedVideo}`}
                    videoName={selectedVideo}
                    onError={(error) => handleError(error, "transcript")}
                  />
                )
              )}
              {!videoError && activeTab === "video" && (
                <div className="quiz-button-loader-container-usermodule">
                    <button className="generate-quiz-button" onClick={handleGenerateQuiz} disabled={loadingQuiz}>
                      {loadingQuiz ? "Loading Quiz..." : "Take Quiz"}
                    </button>
                    {loadingQuiz && <div className="loader inline-loader"><div className="loader-icon"></div><span>Loading quiz...</span></div>}
                </div>
              )}
            </div>
            <div className="right-panel">
              <ChatBox key={`chat-${selectedVideo}`} videoName={selectedVideo} username={username} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (showLearningView) {
    return (
      <div className="learning-view">
        <div className="learning-header">
          <button className="back-button" onClick={handleBackToMain}> Back</button>
          <h1>Learning Pathways</h1>
        </div>
        <div className="learning-content">
          <div className="category-section">
            <div className="category-header">
              <h2>Recommended For You</h2>
              <button className="playlist-button" onClick={() => startPlaylist()}>View Playlist</button>
            </div>
            <div className="video-scrollable-section">
              {recommendedVideos.length > 0 ? (
                recommendedVideos.map((video) => {
                  const cleanName = getCleanVideoName(video);
                  return (
                    <div key={cleanName} className="video-card" onClick={() => handleVideoSelect(video, "learning")}>
                      <VideoThumbnail cleanName={cleanName} altText={cleanName.replace(/_/g, ' ')} />
                      <div className="video-title">{cleanName.replace(/_/g, ' ')}</div>
                      {/* REMOVED: Progress bar */}
                    </div>
                  );
                })
              ) : (<p>No recommended videos available.</p>)}
            </div>
          </div>
          {categories.map((category) => (
            <div key={category} className="category-section">
              <div className="category-header"><h2>{category}</h2><button className="playlist-button" onClick={() => startPlaylist(category)}>View Playlist</button></div>
              <div className="video-scrollable-section">
                {categoryVideos[category]?.length > 0 ? (
                  categoryVideos[category].map((video) => {
                    const cleanName = getCleanVideoName(video);
                    return (
                      <div key={`${category}-${cleanName}`} className="video-card" onClick={() => handleVideoSelect(video, "learning")}>
                        <VideoThumbnail cleanName={cleanName} altText={cleanName.replace(/_/g, ' ')} />
                        <div className="video-title">{cleanName.replace(/_/g, ' ')}</div>
                        {/* REMOVED: Progress bar */}
                      </div>
                    );
                  })
                ) : (<p>No videos in this category.</p>)}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="new-dashboard">
      <div className="section recommended-preview">
        <h2>Recommended for You</h2>
        <div className="horizontal-scroll">
          {recommendedVideos.length > 0 ? (
            recommendedVideos.slice(0, 5).map((video) => {
              const cleanName = getCleanVideoName(video);
              return (
                <div key={cleanName} className="video-card" onClick={() => handleVideoSelect(video, "main")}>
                  <VideoThumbnail cleanName={cleanName} altText={cleanName.replace(/_/g, ' ')} />
                  <div className="video-title">{cleanName.replace(/_/g, ' ')}</div>
                </div>
              );
            })
          ) : (<p>No recommendations available yet.</p>)}
        </div>
      </div>
      <div className="section start-learning">
        <button className="start-learning-button" onClick={handleStartLearning}>Start Learning</button>
      </div>
      <div className="section all-videos">
        <h2>Video Library</h2>
        <div className="video-grid">
          {allVideos.map((video) => {
            const cleanName = getCleanVideoName(video);
            return (
              <div key={cleanName} className="video-card" onClick={() => handleVideoSelect(video, "main")}>
                <VideoThumbnail cleanName={cleanName} altText={cleanName.replace(/_/g, ' ')} />
                <div className="video-title">{cleanName.replace(/_/g, ' ')}</div>
                {/* REMOVED: Progress bar */}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}