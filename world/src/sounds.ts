// Short synthesized sounds. Audio is optional: a browser that blocks it never stops the visit.
export class Sounds {
  muted = false;
  private context: AudioContext | null = null;
  private stepNoise: AudioBuffer | null = null;

  tone(frequency: number, duration = 0.09) {
    this.play((context) => {
      const oscillator = context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      oscillator.connect(this.fadingGain(context, 0.035, duration));
      oscillator.start();
      oscillator.stop(context.currentTime + duration);
    });
  }

  // A soft thud on the rug, a brighter knock on the wooden floor.
  footstep(onRug: boolean) {
    this.play((context) => {
      this.stepNoise ||= createNoise(context, 0.16);
      const duration = onRug ? 0.14 : 0.07;
      const source = context.createBufferSource(),
        filter = context.createBiquadFilter();
      source.buffer = this.stepNoise;
      source.playbackRate.value = 0.9 + Math.random() * 0.2;
      filter.type = 'lowpass';
      filter.frequency.value = onRug ? 240 : 950;
      source.connect(filter);
      filter.connect(this.fadingGain(context, onRug ? 0.05 : 0.045, duration));
      source.start();
      source.stop(context.currentTime + duration);
    });
  }

  private play(sound: (context: AudioContext) => void) {
    if (this.muted) return;
    try {
      this.context ||= new AudioContext();
      if (this.context.state === 'suspended') void this.context.resume();
      sound(this.context);
    } catch {
      /* Audio is optional. */
    }
  }

  private fadingGain(context: AudioContext, volume: number, duration: number) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    gain.connect(context.destination);
    return gain;
  }
}

export function createNoise(context: AudioContext, seconds: number) {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * seconds), context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}
