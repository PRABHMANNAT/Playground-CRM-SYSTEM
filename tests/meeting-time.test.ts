import { describe, expect, it } from 'vitest';
import { meetingTimes } from '../shared/meeting-time';
import { zonedIso } from '../shared/calendar';
import { evidenceKind, evidenceMeetingId, isMeetingEvidence, meetingEvidenceInput, safeMeetingUrl } from '../apps/beta-web/src/features/company/meetingEvidence';

describe('India and Sydney meeting times', () => {
  it('shows the confirmed November meeting at 9 AM India and 2:30 PM Sydney', () => {
    const [india, sydney] = meetingTimes(zonedIso('2026-11-30', '09:00', 'Asia/Kolkata'));
    expect(india).toMatchObject({ date: '2026-11-30', time: '09:00' });
    expect(sydney).toMatchObject({ date: '2026-11-30', time: '14:30', abbreviation: 'AEDT' });
  });
  it('uses Sydney standard time in winter instead of a fixed offset', () => {
    expect(meetingTimes(zonedIso('2027-06-15', '09:00', 'Asia/Kolkata'))[1]).toMatchObject({ time: '13:30', abbreviation: 'AEST' });
  });
  it('keeps each local date when a meeting crosses midnight', () => {
    const [india, sydney] = meetingTimes(zonedIso('2026-11-30', '23:00', 'Asia/Kolkata'));
    expect(india.date).toBe('2026-11-30');
    expect(sydney).toMatchObject({ date: '2026-12-01', time: '04:30' });
  });
});
describe('Meeting records', () => {
  it('preserves transcript text and a link to the meeting in shared Memory', () => {
    const input = meetingEvidenceInput({ kind: 'transcript', title: ' Transcript ', body: 'Speaker: hello\nSpeaker: next point', meetingId: 'f02426ce-e3ea-4e3c-94a0-7bc1b8ce10b8', startsAt: '2026-11-30T03:30:00.000Z' });
    expect(input.type).toBe('manual_transcript'); expect(input.title).toBe('Transcript');
    const entry = { ...input, id: 'note', source: 'manual', createdAt: input.sourceDate!, status: 'active' };
    expect(evidenceKind(entry)).toBe('transcript'); expect(isMeetingEvidence(entry)).toBe(true);
    expect(evidenceMeetingId(entry)).toBe('f02426ce-e3ea-4e3c-94a0-7bc1b8ce10b8');
    expect(input.body).toContain('\n');
  });
  it('rejects unsafe links, empty records, and overlong imports', () => {
    expect(safeMeetingUrl('javascript:alert(1)')).toBeUndefined();
    expect(safeMeetingUrl('https://user:secret@example.com')).toBeUndefined();
    expect(safeMeetingUrl('https://playground-meet.vercel.app/playground-meet/example-room')).toContain('/playground-meet/');
    expect(() => meetingEvidenceInput({ kind: 'recording', title: 'Recording', body: 'javascript:alert(1)', meetingId: '' })).toThrow('valid recording link');
    expect(() => meetingEvidenceInput({ kind: 'note', title: 'Note', body: ' ', meetingId: '' })).toThrow('some content');
    expect(() => meetingEvidenceInput({ kind: 'transcript', title: 'Transcript', body: 'a'.repeat(60001), meetingId: '' })).toThrow('60,000');
  });
});
