// Turns any failed API call into something a student can read, and exposes
// the machine-readable details the backend attaches to some errors
// (for example { code: "ATTEMPT_ENDED", attemptId, status }).

export const getErrorStatus = (err) => err?.response?.status ?? null;

export const getErrorDetails = (err) => err?.response?.data?.data ?? null;

// The server could not be reached at all (offline, server down, CORS)
export const isNetworkError = (err) =>
  Boolean(err) && !err.response && Boolean(err.request || err.code);

// Worth retrying: no response, a timeout, or a server-side failure
export const isTransientError = (err) =>
  isNetworkError(err) || (getErrorStatus(err) ?? 0) >= 500;

// The attempt has already been submitted or has expired
export const isAttemptEndedError = (err) =>
  getErrorStatus(err) === 409 &&
  getErrorDetails(err)?.code === "ATTEMPT_ENDED";

export const getErrorMessage = (err, fallback = "Something went wrong.") => {
  if (isNetworkError(err)) {
    return "Cannot reach the server. Check your connection and try again.";
  }

  const status = getErrorStatus(err);
  const data = err?.response?.data;

  // Validation errors carry a list of field messages
  if (status === 400 && Array.isArray(data?.errors) && data.errors.length) {
    return data.errors.map((item) => item.message).join(", ");
  }

  if (status === 401) {
    return "Your session has expired. Please sign in again.";
  }

  if (status === 403) {
    return data?.message || "You do not have permission to do this.";
  }

  if (data?.message) return data.message;

  return fallback;
};
