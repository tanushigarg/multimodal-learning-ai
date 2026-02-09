import React, { useState } from 'react';
import './FeedbackModal.css';

const FeedbackModal = ({ onSubmit, onClose }) => {
  const [relevance, setRelevance] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [suggestions, setSuggestions] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      relevance,
      difficulty,
      suggestions
    });
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h2>Content Feedback</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>How relevant was this quiz?</label>
            <div className="rating-options">
              <label>
                <input
                  type="radio"
                  name="relevance"
                  value="Very relevant"
                  checked={relevance === 'Very relevant'}
                  onChange={(e) => setRelevance(e.target.value)}
                  required
                />
                Very relevant
              </label>
              <label>
                <input
                  type="radio"
                  name="relevance"
                  value="Somewhat relevant"
                  checked={relevance === 'Somewhat relevant'}
                  onChange={(e) => setRelevance(e.target.value)}
                />
                Somewhat relevant
              </label>
              <label>
                <input
                  type="radio"
                  name="relevance"
                  value="Neutral"
                  checked={relevance === 'Neutral'}
                  onChange={(e) => setRelevance(e.target.value)}
                />
                Neutral
              </label>
              <label>
                <input
                  type="radio"
                  name="relevance"
                  value="Somewhat irrelevant"
                  checked={relevance === 'Somewhat irrelevant'}
                  onChange={(e) => setRelevance(e.target.value)}
                />
                Somewhat irrelevant
              </label>
              <label>
                <input
                  type="radio"
                  name="relevance"
                  value="Not relevant"
                  checked={relevance === 'Not relevant'}
                  onChange={(e) => setRelevance(e.target.value)}
                />
                Not relevant
              </label>
            </div>
          </div>

          <div className="form-group">
            <label>How difficult was this quiz?</label>
            <div className="rating-options">
              <label>
                <input
                  type="radio"
                  name="difficulty"
                  value="Very easy"
                  checked={difficulty === 'Very easy'}
                  onChange={(e) => setDifficulty(e.target.value)}
                  required
                />
                Very easy
              </label>
              <label>
                <input
                  type="radio"
                  name="difficulty"
                  value="Easy"
                  checked={difficulty === 'Easy'}
                  onChange={(e) => setDifficulty(e.target.value)}
                />
                Easy
              </label>
              <label>
                <input
                  type="radio"
                  name="difficulty"
                  value="Moderate"
                  checked={difficulty === 'Moderate'}
                  onChange={(e) => setDifficulty(e.target.value)}
                />
                Moderate
              </label>
              <label>
                <input
                  type="radio"
                  name="difficulty"
                  value="Difficult"
                  checked={difficulty === 'Difficult'}
                  onChange={(e) => setDifficulty(e.target.value)}
                />
                Difficult
              </label>
              <label>
                <input
                  type="radio"
                  name="difficulty"
                  value="Very difficult"
                  checked={difficulty === 'Very difficult'}
                  onChange={(e) => setDifficulty(e.target.value)}
                />
                Very difficult
              </label>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="suggestions">Suggestions for improvement:</label>
            <textarea
              id="suggestions"
              value={suggestions}
              onChange={(e) => setSuggestions(e.target.value)}
              placeholder="Please share any suggestions or comments..."
              rows="4"
            />
          </div>

          <div className="button-group">
            <button type="submit" className="submit-btn">Submit Feedback</button>
            {/* <button type="button" className="cancel-btn" onClick={onClose}>Skip</button> */}
          </div>
        </form>
      </div>
    </div>
  );
};

export default FeedbackModal;