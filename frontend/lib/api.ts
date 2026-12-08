/**
 * API client for Workout Logger backend
 */

import type {
  Exercise,
  ExerciseCreate,
  ExerciseUpdate,
  WorkoutSet,
  WorkoutSetSummary,
  SetCreate,
  SetUpdate,
  WorkoutLog,
  WorkoutLogCreate,
  WorkoutLogUpdate,
  WorkoutStats,
  ExerciseCategory,
  LibraryExercise,
  ActivityCreate
} from "@/types";

// The API lives in this Next.js app (app/api/**/route.ts), same origin.
const API_BASE_URL = "/api";

/** Signed out (or the session ran out): go to the sign-in page and come back here after. */
function toLogin() {
  if (typeof window === "undefined" || window.location.pathname === "/login") return;
  const next = window.location.pathname + window.location.search;
  window.location.href = `/login${next === "/" ? "" : `?next=${encodeURIComponent(next)}`}`;
}

class APIClient {
  private baseURL: string;

  constructor(baseURL: string = API_BASE_URL) {
    this.baseURL = baseURL;
  }

  private async request<T>(
    endpoint: string,
    options?: RequestInit
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
    });

    if (response.status === 401) toLogin();
    if (!response.ok) {
      const error = await response.json().catch(() => ({
        detail: response.statusText,
      }));
      throw new Error(error.detail || `HTTP ${response.status}`);
    }

    if (response.status === 204) {
      return null as T;
    }

    return response.json();
  }

  // ==================== Exercises ====================

  async listExercises(category?: ExerciseCategory): Promise<Exercise[]> {
    const params = category ? `?category=${category}` : "";
    return this.request<Exercise[]>(`/exercises${params}`);
  }

  async getExercise(id: string): Promise<Exercise> {
    return this.request<Exercise>(`/exercises/${id}`);
  }

  async createExercise(data: ExerciseCreate): Promise<Exercise> {
    return this.request<Exercise>("/exercises", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async updateExercise(id: string, data: ExerciseUpdate): Promise<Exercise> {
    return this.request<Exercise>(`/exercises/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async deleteExercise(id: string): Promise<void> {
    return this.request<void>(`/exercises/${id}`, {
      method: "DELETE",
    });
  }

  // ==================== Exercise pictures ====================

  /** URL of a stored picture (served by the backend through the same /api proxy). */
  mediaUrl(name: string): string {
    return `${this.baseURL}/media/${name}`;
  }

  async searchLibrary(q: string): Promise<LibraryExercise[]> {
    return this.request<LibraryExercise[]>(`/library/search?q=${encodeURIComponent(q)}`);
  }

  async setLibraryImage(exerciseId: string, libraryId: string): Promise<Exercise> {
    return this.request<Exercise>(`/exercises/${exerciseId}/image/library`, {
      method: "POST",
      body: JSON.stringify({ library_id: libraryId }),
    });
  }

  async uploadExerciseImage(exerciseId: string, file: Blob, filename: string): Promise<Exercise> {
    const body = new FormData();
    body.append("file", file, filename);
    // No JSON Content-Type here: the browser sets the multipart boundary.
    const res = await fetch(`${this.baseURL}/exercises/${exerciseId}/image`, { method: "POST", body });
    if (res.status === 401) toLogin();
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(err.detail || `HTTP ${res.status}`);
    }
    return res.json();
  }

  async removeExerciseImage(exerciseId: string): Promise<Exercise> {
    return this.request<Exercise>(`/exercises/${exerciseId}/image`, { method: "DELETE" });
  }

  // ==================== Sets ====================

  async listSets(): Promise<WorkoutSetSummary[]> {
    return this.request<WorkoutSetSummary[]>("/sets");
  }

  async getSet(id: string): Promise<WorkoutSet> {
    return this.request<WorkoutSet>(`/sets/${id}`);
  }

  async createSet(data: SetCreate): Promise<WorkoutSet> {
    return this.request<WorkoutSet>("/sets", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async updateSet(id: string, data: SetUpdate): Promise<WorkoutSet> {
    return this.request<WorkoutSet>(`/sets/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async deleteSet(id: string): Promise<void> {
    return this.request<void>(`/sets/${id}`, {
      method: "DELETE",
    });
  }

  // ==================== Logs ====================

  async listLogs(params?: {
    start_date?: string;
    end_date?: string;
    limit?: number;
  }): Promise<WorkoutLog[]> {
    const queryParams = new URLSearchParams();
    if (params?.start_date) queryParams.set("start_date", params.start_date);
    if (params?.end_date) queryParams.set("end_date", params.end_date);
    if (params?.limit) queryParams.set("limit", params.limit.toString());

    const query = queryParams.toString();
    return this.request<WorkoutLog[]>(`/logs${query ? `?${query}` : ""}`);
  }

  async getLog(date: string): Promise<WorkoutLog> {
    return this.request<WorkoutLog>(`/logs/${date}`);
  }

  async createLog(data: WorkoutLogCreate): Promise<WorkoutLog> {
    return this.request<WorkoutLog>("/logs", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async updateLog(date: string, data: WorkoutLogUpdate): Promise<WorkoutLog> {
    return this.request<WorkoutLog>(`/logs/${date}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  /** Log an activity on a day. Creates the day's log; a rest day becomes a workout day. */
  async addActivity(date: string, data: ActivityCreate): Promise<WorkoutLog> {
    return this.request<WorkoutLog>(`/logs/${date}/activities`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  /** Returns null when the day was left empty and its log was removed. */
  async removeActivity(date: string, activityId: string): Promise<WorkoutLog | null> {
    return this.request<WorkoutLog | null>(`/logs/${date}/activities/${activityId}`, { method: "DELETE" });
  }

  // ==================== Sign-in and data ====================

  async authStatus(): Promise<{ auth_enabled: boolean; signed_in: boolean }> {
    return this.request(`/auth/me`);
  }

  async login(password: string): Promise<void> {
    await this.request(`/auth/login`, { method: "POST", body: JSON.stringify({ password }) });
  }

  async logout(): Promise<void> {
    await this.request(`/auth/logout`, { method: "POST" });
  }

  /** Restore a backup file into an empty app. */
  async restoreBackup(fileText: string): Promise<Record<string, number>> {
    return this.request(`/backup`, { method: "POST", body: fileText });
  }

  async deleteLog(date: string): Promise<void> {
    return this.request<void>(`/logs/${date}`, {
      method: "DELETE",
    });
  }

  async getStats(): Promise<WorkoutStats> {
    return this.request<WorkoutStats>("/logs/stats/summary");
  }

  // ==================== Health ====================

  async healthCheck(): Promise<{ status: string }> {
    return this.request<{ status: string }>("/");
  }
}

// Export singleton instance
export const api = new APIClient();
export default api;
