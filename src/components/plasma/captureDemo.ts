// Only the WebGL canvas and the built-in audio sample enter this recording.
// No screen capture, microphone stream, file uploads or server storage.
export function captureDemo(
  canvas: HTMLCanvasElement,
  ac: AudioContext,
  meter: AnalyserNode,
  done: (clip: Blob | null) => void,
) {
  const mimeType = [
    "video/webm;codecs=vp8,opus",
    "video/webm",
    "video/mp4",
  ].find((type) => MediaRecorder.isTypeSupported(type));
  if (!mimeType || !canvas.captureStream)
    throw new Error("Recording unsupported");
  const stream = canvas.captureStream(30);
  const audio = ac.createMediaStreamDestination();
  meter.connect(audio);
  for (const track of audio.stream.getAudioTracks()) stream.addTrack(track);
  const chunks: Blob[] = [];
  let save = false;
  const release = () => stream.getTracks().forEach((track) => track.stop());
  try {
    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 8500000,
    });
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    recorder.onerror = () => {
      save = false;
      done(null);
    };
    recorder.onstop = () => {
      release();
      if (save)
        done(chunks.length ? new Blob(chunks, { type: mimeType }) : null);
    };
    recorder.start();
    return (finished = false) => {
      save = finished;
      if (recorder.state !== "inactive") recorder.stop();
    };
  } catch (error) {
    release();
    throw error;
  }
}
