export const formatDateTime = (value) => {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

export const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString(undefined, { dateStyle: "medium" });
};

// 125 -> "2m 05s", 3700 -> "1h 01m"
export const formatDuration = (totalSeconds) => {
  if (totalSeconds === null || totalSeconds === undefined) return "—";

  const seconds = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  const pad = (value) => String(value).padStart(2, "0");

  if (hours > 0) return `${hours}h ${pad(minutes)}m`;
  return `${minutes}m ${pad(rest)}s`;
};

// 66.67 -> "66.7%", 60 -> "60%"
export const formatPercentage = (value) =>
  `${Number(Number(value ?? 0).toFixed(1))}%`;

export const DIFFICULTY_STYLES = {
  EASY: "bg-green-50 text-green-700",
  MEDIUM: "bg-amber-50 text-amber-700",
  HARD: "bg-red-50 text-red-700",
};

export const formatDifficulty = (difficulty) =>
  difficulty
    ? difficulty.charAt(0) + difficulty.slice(1).toLowerCase()
    : "—";
