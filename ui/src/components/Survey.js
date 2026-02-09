// Survey.js
import React, { useEffect, useState } from "react";
import axios from "axios";
import "./Survey.css";

function Survey({ username, onSurveyComplete }) {
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [userCategory, setUserCategory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    axios
      .get("http://localhost:5005/get-user-signup-survey")
      .then((res) => {
        setQuestions(res.data || []);
      })
      .catch((err) => {
        console.error("Error fetching questionnaire:", err);
        setQuestions([]);
      });
  }, []);

  const handleChange = (question, value, isMulti = false) => {
    setFormError("");
    if (isMulti) {
      setAnswers((prev) => {
        const currentAnswers = prev[question] || [];
        if (currentAnswers.includes(value)) {
          return {
            ...prev,
            [question]: currentAnswers.filter((v) => v !== value),
          };
        } else {
          return {
            ...prev,
            [question]: [...currentAnswers, value],
          };
        }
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

  const handleSubmit = () => {
    console.log("handleSubmit");

    if (!isFormComplete()) {
      setFormError("Form Incomplete. Please answer all questions.");
      return;
    }

    setLoading(true);
    setFormError("");
    axios
      .post("http://localhost:5005/submit-user-signup-survey", {
        username,
        answers,
      })
      .then((res) => {
        setUserCategory(res.data.category || []);
        setSubmitted(true);
        setShowModal(true);
      })
      .catch((err) => {
        console.error("Error submitting survey:", err);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const handleEdit = () => {
    setSubmitted(false);
    setFormError("");
    setShowModal(false);
  };

  const closeModal = () => {
    setShowModal(false);
  };

  return (
    <div className="survey-container">
      <h2>Survey</h2>
      <form className="survey-form">
        <ul className="question-list">
          {(questions || []).map((q, idx) => (
            <li key={idx} className="question-block">
              <label className="question-label">{q.question}</label>

              {q.type === "single-choice" && (
                <ul className="option-list radio-group">
                  {q.options.map((option, i) => (
                    <li key={i}>
                      <label>
                        <input
                          type="radio"
                          name={q.question}
                          value={option}
                          checked={answers[q.question] === option}
                          disabled={submitted || loading}
                          onChange={(e) =>
                            handleChange(q.question, e.target.value)
                          }
                        />
                        {option}
                      </label>
                    </li>
                  ))}
                </ul>
              )}

              {q.type === "multi-choice" && (
                <ul className="option-list checkbox-group">
                  {q.options.map((option, i) => (
                    <li key={i}>
                      <label>
                        <input
                          type="checkbox"
                          name={q.question}
                          value={option}
                          checked={
                            answers[q.question] &&
                            answers[q.question].includes(option)
                          }
                          disabled={submitted || loading}
                          onChange={() =>
                            handleChange(q.question, option, true)
                          }
                        />
                        {option}
                      </label>
                    </li>
                  ))}
                </ul>
              )}

              {q.type === "yes-no" && (
                <ul className="option-list radio-group">
                  <li>
                    <label>
                      <input
                        type="radio"
                        name={q.question}
                        value="Yes"
                        checked={answers[q.question] === "Yes"}
                        disabled={submitted || loading}
                        onChange={(e) =>
                          handleChange(q.question, e.target.value)
                        }
                      />
                      Yes
                    </label>
                  </li>
                  <li>
                    <label>
                      <input
                        type="radio"
                        name={q.question}
                        value="No"
                        checked={answers[q.question] === "No"}
                        disabled={submitted || loading}
                        onChange={(e) =>
                          handleChange(q.question, e.target.value)
                        }
                      />
                      No
                    </label>
                  </li>
                </ul>
              )}
            </li>
          ))}
        </ul>

        {formError && <div className="form-error">{formError}</div>}

        {submitted && !loading && (
          <button
            type="button"
            onClick={handleEdit}
            className="edit-button"
          >
            Edit your response
          </button>
        )}

        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading || submitted}
          className="submit-button"
        >
          {submitted ? "Submitted" : loading ? "Submitting..." : "Submit"}
        </button>
      </form>

      {/* Modal Overlay */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Survey Results</h3>
              <button className="close-button" onClick={closeModal}>×</button>
            </div>
            <div className="modal-body">
              {loading ? (
                <div className="loading-container">
                  <div className="loader"></div>
                  <div>Loading...</div>
                </div>
              ) : (
                <>
                  <h4>Fin-Wing AI Categories:</h4>
                  <ul className="category-list">
                    {(userCategory || []).map((cat, i) => (
                      <li key={i}>{cat}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="edit-button" onClick={handleEdit}>
                Edit Response
              </button>
              <button className="next-button" onClick={onSurveyComplete}>
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Loading spinner outside of modal */}
      {loading && !showModal && (
        <div className="loading-container">
          <div className="loader"></div>
          <div>Loading...</div>
        </div>
      )}
    </div>
  );
}

export default Survey;