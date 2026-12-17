export type StationId = 'desk' | 'penalty' | 'beats' | 'board' | 'sofa';
export interface RoomObject { id: StationId; label: string; x: number; z: number; radius: number }
export const roomObjects: RoomObject[] = [
  { id: 'desk', label: 'Zum Portfolio', x: 0, z: -2.5, radius: 2.05 },
  { id: 'penalty', label: 'Goofy Ahh Penalties spielen', x: 2.15, z: 0, radius: 1.6 },
  { id: 'penalty', label: 'Goofy Ahh Penalties spielen', x: 4.8, z: 3.45, radius: 1.4 },
  { id: 'beats', label: 'Beat-Studio öffnen', x: -4.2, z: 0, radius: 1.8 },
  { id: 'board', label: 'Whiteboard öffnen', x: 0, z: 5, radius: 2 },
  { id: 'sofa', label: 'Auf die Couch setzen', x: 3.55, z: 4.72, radius: 1.35 }
];
export const beats: { title: string; url: string }[] = [
  {title:'Momentum',url:'/beats/beat-01.mp3'},
  {title:'Afterglow',url:'/beats/beat-02.mp3'},
  {title:'Nightline',url:'/beats/beat-03.mp3'},
  {title:'Drift',url:'/beats/beat-04.mp3'},
  {title:'Horizons',url:'/beats/beat-05.mp3'},
  {title:'Pulse',url:'/beats/beat-06.mp3'}
];
