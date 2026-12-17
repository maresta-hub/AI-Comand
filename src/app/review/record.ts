// Local-only composition. Capture our own WebGL surface and the rendered demo
// panels. No screen-sharing permission, active window, microphone or account data.
async function renderPanel(root: HTMLElement, width: number, height: number) {
  const copy = root.cloneNode(true) as HTMLElement;
  copy
    .querySelectorAll("script,iframe,video,audio,object,embed,style,link")
    .forEach((n) => n.remove());
  const canvases = root.querySelectorAll("canvas");
  copy.querySelectorAll("canvas").forEach((node, i) => {
    const image = document.createElement("img");
    image.src = canvases[i].toDataURL("image/png");
    image.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
    node.replaceWith(image);
  });
  const css = Array.from(document.styleSheets)
    .flatMap((sheet) => {
      try {
        return Array.from(sheet.cssRules, (r) => r.cssText);
      } catch {
        return [];
      }
    })
    .filter((rule) => !rule.includes("@font-face") && !rule.includes("@import"))
    .join("\n");
  const wrap = document.createElement("div");
  wrap.setAttribute(
    "style",
    "width:" +
      width +
      "px;height:" +
      height +
      "px;overflow:hidden;background:#030816",
  );
  const style = document.createElement("style");
  style.textContent =
    css +
    "\n*{animation:none!important;transition:none!important}.shell{min-height:100vh}";
  wrap.append(style, copy);
  const xml = new XMLSerializer().serializeToString(wrap);
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    width +
    '" height="' +
    height +
    '"><foreignObject width="100%" height="100%">' +
    xml +
    "</foreignObject></svg>";
  const image = new Image();
  image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  await image.decode();
  const test = document.createElement("canvas");
  test.width = width;
  test.height = height;
  const ctx = test.getContext("2d")!;
  ctx.drawImage(image, 0, 0);
  ctx.getImageData(0, 0, 1, 1);
  return test;
}

export function startMovie(
  stage: HTMLElement,
  ac: AudioContext,
  meter: AnalyserNode,
  done: (blob: Blob | null) => void,
) {
  const source = stage.querySelector("canvas");
  const type = ["video/webm;codecs=vp8,opus", "video/webm", "video/mp4"].find(
    (t) => MediaRecorder.isTypeSupported(t),
  );
  if (!source?.captureStream || !type) throw new Error("Recording unsupported");
  const width = stage.clientWidth,
    height = stage.clientHeight;
  const out = document.createElement("canvas");
  const ratio = Math.min(1.5, 1920 / Math.max(width, height));
  out.width = 2 * Math.round((width * ratio) / 2);
  out.height = 2 * Math.round((height * ratio) / 2);
  const ctx = out.getContext("2d", { alpha: false })!;
  ctx.scale(out.width / width, out.height / height);
  const video = document.createElement("video");
  const stream = source.captureStream(30);
  video.muted = true;
  video.playsInline = true;
  video.srcObject = stream;
  const dest = out.captureStream(30);
  const audio = ac.createMediaStreamDestination();
  meter.connect(audio);
  audio.stream.getAudioTracks().forEach((t) => dest.addTrack(t));
  const chunks: Blob[] = [];
  let stop = false,
    save = false,
    raf = 0,
    hasFrames = false,
    failed = false;
  let panel: HTMLCanvasElement | null = null,
    rendering = false;
  let lastPanel = -Infinity,
    previous: Element | null = null;
  const release = () => {
    cancelAnimationFrame(raf);
    [stream, dest].forEach((s) => s.getTracks().forEach((t) => t.stop()));
    video.pause();
    video.srcObject = null;
  };
  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(dest, {
      mimeType: type,
      videoBitsPerSecond: 7500000,
    });
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    recorder.onstop = () => {
      release();
      if (save || failed)
        done(
          !failed && hasFrames && chunks.length && panel
            ? new Blob(chunks, { type: recorder.mimeType })
            : null,
        );
    };
    recorder.onerror = () => {
      failed = true;
      release();
    };
    recorder.start(1000);
  } catch (error) {
    release();
    throw error;
  }
  const finish = (keep = false) => {
    if (stop) return;
    stop = true;
    save = keep;
    cancelAnimationFrame(raf);
    if (recorder.state !== "inactive") recorder.stop();
    else release();
  };
  void video.play().catch(() => {
    if (!stop && !hasFrames) {
      failed = true;
      finish();
    }
  });
  function frame(t: number) {
    if (stop) return;
    const view = stage.querySelector<HTMLElement>(".shell");
    if (view) {
      if (
        !rendering &&
        (view !== previous ||
          (view.querySelector(".network") && t - lastPanel > 350))
      ) {
        previous = view;
        lastPanel = t;
        rendering = true;
        void renderPanel(view, width, height)
          .then((result) => {
            panel = result;
          })
          .catch(() => {
            failed = true;
            finish();
          })
          .finally(() => {
            rendering = false;
          });
      }
      if (panel) ctx.drawImage(panel, 0, 0, width, height);
    } else if (video.readyState >= 2) {
      hasFrames = true;
      ctx.fillStyle = "#020615";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(video, 0, -height * 0.034, width, height);
      ctx.fillStyle = "#d7edff";
      ctx.font = "600 13px Segoe UI, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("J A R V I S", width * 0.045, 36);
      ctx.textAlign = "right";
      ctx.fillText("Voice demo", width * 0.955, 36);
      ctx.textAlign = "center";
      ctx.font = "600 15px Segoe UI, sans-serif";
      ctx.fillText(
        stage.querySelector(".signal-status")?.textContent?.toUpperCase() ||
          "STANDING BY",
        width / 2,
        height - 50,
      );
      ctx.fillStyle = "#98ccff";
      ctx.font = "14px Segoe UI, sans-serif";
      ctx.fillText(
        stage.querySelector(".voice-trace span")?.textContent || "",
        width / 2,
        height - 25,
      );
    }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return finish;
}
