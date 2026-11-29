import { dateParts } from './calendar.js';

export const MEETING_ZONES = [
  { zone: 'Asia/Kolkata', label: 'India', short: 'India' },
  { zone: 'Australia/Sydney', label: 'Sydney, Australia', short: 'Sydney' },
] as const;

export function meetingTimes(value: string) {
  return MEETING_ZONES.map(({ zone, label, short }) => ({
    zone, label, short, ...dateParts(value, zone),
    day: new Intl.DateTimeFormat('en-AU', { timeZone: zone, weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(value)),
    displayTime: new Intl.DateTimeFormat('en-AU', { timeZone: zone, hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(value)).toUpperCase(),
    abbreviation: zone === 'Asia/Kolkata' ? 'IST' : new Intl.DateTimeFormat('en-AU', { timeZone: zone, timeZoneName: 'short' }).formatToParts(new Date(value)).find((part) => part.type === 'timeZoneName')?.value ?? zone,
  }));
}

export function meetingTimeLabel(value: string) {
  return meetingTimes(value).map((part) => `${part.displayTime} ${part.short} (${part.day})`).join(' · ');
}
