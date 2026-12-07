export const ATTEMPT_STATUS = {
  IN_PROGRESS: "IN_PROGRESS",
  SUBMITTED: "SUBMITTED",
  EXPIRED: "EXPIRED",
};

export const STATUS_LABELS = {
  NOT_STARTED: "Not started",
  IN_PROGRESS: "In progress",
  SUBMITTED: "Submitted",
  EXPIRED: "Time expired",
};

export const attemptPath = (quizId) => `/student/quizzes/${quizId}/attempt`;
export const resultPath = (attemptId) =>
  `/student/attempts/${attemptId}/result`;
export const quizPath = (quizId) => `/student/quizzes/${quizId}`;

export const isFinished = (status) =>
  status === ATTEMPT_STATUS.SUBMITTED || status === ATTEMPT_STATUS.EXPIRED;

// { [quizId]: attemptHistoryItem }
export const buildAttemptMap = (attempts = []) =>
  Object.fromEntries(attempts.map((attempt) => [attempt.quizId, attempt]));

// What a quiz card should offer, based on the student's attempt (if any)
export const getQuizAction = (quizId, attempt) => {
  if (!attempt) {
    return { label: "View Quiz", to: quizPath(quizId), primary: true };
  }

  if (attempt.status === ATTEMPT_STATUS.IN_PROGRESS) {
    return { label: "Resume Quiz", to: attemptPath(quizId), primary: true };
  }

  return {
    label: "View Result",
    to: resultPath(attempt.attemptId),
    primary: false,
  };
};
