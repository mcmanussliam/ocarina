/* Runs on the audio thread: sends the last 2,048 microphone samples to the page, every 512. */
class Capture extends AudioWorkletProcessor {
  samples = new Float32Array(2048);
  fresh = 0;
  process([[input]]) {
    if (!input) return true;
    this.samples.copyWithin(0, input.length);
    this.samples.set(input, 2048 - input.length);
    this.fresh += input.length;
    if (this.fresh >= 512) {
      this.fresh = 0;
      this.port.postMessage({ samples: this.samples, time: (currentFrame + input.length) / sampleRate });
    }
    return true;
  }
}
registerProcessor('capture', Capture);
