export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface TimeEntry {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  breakMinutes: number;
  note?: string;
}

export interface PaySummary {
  totalMinutes: number;
  hourlyWage: number;
  estimatedPay: number;
}
