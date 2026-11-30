/* global AudioWorkletProcessor, registerProcessor, sampleRate */
/** Mono capture, averaged into 16 kHz PCM16 frames of 100 ms. */
class MiMiPcmCapture extends AudioWorkletProcessor {
  constructor() {
    super()
    this.samples = new Int16Array(1600)
    this.used = 0
    this.phase = 0
    this.sum = 0
    this.count = 0
    this.port.onmessage = ({ data }) => {
      if (data === 'flush') {
        if (this.used) this.port.postMessage(this.samples.slice(0, this.used).buffer)
        this.used = 0
        this.port.postMessage('flushed')
      }
    }
  }
  process(inputs) {
    const mono = inputs[0]?.[0]
    if (!mono) return true
    for (const value of mono) {
      this.sum += value
      this.count++
      this.phase += 16000
      if (this.phase < sampleRate) continue
      this.phase -= sampleRate
      this.samples[this.used++] = Math.round(
        Math.max(-1, Math.min(1, this.sum / this.count)) * 32767,
      )
      this.sum = 0
      this.count = 0
      if (this.used === this.samples.length) {
        this.port.postMessage(this.samples.buffer.slice(0))
        this.used = 0
      }
    }
    return true
  }
}
registerProcessor('mimi-pcm-capture', MiMiPcmCapture)
