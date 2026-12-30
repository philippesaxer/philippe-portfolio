// Small synthesizer: no sample downloads and no autoplay. It starts only on user input.
export class StudioInstrument {
  private output: GainNode;
  private noise: AudioBuffer;
  constructor(private context: AudioContext) {
    this.output = context.createGain();
    this.output.gain.value = 0.65;
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.knee.value = 12;
    limiter.ratio.value = 8;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.18;
    this.output.connect(limiter);
    limiter.connect(context.destination);
    this.noise = context.createBuffer(1, Math.ceil(context.sampleRate * 0.6), context.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  setVolume(value: number) {
    this.output.gain.value = Math.max(0, Math.min(1, value)) * 0.8;
  }
  note(midi: number): () => void {
    const ctx = this.context,
      now = ctx.currentTime,
      frequency = 440 * Math.pow(2, (midi - 69) / 12);
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(0.2, now + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.12, now + 0.18);
    envelope.connect(this.output);
    const fundamental = ctx.createOscillator();
    fundamental.type = 'triangle';
    fundamental.frequency.setValueAtTime(frequency, now);
    fundamental.connect(envelope);
    const harmonic = ctx.createOscillator(),
      harmonicGain = ctx.createGain();
    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(frequency * 2, now);
    harmonicGain.gain.value = 0.18;
    harmonic.connect(harmonicGain);
    harmonicGain.connect(envelope);
    fundamental.start(now);
    harmonic.start(now);
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const release = () => {
      if (stopped) return;
      stopped = true;
      clearTimeout(timer);
      const t = ctx.currentTime;
      envelope.gain.cancelScheduledValues(t);
      envelope.gain.setValueAtTime(Math.max(0.0001, envelope.gain.value), t);
      envelope.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      fundamental.stop(t + 0.18);
      harmonic.stop(t + 0.18);
      fundamental.onended = () => {
        fundamental.disconnect();
        harmonic.disconnect();
        harmonicGain.disconnect();
        envelope.disconnect();
      };
    };
    timer = setTimeout(release, 8000);
    return release;
  }
  pad(index: number) {
    const ctx = this.context,
      now = ctx.currentTime;
    const tone = (start: number, end: number, duration: number, volume: number, type: OscillatorType = 'sine') => {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(start, now);
      osc.frequency.exponentialRampToValueAtTime(end, now + duration);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.output);
      osc.start(now);
      osc.stop(now + duration + 0.02);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
    };
    const noise = (duration: number, cutoff: number, volume: number, filterType: BiquadFilterType, offset = 0) => {
      const start = now + offset,
        source = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        gain = ctx.createGain();
      source.buffer = this.noise;
      filter.type = filterType;
      filter.frequency.value = cutoff;
      filter.Q.value = filterType === 'bandpass' ? 0.8 : 0.7;
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.output);
      source.start(start);
      source.stop(start + duration + 0.01);
      source.onended = () => {
        source.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
    };
    switch (index) {
      case 0:
        tone(150, 42, 0.32, 0.48);
        break;
      case 1:
        noise(0.22, 1600, 0.28, 'bandpass');
        tone(220, 125, 0.15, 0.15, 'triangle');
        break;
      case 2:
        noise(0.075, 7000, 0.18, 'highpass');
        break;
      case 3:
        noise(0.42, 6000, 0.17, 'highpass');
        break;
      case 4:
        noise(0.13, 1800, 0.19, 'bandpass');
        noise(0.13, 1800, 0.14, 'bandpass', 0.026);
        noise(0.17, 1800, 0.13, 'bandpass', 0.052);
        break;
      case 5:
        tone(155, 72, 0.3, 0.38, 'triangle');
        break;
      case 6:
        tone(270, 135, 0.23, 0.3, 'triangle');
        break;
      case 7:
        tone(1450, 820, 0.07, 0.18, 'triangle');
        noise(0.045, 3200, 0.08, 'highpass');
        break;
    }
  }
}
