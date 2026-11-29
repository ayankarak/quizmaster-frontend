import { Clock, User, BookOpen, Trophy } from "lucide-react";

const activityIcons = {
  STUDENT_REGISTERED: User,
  QUIZ_CREATED: BookOpen,
  QUIZ_ATTEMPTED: Trophy,
};

function RecentActivity({ activities = [] }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5">
        <h3 className="text-lg font-bold text-slate-900">
          Recent Activity
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          Latest platform updates
        </p>
      </div>

      {activities.length === 0 ? (
        <div className="flex min-h-52 items-center justify-center text-sm text-slate-400">
          No recent activity available.
        </div>
      ) : (
        <div className="space-y-5">
          {activities.map((activity) => {
            const Icon =
              activityIcons[activity.type] || Clock;

            return (
              <div key={activity.id} className="flex gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <Icon size={19} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-800">
                    {activity.message}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    {new Date(activity.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default RecentActivity;
