export type StationId = 'desk' | 'penalty' | 'beats' | 'board';
export interface RoomObject { id: StationId; label: string; x: number; z: number; radius: number }
export const roomObjects: RoomObject[] = [
  { id: 'desk', label: 'Zum Portfolio', x: 0, z: -2.5, radius: 2.05 },
  { id: 'penalty', label: 'Penalty spielen', x: 2.95, z: 0, radius: 1.6 },
  { id: 'beats', label: 'Beat-Station öffnen', x: -4.5, z: -1, radius: 1.8 },
  { id: 'board', label: 'Whiteboard öffnen', x: 0, z: 5, radius: 2 }
];
// Add files to public/beats and entries here when the tracks are ready.
export const beats: { title: string; url: string }[] = [];
