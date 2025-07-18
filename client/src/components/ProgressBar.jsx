export default function ProgressBar({ used, limit }) {
  // Calculate percentage, cap at 100%
  const pct = limit === Infinity ? 100 : Math.min((used / limit) * 100, 100);

  return (
    <div className="w-full p-8">
      <div className="flex justify-between mb-1 text-sm font-medium text-gray-700">
        <span>
          {limit === Infinity
            ? `${used} request${used === 1 ? '' : 's'} today`
            : `${used} of ${limit} used`}
        </span>
        {limit !== Infinity && (
          <span>{Math.floor(pct)}%</span>
        )}
      </div>
      <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
        <div
          className={`h-full bg-indigo-600 transition-all duration-300`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
