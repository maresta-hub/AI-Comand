export interface AnalyticFlowParams {
  x: number;
  branch: number;
  radius: number;
  time: number;
  seed: number;
  audio: number;
  capture?: number;
}

export default function analyticFlowY({
  x,
  branch,
  radius,
  time,
  seed,
  audio,
  capture = 0,
}: AnalyticFlowParams): number {
  const inner =
    Math.exp(
      -Math.pow(
        x / 0.72,
        2,
      ),
    );

  const outer =
    Math.exp(
      -Math.pow(
        x / 1.75,
        2,
      ),
    );

  const captureStrength =
    1 +
    capture * 0.35;

  const orbitalArc =
    branch *
    radius *
    (
      inner *
        captureStrength +
      outer * 0.32
    );

  const flow =
    Math.sin(
      x * 2.8 -
      time * 0.85 +
      seed,
    ) *
    inner *
    (
      0.026 +
      capture * 0.012
    );

  const fineFlow =
    Math.sin(
      x * 7.2 +
      time * 0.55 +
      seed * 1.7,
    ) *
    inner *
    (
      0.009 +
      capture * 0.006
    );

  const audioLift =
    branch *
    inner *
    audio *
    (
      0.045 +
      capture * 0.018
    );

  return (
    orbitalArc +
    flow +
    fineFlow +
    audioLift
  );
}