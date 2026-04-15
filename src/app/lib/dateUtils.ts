/**
 * Utilities for departure date calculations and H-4 reminders.
 */

export interface DepartureInfo {
  tourTitle: string;
  date: string;
  daysRemaining: number;
  participants: number;
  userName: string;
  orderId: string;
  vendorName?: string;
  status: 'upcoming' | 'running';
}

/**
 * Calculates days remaining from today to a given date string (YYYY-MM-DD).
 */
export function getDaysRemaining(dateString: string): number {
  if (!dateString) return -999;
  const target = new Date(dateString);
  const today = new Date();
  
  // Set times to midnight for accurate day difference
  target.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  
  const diffTime = target.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  return diffDays;
}

/**
 * Checks if a date is within the "soon" window (H-1 to H-4).
 */
export function isDepartingSoon(dateString: string, threshold: number = 4): boolean {
  const remaining = getDaysRemaining(dateString);
  return remaining > 0 && remaining <= threshold;
}

/**
 * Checks if a tour is starting today.
 */
export function isRunningToday(dateString: string): boolean {
  const remaining = getDaysRemaining(dateString);
  return remaining === 0;
}

/**
 * Formats the countdown label.
 */
export function getCountdownLabel(days: number): string {
  if (days === 0) return "Hari Ini";
  if (days === 1) return "Besok";
  if (days === 2) return "Lusa";
  if (days < 0) return "Selesai";
  return `${days} hari lagi`;
}
