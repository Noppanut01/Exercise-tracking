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
  ExerciseCategory
} from "@/types";

// Same-origin proxy (app/api/[...path]/route.ts) by default. Set NEXT_PUBLIC_API_URL
// only to call a backend directly (it then needs CORS for this origin).
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api";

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
