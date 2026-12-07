import { ATTEMPT_STATUS, STATUS_LABELS } from "../../utils/attemptStatus";

// Outcome badge for an attempt history item
function StatusPill({ attempt }) {
  let style = "bg-slate-100 text-slate-700";
  let label = STATUS_LABELS[attempt.status] ?? attempt.status;

  if (attempt.status === ATTEMPT_STATUS.IN_PROGRESS) {
    style = "bg-indigo-50 text-indigo-700";
  } else if (attempt.passed === true) {
    style = "bg-green-50 text-green-700";
    label = "Passed";
  } else if (attempt.passed === false) {
    style = "bg-red-50 text-red-700";
    label = "Not passed";
  }

  return (
    <span className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${style}`}>
      {label}
    </span>
  );
}

export default StatusPill;
