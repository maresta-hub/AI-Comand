"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Download, Play, Square, Video, X } from "lucide-react";
import Link from "next/link";
import ChiefConsole from "@/components/ChiefConsole";
import useSignal from "@/components/plasma/useSignal";
import Shell from "@/components/Shell";
import Network from "@/components/Network";
import Approvals from "@/components/Approvals";
import Operational from "@/components/Operational";
import { nav } from "@/components/Routes";
import { views } from "@/mocks";
import type { ModuleKey } from "@/types";
import { startMovie } from "./record";
import "../(operations)/operations.css";
import "./review.css";

const times = [0, 10.6, 15, 18.6, 22.2, 25.8, 29.4, 33];

export default function Review() {
  const [scene, setScene] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [recording, setRecording] = useState(false);
  const [result, setResult] = useState("");
  const [file, setFile] = useState<{ url: string; name: string } | null>(null);
  const [watch, setWatch] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const timer = useRef<number[]>([]);
  const movie = useRef<ReturnType<typeof startMovie> | null>(null);
  const signal = useSignal();
  const [href, label] = nav[scene];
  const section = href.substring(1) as ModuleKey;
  useEffect(
    () => () => {
      if (file) URL.revokeObjectURL(file.url);
    },
    [file],
  );
  useEffect(
    () => () => {
      timer.current.forEach(clearTimeout);
      movie.current?.();
    },
    [],
  );
  function cancel() {
    timer.current.forEach(clearTimeout);
    timer.current = [];
    movie.current?.();
    movie.current = null;
    void signal.activate("idle");
    setPlaying(false);
    setRecording(false);
    setScene(0);
    setResult("");
  }
  async function run(record: boolean) {
    if (!stage.current?.querySelector("canvas")) {
      setResult("Wait for the core to load and try again.");
      return;
    }
    setResult("");
    setPlaying(true);
    setRecording(record);
    let started = false;
    await signal.activate("speaking", false, undefined, (context, meter) => {
      if (record && stage.current) {
        movie.current = startMovie(stage.current, context, meter, (blob) => {
          if (blob) {
            setFile({
              url: URL.createObjectURL(blob),
              name:
                "Jarvis-Walkthrough." +
                (blob.type.includes("mp4") ? "mp4" : "webm"),
            });
            setResult("Recording ready");
          } else
            setResult("Recording unavailable in this browser. Try Play tour.");
        });
      }
      started = true;
      timer.current = times.slice(1).map((time, i) =>
        window.setTimeout(() => {
          if (i + 1 === nav.length) {
            movie.current?.(true);
            movie.current = null;
            setPlaying(false);
            setRecording(false);
            setScene(0);
            if (!record) setResult("Tour complete");
          } else setScene(i + 1);
        }, time * 1000),
      );
    });
    if (!started) {
      setPlaying(false);
      setRecording(false);
      setResult("Unable to start. Try Play tour with audio enabled.");
    }
  }
  return (
    <div className="tour">
      <div className="tour-stage" ref={stage} inert>
        {!scene ? (
          <ChiefConsole presentation={signal} />
        ) : (
          <Shell key={scene} activePath={href}>
            {scene === 1 ? (
              <Network />
            ) : scene === 2 ? (
              <Approvals />
            ) : (
              <Operational data={views[section]} section={section} />
            )}
          </Shell>
        )}
      </div>
      <footer className="tour-bar">
        <Link href={href} className="tour-back" onClick={cancel}>
          <ArrowLeft size={17} />
          <span>Open {label}</span>
        </Link>
        <div role="status" className="tour-info">
          {playing
            ? (recording ? "Recording · " : "") + label
            : result || "7 views · 33s · Demo audio"}
        </div>
        <div className="tour-actions">
          {playing ? (
            <button onClick={cancel}>
              <Square size={15} />
              Stop
            </button>
          ) : (
            <>
              {file && (
                <>
                  <button onClick={() => setWatch(true)}>Watch</button>
                  <a download={file.name} href={file.url}>
                    <Download size={15} />
                    Save video
                  </a>
                </>
              )}
              <button className="tour-start" onClick={() => void run(false)}>
                <Play size={15} />
                Play tour
              </button>
              {!file && (
                <button
                  title="Record the project views and demo sound only"
                  onClick={() => void run(true)}
                >
                  <Video size={15} />
                  Record tour
                </button>
              )}
            </>
          )}
        </div>
        {playing && <i className="tour-progress" />}
      </footer>
      {watch && file && (
        <div className="movie-preview">
          <button aria-label="Close playback" onClick={() => setWatch(false)}>
            <X />
          </button>
          <video playsInline autoPlay controls src={file.url} />
        </div>
      )}
    </div>
  );
}
