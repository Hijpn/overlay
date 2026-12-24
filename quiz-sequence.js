"use strict";

const QuizSequence = (function () {
  function isQuestion(question) {
    return question && typeof question.question === "string" && question.question.trim().length > 0 &&
      Array.isArray(question.answers) && (question.answers.length === 2 || question.answers.length === 4) &&
      question.answers.every(function (answer) { return typeof answer === "string" && answer.trim().length > 0; }) &&
      Number.isInteger(question.correctIndex) && question.correctIndex >= 0 && question.correctIndex < question.answers.length &&
      typeof question.explanation === "string";
  }

  function validate(sequence) {
    return sequence && sequence.status === "sequence" &&
      (sequence.mode === "manual" || sequence.mode === "automatic") &&
      Number.isFinite(sequence.startedAt) &&
      Number.isInteger(sequence.durationSeconds) && sequence.durationSeconds >= 5 && sequence.durationSeconds <= 120 &&
      Number.isInteger(sequence.answerSeconds) && sequence.answerSeconds >= 1 && sequence.answerSeconds <= 120 &&
      (sequence.readingSeconds === undefined ||
        (Number.isInteger(sequence.readingSeconds) && sequence.readingSeconds >= 0 && sequence.readingSeconds <= 120)) &&
      Number.isInteger(sequence.firstNumber) && sequence.firstNumber >= 1 &&
      Number.isInteger(sequence.totalQuestions) && sequence.totalQuestions >= sequence.firstNumber &&
      Array.isArray(sequence.questions) && sequence.questions.length > 0 &&
      sequence.firstNumber + sequence.questions.length - 1 <= sequence.totalQuestions &&
      (sequence.mode !== "manual" || sequence.questions.length === 1) &&
      sequence.questions.every(isQuestion);
  }

  function resolve(sequence, now) {
    if (!validate(sequence) || !Number.isFinite(now)) return null;
    const elapsed = Math.max(0, now - sequence.startedAt);
    const readingSeconds = sequence.readingSeconds || 0;
    const readingDuration = readingSeconds * 1000;
    const duration = sequence.durationSeconds * 1000;
    const cycle = readingDuration + duration + sequence.answerSeconds * 1000;
    const index = sequence.mode === "automatic" ? Math.floor(elapsed / cycle) : 0;
    if (index >= sequence.questions.length) return { status: "complete" };
    const questionStartedAt = sequence.startedAt + index * cycle;
    const startedAt = questionStartedAt + readingDuration;
    const endsAt = startedAt + duration;
    return Object.assign({}, sequence.questions[index], {
      status: readingSeconds > 0 && now < startedAt ? "reading" : now >= endsAt ? "revealed" : "active",
      questionNumber: sequence.firstNumber + index,
      totalQuestions: sequence.totalQuestions,
      durationSeconds: sequence.durationSeconds,
      readingStartedAt: questionStartedAt,
      startedAt: startedAt,
      endsAt: endsAt
    });
  }

  return { validate: validate, resolve: resolve };
}());
