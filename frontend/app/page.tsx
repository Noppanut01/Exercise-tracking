"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import api from "@/lib/api";
import type { WorkoutStats, WorkoutLog } from "@/types";

export default function HomePage() {
  const [stats, setStats] = useState<WorkoutStats | null>(null);
  const [recentLogs, setRecentLogs] = useState<WorkoutLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [statsData, logsData] = await Promise.all([
        api.getStats(),
        api.listLogs({ limit: 7 }),
      ]);
      setStats(statsData);
      setRecentLogs(logsData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const todayLog = recentLogs.find((log) => log.date === today);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-800">Error: {error}</p>
        <button
          onClick={loadData}
          className="mt-2 text-red-600 hover:text-red-800 underline"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-3xl font-bold text-gray-900">
          Workout Logger Dashboard
        </h1>
        <p className="text-gray-600 mt-1">
          Track your workouts, build custom sets, and monitor your progress
        </p>
      </div>

      {/* Today's Workout */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          📅 Today ({today})
        </h2>
        {todayLog ? (
          <div>
            {todayLog.is_rest_day ? (
              <div className="bg-blue-50 border border-blue-200 rounded p-4">
                <p className="text-blue-800 font-semibold">🛌 Rest Day</p>
                {todayLog.rest_day_note && (
                  <p className="text-blue-600 text-sm mt-1">
                    {todayLog.rest_day_note}
                  </p>
                )}
              </div>
            ) : todayLog.completed_sets.length > 0 ? (
              <div className="bg-green-50 border border-green-200 rounded p-4">
                <p className="text-green-800 font-semibold">
                  ✅ Workout Completed
                </p>
                <div className="mt-2 space-y-1">
                  {todayLog.completed_sets.map((cs) => (
                    <div key={cs.id} className="text-green-700 text-sm">
                      • {cs.set_name}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-gray-50 border border-gray-200 rounded p-4">
                <p className="text-gray-600">No workout logged yet</p>
              </div>
            )}
            <Link
              href="/history"
              className="inline-block mt-3 text-blue-600 hover:text-blue-800 text-sm"
            >
              View/Edit Log →
            </Link>
          </div>
        ) : (
          <div>
            <p className="text-gray-600 mb-3">No workout logged yet today</p>
            <Link
              href="/history"
              className="inline-block px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Log Today's Workout
            </Link>
          </div>
        )}
      </div>

      {/* Stats Grid */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-3xl font-bold text-blue-600">
              🔥 {stats.current_streak}
            </div>
            <div className="text-gray-600 text-sm mt-1">Current Streak</div>
            <div className="text-gray-400 text-xs mt-1">
              Longest: {stats.longest_streak} days
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-3xl font-bold text-green-600">
              💪 {stats.total_workouts}
            </div>
            <div className="text-gray-600 text-sm mt-1">Total Workouts</div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-3xl font-bold text-purple-600">
              {stats.workouts_this_month}
            </div>
            <div className="text-gray-600 text-sm mt-1">This Month</div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-3xl font-bold text-orange-600">
              {stats.workouts_this_week}
            </div>
            <div className="text-gray-600 text-sm mt-1">This Week</div>
          </div>
        </div>
      )}

      {/* Most Used Sets */}
      {stats && stats.most_used_sets.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            🏆 Most Used Sets
          </h2>
          <div className="space-y-2">
            {stats.most_used_sets.map((item, idx) => (
              <div
                key={idx}
                className="flex justify-between items-center p-3 bg-gray-50 rounded"
              >
                <span className="font-medium text-gray-800">
                  {item.set_name}
                </span>
                <span className="text-gray-600 text-sm">
                  {item.count} times
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Activity */}
      {recentLogs.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            📊 Recent Activity
          </h2>
          <div className="space-y-2">
            {recentLogs.slice(0, 5).map((log) => (
              <div
                key={log.id}
                className="flex justify-between items-center p-3 border-b last:border-0"
              >
                <div>
                  <span className="font-medium text-gray-800">{log.date}</span>
                  {log.is_rest_day ? (
                    <span className="ml-2 text-sm text-blue-600">
                      🛌 Rest Day
                    </span>
                  ) : (
                    <span className="ml-2 text-sm text-gray-600">
                      {log.completed_sets.length} set(s)
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          href="/exercises"
          className="bg-white rounded-lg shadow p-6 hover:bg-gray-50 transition-colors"
        >
          <div className="text-4xl mb-2">💪</div>
          <div className="font-semibold text-gray-900">Manage Exercises</div>
          <div className="text-sm text-gray-600 mt-1">
            Add or edit exercises
          </div>
        </Link>

        <Link
          href="/sets"
          className="bg-white rounded-lg shadow p-6 hover:bg-gray-50 transition-colors"
        >
          <div className="text-4xl mb-2">📋</div>
          <div className="font-semibold text-gray-900">Build Sets</div>
          <div className="text-sm text-gray-600 mt-1">
            Create workout routines
          </div>
        </Link>

        <Link
          href="/history"
          className="bg-white rounded-lg shadow p-6 hover:bg-gray-50 transition-colors"
        >
          <div className="text-4xl mb-2">📅</div>
          <div className="font-semibold text-gray-900">View History</div>
          <div className="text-sm text-gray-600 mt-1">
            See past workouts
          </div>
        </Link>
      </div>
    </div>
  );
}
