import LocalizedText from "./components/LocalizedText.jsx";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, CheckCircle2, ChevronLeft } from "lucide-react";
import { quizQuestions } from "./data.js";

export default function QuizFlow({ addXp }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState(
    Array(quizQuestions.length).fill(null),
  );
  const [checked, setChecked] = useState(
    Array(quizQuestions.length).fill(false),
  );
  const [submitted, setSubmitted] = useState(false);
  const question = quizQuestions[index];
  const score = answers.filter(
    (answer, questionIndex) => answer === quizQuestions[questionIndex].correct,
  ).length;
  const choose = (choice) => {
    setAnswers((value) =>
      value.map((answer, questionIndex) =>
        questionIndex === index ? choice : answer,
      ),
    );
    setChecked((value) =>
      value.map((isChecked, questionIndex) =>
        questionIndex === index ? false : isChecked,
      ),
    );
  };
  const checkAnswer = () => {
    if (answers[index] !== null)
      setChecked((value) =>
        value.map((isChecked, questionIndex) =>
          questionIndex === index ? true : isChecked,
        ),
      );
  };
  const finish = () => {
    if (answers.includes(null) || checked.includes(false)) return;
    setSubmitted(true);
    addXp(score * 10);
  };
  const restart = () => {
    setAnswers(Array(quizQuestions.length).fill(null));
    setChecked(Array(quizQuestions.length).fill(false));
    setIndex(0);
    setSubmitted(false);
  };

  return (
    <>
      <Link to="/student/quizzes" className="back-link">
        <ChevronLeft size={17} /><LocalizedText> All quizzes
      </LocalizedText></Link>
      <div className="quiz-container">
        {submitted ? (
          <div className="quiz-result-card">
            <span className="quiz-result-icon"><LocalizedText>{score >= 3 ? "🏆" : "🌱"}</LocalizedText></span>
            <span className="eyebrow"><LocalizedText>QUIZ COMPLETE</LocalizedText></span>
            <h1>
              <LocalizedText>{score >= 3 ? "Look at you go!" : "Every try helps you grow."}</LocalizedText>
            </h1>
            <p><LocalizedText>
              You answered</LocalizedText><LocalizedText>{" "}</LocalizedText>
              <b>
                <LocalizedText>{score}</LocalizedText><LocalizedText> out of </LocalizedText><LocalizedText>{quizQuestions.length}</LocalizedText>
              </b><LocalizedText>{" "}</LocalizedText><LocalizedText>
              questions correctly.
            </LocalizedText></p>
            <div className="result-score">
              <b><LocalizedText>{Math.round((score / quizQuestions.length) * 100)}</LocalizedText><LocalizedText>%</LocalizedText></b>
              <span><LocalizedText>Your score</LocalizedText></span>
            </div>
            <div className="result-actions">
              <button className="button button-outline" onClick={restart}><LocalizedText>
                Try again
              </LocalizedText></button>
              <Link className="button" to="/student/progress"><LocalizedText>
                See my progress </LocalizedText><ArrowRight size={17} />
              </Link>
            </div>
          </div>
        ) : (
          <div className="quiz-card">
            <div className="quiz-card-top">
              <div>
                <span className="eyebrow"><LocalizedText>MATHEMATICS · GRADE 5</LocalizedText></span>
                <h1><LocalizedText>Understanding Fractions</LocalizedText></h1>
              </div>
              <span className="quiz-counter"><LocalizedText>
                Question </LocalizedText><LocalizedText>{index + 1}</LocalizedText><LocalizedText> of </LocalizedText><LocalizedText>{quizQuestions.length}</LocalizedText>
              </span>
            </div>
            <div className="quiz-progress">
              <i
                style={{
                  width: `${((index + 1) / quizQuestions.length) * 100}%`,
                }}
              />
            </div>
            <div className="quiz-question">
              <span className="tiny-tag"><LocalizedText>
                QUESTION </LocalizedText><LocalizedText>{String(index + 1).padStart(2, "0")}</LocalizedText>
              </span>
              <h2><LocalizedText>{question.question}</LocalizedText></h2>
            </div>
            <div className="quiz-options">
              {question.options.map((option, choice) => (
                <button
                  className={`${answers[index] === choice ? "selected" : ""} ${checked[index] && choice === question.correct ? "answer-correct" : ""} ${checked[index] && answers[index] === choice && choice !== question.correct ? "answer-incorrect" : ""}`}
                  onClick={() => !checked[index] && choose(choice)}
                  key={`${option}-${choice}`}>
                  <i><LocalizedText>{String.fromCharCode(65 + choice)}</LocalizedText></i>
                  <LocalizedText>{option}</LocalizedText>
                  {checked[index] && choice === question.correct && (
                    <Check size={17} />
                  )}
                </button>
              ))}
            </div>
            {checked[index] && (
              <div
                className={`quiz-feedback ${answers[index] === question.correct ? "correct" : "incorrect"}`}>
                <b>
                  <LocalizedText>{answers[index] === question.correct
                    ? "That’s right!"
                    : "Good try — keep learning!"}</LocalizedText>
                </b>
                <span><LocalizedText>{question.explain}</LocalizedText></span>
              </div>
            )}
            <div className="quiz-actions">
              <button
                className="button button-quiet"
                onClick={() => setIndex((value) => Math.max(0, value - 1))}
                disabled={index === 0}>
                <ChevronLeft size={17} /><LocalizedText> Previous
              </LocalizedText></button>
              {!checked[index] ? (
                <button
                  className="button"
                  onClick={checkAnswer}
                  disabled={answers[index] === null}><LocalizedText>
                  Check answer </LocalizedText><Check size={17} />
                </button>
              ) : index < quizQuestions.length - 1 ? (
                <button
                  className="button"
                  onClick={() =>
                    setIndex((value) =>
                      Math.min(quizQuestions.length - 1, value + 1),
                    )
                  }><LocalizedText>
                  Next question </LocalizedText><ArrowRight size={17} />
                </button>
              ) : (
                <button
                  className="button"
                  onClick={finish}
                  disabled={checked.includes(false)}><LocalizedText>
                  See my results </LocalizedText><CheckCircle2 size={17} />
                </button>
              )}
            </div>
            <div className="quiz-dots">
              {quizQuestions.map((item, dot) => (
                <button
                  key={item.question}
                  aria-label={`Go to question ${dot + 1}`}
                  className={`${index === dot ? "current" : ""} ${checked[dot] ? "answered" : ""}`}
                  onClick={() => setIndex(dot)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
