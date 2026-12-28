/* Runs on the audio thread: sends about the last 43 ms from the microphone to the page, four times that
   often. A slow microphone, such as a headset's, has fewer samples in that time. */
const SIZE = sampleRate > 34000 ? 2048 : 1024;
class Capture extends AudioWorkletProcessor {
  samples = new Float32Array(SIZE);
  fresh = 0;
  process([[input]]) {
    if (!input) return true;
    this.samples.copyWithin(0, input.length);
    this.samples.set(input, SIZE - input.length);
    this.fresh += input.length;
    if (this.fresh >= SIZE / 4) {
      this.fresh = 0;
      this.port.postMessage({ samples: this.samples, time: (currentFrame + input.length) / sampleRate });
    }
    return true;
  }
}
registerProcessor('capture', Capture);
