import { describe, expect, it } from 'vitest';
import { chatFileMetadata, MAX_CHAT_UPLOAD_BYTES, chatMediaKind } from '../shared/chat-media.js';
import { assertSmallDocx } from '../src/modules/team-chat/media.js';

describe('chat attachment validation', () => {
  it('cleans paths and accepts office files with missing browser MIME', () => {
    expect(chatFileMetadata('C:\\fakepath\\agenda.DOCX', 500, '').mime).toBe('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    expect(chatFileMetadata('../photo.png', 100, 'image/png').name).toBe('photo.png');
  });
  it('rejects executable, mismatched, empty and oversized files', () => {
    for (const [name, size, mime] of [['app.exe', 20, ''], ['photo.png', 20, 'text/html'], ['note.txt', 0, ''], ['movie.mp4', MAX_CHAT_UPLOAD_BYTES + 1, '']] as const) expect(() => chatFileMetadata(name, size, mime)).toThrow();
    expect(chatFileMetadata('movie.mp4', MAX_CHAT_UPLOAD_BYTES, 'video/mp4').size).toBe(MAX_CHAT_UPLOAD_BYTES);
    expect(chatMediaKind('audio/mpeg')).toBe('audio');
  });
  it('rejects malformed DOCX and ZIP bombs before parsing', () => {
    expect(() => assertSmallDocx(Buffer.from('invalid'))).toThrow();
    const zip = Buffer.alloc(68); zip.writeUInt32LE(0x02014b50, 0); zip.writeUInt32LE(11 * 1024 * 1024, 24); zip.writeUInt32LE(0x06054b50, 46); zip.writeUInt16LE(1, 56);
    expect(() => assertSmallDocx(zip)).toThrow('too large');
  });
});
