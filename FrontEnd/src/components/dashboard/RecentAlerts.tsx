
import { GroupIcon } from "../../icons";

type AlertLevel = "Low" | "High" | "Critical" | "Medium";

interface RecentAlert {
  alertId: string;
  alertType: string;
  assetName: string;
  alertMessage: string;
  alertDateTime: string;
  alertLevel: AlertLevel;
}

interface RecentAlertsProps {
  data?: RecentAlert[] | null;
}

const colorMap: Record<AlertLevel, string> = {
  Low: "bg-blue-100 text-blue-600",
  High: "bg-red-100 text-red-600",
  Critical: "bg-red-300 text-red-700",
  Medium: "bg-yellow-100 text-yellow-600",
};

export const RecentAlerts = ({ data }: RecentAlertsProps) => (
  <div className="space-y-3">
    {data?.map((alert) => (
      <div
        key={alert.alertId}
        className="rounded-xl border border-gray-200 p-4 transition-all hover:shadow-md"
      >
        <div className="flex items-start justify-between">
          <div className="flex gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-800">
              <GroupIcon className="size-6 text-[#ef4444] dark:text-white/90" />
            </div>

            <div>
              <h3 className="text-sm font-semibold text-gray-800 dark:text-white">
                {alert.alertType}-{alert.assetName}
              </h3>

              <p className="mt-1 text-xs text-gray-500">
                {alert.alertMessage}
              </p>

              <p className="mt-2 text-xs text-gray-400">
                {new Date(alert.alertDateTime).toLocaleString()}
              </p>
            </div>
          </div>

          <span
            className={`rounded-full px-2 py-1 text-xs font-medium ${colorMap[alert.alertLevel]}`}
          >
            {alert.alertLevel}
          </span>
        </div>
      </div>
    ))}
  </div>
);
