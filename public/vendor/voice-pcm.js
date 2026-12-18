// The input is mixed to mono by the node. Leave its output silent.
class VoicePCM extends AudioWorkletProcessor {
  pcm = new DataView(new ArrayBuffer(15 * 16000 * 2));
  count = 0;
  weight = 0;
  sum = 0;
  energy = 0;
  onset = 0;
  voiced = 0;
  quiet = 0;

  process(inputs) {
    if (!this.pcm) return false;
    const channel = inputs[0][0];
    if (!channel) return true;
    for (let i = 0; i < channel.length; i++) {
      // Average each 1/16000 s interval, carrying fractional samples across blocks.
      let remaining = 16000;
      while (remaining > 0) {
        const width = Math.min(remaining, sampleRate - this.weight);
        this.sum += width * channel[i];
        this.weight += width;
        remaining -= width;
        if (this.weight < sampleRate) continue;
        const value = this.sum / sampleRate;
        this.weight = this.sum = 0;
        this.pcm.setInt16(this.count * 2, Math.max(-32768, Math.min(32767, Math.round(value * 32768))), true);
        this.energy += value * value;
        this.count++;
        if (this.count % 320 === 0 && this.finishFrame()) return false;
      }
    }
    return true;
  }

  finishFrame() {
    // Ignore brief clicks. Require 120 ms of activity and end after 900 ms of quiet.
    if (this.energy > 320 * 0.009 ** 2) {
      if (this.voiced === 0) this.onset = Math.max(0, this.count - 5120);
      this.voiced++;
      this.quiet = 0;
    } else if (++this.quiet >= 10 && this.voiced < 6) {
      this.voiced = 0;
    }
    this.energy = 0;
    const speech = this.voiced >= 6;
    if (this.count * 2 < this.pcm.byteLength && !(speech && this.quiet >= 45)) return false;
    const clip = speech ? this.pcm.buffer.slice(this.onset * 2, this.count * 2) : new ArrayBuffer(0);
    this.pcm = null;
    this.port.postMessage(clip, [clip]);
    return true;
  }
}

registerProcessor("voice-pcm", VoicePCM);
