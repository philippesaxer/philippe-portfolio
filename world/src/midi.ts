import { isEnglish } from '../../i18n.js';
export const pianoNotes = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84, 86, 88, 89];
export const drumPads = ['Kick', 'Snare', 'Hi-Hat', 'Open Hat', 'Clap', 'Low Tom', 'High Tom', 'Rim'];
export function noteName(midi: number) {
  return (
    ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', isEnglish ? 'B' : 'H'][midi % 12] +
    (Math.floor(midi / 12) - 1)
  );
}
