/* Collects microphone samples on the audio thread, so nothing is lost while the screen is busy. */
class Capture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.b = new Float32Array(512);
    this.n = 0;
  }
  process(inputs) {
    const x = inputs[0] && inputs[0][0];
    if (!x) return true;
    for (let i = 0; i < x.length; i++) {
      this.b[this.n++] = x[i];
      if (this.n === 512) {
        this.port.postMessage({ x: this.b, f: currentFrame + i + 1 });
        this.n = 0;
      }
    }
    return true;
  }
}
registerProcessor('capture', Capture);
