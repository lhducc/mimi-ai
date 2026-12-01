/** Capture after a gesture; release tracks even if permission arrives after cancel. */
export class Microphone {
  private stream: MediaStream | null = null
  private context: AudioContext | null = null
  private node: AudioWorkletNode | null = null
  private source: MediaStreamAudioSourceNode | null = null
  private closed = false
  private flushed: (() => void) | undefined

  async open() {
    if (!navigator.mediaDevices?.getUserMedia) throw Error('Microphone unavailable')
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    })
    if (this.closed) {
      stream.getTracks().forEach((track) => track.stop())
      return false
    }
    this.stream = stream
    this.context = new AudioContext({ sampleRate: 16000 })
    await this.context.resume()
    await this.context.audioWorklet.addModule(new URL('./pcm-worklet.js', import.meta.url).href)
    return !this.closed
  }

  start(onPcm: (data: ArrayBuffer) => void, onEnded: () => void) {
    if (!this.context || !this.stream || this.closed) return
    this.node = new AudioWorkletNode(this.context, 'mimi-pcm-capture')
    this.node.port.onmessage = ({ data }) => {
      if (data === 'flushed') this.flushed?.()
      else if (data instanceof ArrayBuffer && !this.closed) onPcm(data)
    }
    this.stream.getAudioTracks().forEach((track) => {
      track.onended = onEnded
    })
    this.source = this.context.createMediaStreamSource(this.stream)
    this.source.connect(this.node)
    // Worklet outputs are silent; the microphone is never played to speakers.
    this.node.connect(this.context.destination)
  }

  async finish() {
    this.source?.disconnect()
    if (this.node && !this.closed) {
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, 250)
        this.flushed = () => {
          clearTimeout(timer)
          resolve()
        }
        this.node?.port.postMessage('flush')
      })
    }
    this.close()
  }

  close() {
    this.closed = true
    this.flushed?.()
    this.source?.disconnect()
    this.node?.disconnect()
    if (this.node) this.node.port.onmessage = null
    this.stream?.getTracks().forEach((track) => {
      track.onended = null
      track.stop()
    })
    if (this.context) void this.context.close().catch(() => {})
    this.context = null
    this.stream = null
    this.node = null
  }
}
