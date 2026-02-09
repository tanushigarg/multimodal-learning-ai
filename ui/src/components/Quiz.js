import React, { useState } from "react";
import axios from "axios";
import "./Quiz.css";
import FeedbackModal from "./FeedbackModal";

function Quiz({ questions, onBack, username, videoName }) {
  const [answers, setAnswers] = useState({});
  const [formError, setFormError] = useState("");
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [quizResults, setQuizResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (question, value, isMulti = false) => {
    setFormError("");
    if (isMulti) {
      setAnswers((prev) => {
        const currentAnswers = prev[question] || [];
        return currentAnswers.includes(value)
          ? { ...prev, [question]: currentAnswers.filter((v) => v !== value) }
          : { ...prev, [question]: [...currentAnswers, value] };
      });
    } else {
      setAnswers((prev) => ({
        ...prev,
        [question]: value,
      }));
    }
  };

  const isFormComplete = () => {
    return questions.every((q) => {
      const answer = answers[q.question];
      if (q.type === "multi-choice") {
        return Array.isArray(answer) && answer.length > 0;
      }
      return answer !== undefined && answer !== "";
    });
  };

  const handleSubmit = async () => {
    if (!isFormComplete()) {
      setFormError("Please answer all questions before submitting.");
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post("http://localhost:5005/submitQuiz", {
        username,
        videoName,
        answers,
        questions
      });

      if (res.data && res.data.results) {
        setQuizResults(res.data.results);
        setShowResults(true);
      }
    } catch (err) {
      console.error("Error submitting quiz:", err);
      setFormError("Failed to submit quiz. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleBackClick = () => {
    setShowConfirmation(true);
  };

  const confirmBack = () => {
    setShowConfirmation(false);
    onBack();
  };

  const cancelBack = () => {
    setShowConfirmation(false);
  };

  const handleExit = () => {
    // Show feedback modal when exiting quiz results
    setShowFeedback(true);
  };

  const handleFeedbackSubmit = async (feedbackData) => {
    try {
      await axios.post("http://localhost:5005/submitFeedback", {
        username,
        videoName,
        feedback: feedbackData
      });
      // Close feedback modal and return to main view
      setShowFeedback(false);
      onBack();
    } catch (err) {
      console.error("Error submitting feedback:", err);
      alert("Failed to submit feedback.");
      // Still close the modal even if there's an error
      setShowFeedback(false);
      onBack();
    }
  };

  const handleSkipFeedback = () => {
    setShowFeedback(false);
    onBack();
  };

  if (showFeedback) {
    return <FeedbackModal onSubmit={handleFeedbackSubmit} onClose={handleSkipFeedback} />;
  }

  if (showResults) {
    return (
      <div className="quiz-overlay">
        <div className="quiz-container">
          <div className="quiz-results">
            <h2>Quiz Results</h2>
            <div className="score-display">
              Your Score: {quizResults.score}/{questions.length}
            </div>
            <div className="retry-display">
              You have attempted this quiz {quizResults.retries ?? 1} time{quizResults.retries > 1 ? "s" : ""}.
            </div>
            {questions.map((q, idx) => {
              const userAnswer = answers[q.question];
              const isCorrect = quizResults.correctQuestions.includes(q.question);

              return (
                <div key={idx} className="results-question">
                  <h4>{q.question}</h4>

                  {q.options.map((opt, i) => {
                    const isUserSelection =
                      q.type === "multi-choice"
                        ? userAnswer?.includes(opt)
                        : userAnswer === opt;

                    // Show all options, but highlight selected ones based on question correctness
                    let optionClass = "option-neutral";
                    let icon = "";
                    
                    if (isUserSelection) {
                      optionClass = isCorrect ? "option-selected-correct" : "option-selected-incorrect";
                      icon = isCorrect ? " ✓" : " ✗";
                    }

                    return (
                      <div key={i} className={`option-result ${optionClass}`}>
                        {opt}{icon}
                      </div>
                    );
                  })}

                  <div className="answer-check">
                    {isCorrect ? (
                      <span className="correct-indicator">Correct</span>
                    ) : (
                      <>
                        <span className="incorrect-indicator">Incorrect</span>
                        <div className="correct-answers-display">
                          <strong>Correct Answer{q.type === "multi-choice" && Array.isArray(q.correctAnswer) && q.correctAnswer.length > 1 ? "s" : ""}:</strong>
                          {q.type === "multi-choice" && Array.isArray(q.correctAnswer) ? (
                            <ul className="correct-answers-list">
                              {q.correctAnswer.map((ans, idx) => (
                                <li key={idx}>{ans}</li>
                              ))}
                            </ul>
                          ) : (
                            <span className="correct-answer-text"> {q.correctAnswer}</span>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}

            <button className="exit-button" onClick={handleExit}>
              Exit
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="quiz-overlay">
      <div className="quiz-container">
        <h2>Quiz</h2>
        <form className="quiz-form">
          <ul className="question-list">
            {questions.map((q, idx) => (
              <li key={idx} className="question-block">
                <label className="question-label">{q.question}</label>
                {q.type === "single-choice" && (
                  <ul className="option-list radio-group">
                    {q.options.map((opt, i) => (
                      <li key={i}>
                        <label>
                          <input
                            type="radio"
                            name={q.question}
                            value={opt}
                            checked={answers[q.question] === opt}
                            onChange={() => handleChange(q.question, opt)}
                          />
                          {opt}
                        </label>
                      </li>
                    ))}
                  </ul>
                )}

                {q.type === "multi-choice" && (
                  <ul className="option-list checkbox-group">
                    {q.options.map((opt, i) => (
                      <li key={i}>
                        <label>
                          <input
                            type="checkbox"
                            name={q.question}
                            value={opt}
                            checked={answers[q.question]?.includes(opt)}
                            onChange={() => handleChange(q.question, opt, true)}
                          />
                          {opt}
                        </label>
                      </li>
                    ))}
                  </ul>
                )}

                {q.type === "yes-no" && (
                  <ul className="option-list radio-group">
                    {q.options.map((opt, i) => (
                      <li key={i}>
                        <label>
                          <input
                            type="radio"
                            name={q.question}
                            value={opt}
                            checked={answers[q.question] === opt}
                            onChange={() => handleChange(q.question, opt)}
                          />
                          {opt}
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>

          {formError && <div className="form-error">{formError}</div>}

          <div className="button-container">
            <button
              type="button"
              onClick={handleBackClick}
              className="back-button-quiz"
            >
              Back
            </button>
          
            <button
              type="button"
              onClick={handleSubmit}
              className="submit-button"
              disabled={loading}
            >
              {loading ? "Submitting..." : "Submit"}
            </button>
          </div>
        </form>

        {showConfirmation && (
          <>
            <div className="modal-backdrop" />
            <div className="confirmation-modal">
              <h3>Leave Quiz?</h3>
              <p>Your progress will not be saved. Are you sure you want to exit?</p>
              <div className="confirmation-buttons">
                <button className="confirm-yes" onClick={confirmBack}>
                  Yes
                </button>
                <button className="confirm-no" onClick={cancelBack}>
                  No
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default Quiz;