import { describe, expect, it } from 'vitest';
import { encoderWav } from '../../src/ecoute/wav';

const texte = (o: Uint8Array, debut: number, n: number) => String.fromCharCode(...o.slice(debut, debut + n));
const vue = (o: Uint8Array) => new DataView(o.buffer, o.byteOffset, o.byteLength);

describe('encoderWav', () => {
  const wav = encoderWav(new Float32Array([0, 0.5, -0.5, 1]), 16000);

  it('écrit un en-tête RIFF/WAVE avec un bloc fmt PCM mono 16 bits à la bonne fréquence', () => {
    const v = vue(wav);
    expect(texte(wav, 0, 4)).toBe('RIFF');
    expect(texte(wav, 8, 4)).toBe('WAVE');
    expect(texte(wav, 12, 4)).toBe('fmt ');
    expect(v.getUint16(20, true)).toBe(1);
    expect(v.getUint16(22, true)).toBe(1);
    expect(v.getUint32(24, true)).toBe(16000);
    expect(v.getUint16(34, true)).toBe(16);
  });

  it('la taille des données vaut 2 octets par échantillon et le fichier est cohérent', () => {
    const v = vue(wav);
    expect(texte(wav, 36, 4)).toBe('data');
    expect(v.getUint32(40, true)).toBe(8);
    expect(wav.length).toBe(44 + 8);
    expect(v.getUint32(4, true)).toBe(wav.length - 8);
  });

  it('convertit en entiers signés 16 bits petit-boutistes', () => {
    const v = vue(wav);
    expect(v.getInt16(44, true)).toBe(0);
    expect(v.getInt16(46, true)).toBeGreaterThan(16000);
    expect(v.getInt16(46, true)).toBeLessThan(16500);
    expect(v.getInt16(48, true)).toBeLessThan(-16000);
    expect(v.getInt16(48, true)).toBeGreaterThan(-16500);
    expect(v.getInt16(50, true)).toBe(32767);
  });

  it('écrête les valeurs hors de [-1, 1]', () => {
    const v = vue(encoderWav(new Float32Array([2, -3, 1, -1]), 8000));
    expect(v.getInt16(44, true)).toBe(32767);
    expect(v.getInt16(46, true)).toBeLessThanOrEqual(-32767);
    expect(v.getInt16(46, true)).toBe(v.getInt16(50, true));
    expect(v.getInt16(48, true)).toBe(32767);
  });

  it('un enregistrement vide donne un en-tête seul', () => {
    const vide = encoderWav(new Float32Array(0), 44100);
    expect(vide.length).toBe(44);
    expect(vue(vide).getUint32(40, true)).toBe(0);
    expect(vue(vide).getUint32(24, true)).toBe(44100);
  });
});
