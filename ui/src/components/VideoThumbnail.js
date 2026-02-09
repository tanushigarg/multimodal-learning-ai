// VideoThumbnail.js
import React, { useState, useEffect } from 'react';
import './VideoThumbnail.css';

const VideoThumbnail = ({ cleanName, altText }) => {
  const [imgSrc, setImgSrc] = useState(null);
  const [imageLoaded, setImageLoaded] = useState(false); 

  const potentialThumbUrl = `http://localhost:5005/thumbnails/${cleanName}.png`;

  useEffect(() => {
    setImgSrc(null); 
    setImageLoaded(false); 

    if (cleanName) {
      const img = new Image();
      img.src = potentialThumbUrl;
      img.onload = () => {
        setImgSrc(potentialThumbUrl);
        setImageLoaded(true);
      };
      img.onerror = () => {
        setImgSrc(null); 
        setImageLoaded(false); 
        console.warn(`Thumbnail not found or failed to load for: ${cleanName} at ${potentialThumbUrl}`);
      };
      return () => {
        img.onload = null;
        img.onerror = null;
      };
    }
  }, [cleanName, potentialThumbUrl]);

  return (
    <div className="video-thumbnail">
      {imageLoaded && imgSrc && (
        <img
          src={imgSrc}
          alt={altText || `Thumbnail for ${cleanName}`}
          className="video-thumbnail-img"
        />
      )}
      <span className="play-icon video-thumbnail-play-icon-overlay">▶</span>
    </div>
  );
};

export default VideoThumbnail;