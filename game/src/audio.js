export function createAudio() {
  let context, output, engine, engineLevel;
  let muted = false;

  function unlock() {
    const AudioContext = window.AudioContext;
    if (!AudioContext) return;
    if (!context) {
      context = new AudioContext();
      output = context.createGain();
      output.gain.value = muted ? 0 : 0.34;
      output.connect(context.destination);
      engine = context.createOscillator();
      engineLevel = context.createGain();
      engine.type = 'triangle';
      engine.frequency.value = 49;
      engineLevel.gain.value = 0;
      engine.connect(engineLevel).connect(output);
      engine.start();
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
  }

  function tone(type, frequency, end, wait, duration, volume) {
    if (!context || context.state !== 'running' || muted) return;
    const start = context.currentTime + wait;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(end, start + duration);
    envelope.gain.setValueAtTime(0.001, start);
    envelope.gain.linearRampToValueAtTime(volume, start + Math.min(0.035, duration / 4));
    envelope.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(envelope).connect(output);
    oscillator.start(start);
    oscillator.stop(start + duration);
  }

  return {
    unlock,
    toggle() {
      muted = !muted;
      if (context) output.gain.setTargetAtTime(muted ? 0 : 0.34, context.currentTime, 0.018);
      return muted;
    },
    update(thrust, speed) {
      if (!context) return;
      engine.frequency.setTargetAtTime(49 + speed * 0.2, context.currentTime, 0.09);
      engineLevel.gain.setTargetAtTime(thrust * 0.18, context.currentTime, 0.075);
    },
    play(event) {
      if (event === 'scan') {
        tone('sine', 498, 780, 0, 0.19, 0.24);
        tone('sine', 915, 700, 0.13, 0.27, 0.11);
      }
      if (event === 'discovery') {
        for (const [index, note] of [392, 523.25, 659.25, 783.99].entries()) {
          tone('sine', note, note, index * 0.088, 0.42, 0.23);
        }
      }
      if (event === 'dock') tone('triangle', 153, 48, 0, 0.21, 0.32);
      if (event === 'impact') tone('sawtooth', 105, 41, 0, 0.28, 0.18);
    },
  };
}
