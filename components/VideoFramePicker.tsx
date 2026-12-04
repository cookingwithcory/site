"use client";

import { useEffect, useRef, useState } from "react";

/** Where the picker starts: near the end, where a cooking video usually shows the finished dish. */
const START_AT = 0.85;

/** Draws the video's current frame and returns it as a JPEG. */
function captureFrame(video: HTMLVideoElement): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d")!.drawImage(video, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("That frame could not be read."))),
      "image/jpeg",
      0.92,
    );
  });
}

/**
 * Lets Cory pick the cover from the video file on the iPad, because the reel's own cover is often not the food.
 * The video never leaves the device: only the chosen frame is handed back, and the form uploads it on save.
 */
export function VideoFramePicker({ onPick }: { onPick: (frame: Blob | null) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [source, setSource] = useState("");
  const [duration, setDuration] = useState(0);
  const [time, setTime] = useState(0);
  const [picked, setPicked] = useState("");
  const [problem, setProblem] = useState("");

  // Object URLs hold the file in memory until they are let go.
  useEffect(() => () => {
    if (source) {
      URL.revokeObjectURL(source);
    }
  }, [source]);
  useEffect(() => () => {
    if (picked) {
      URL.revokeObjectURL(picked);
    }
  }, [picked]);

  function chooseFile(event: React.ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0];
    setProblem("");
    setDuration(0);
    setSource(file ? URL.createObjectURL(file) : "");
  }

  function loaded(): void {
    const video = videoRef.current!;
    setDuration(video.duration);
    const start = video.duration * START_AT;
    video.currentTime = start;
    setTime(start);
  }

  function seek(event: React.ChangeEvent<HTMLInputElement>): void {
    const next = Number(event.target.value);
    videoRef.current!.currentTime = next;
    setTime(next);
  }

  async function useFrame(): Promise<void> {
    try {
      const frame = await captureFrame(videoRef.current!);
      setPicked(URL.createObjectURL(frame));
      setSource("");
      onPick(frame);
    } catch (caught) {
      setProblem(caught instanceof Error ? caught.message : "That frame could not be read.");
    }
  }

  function clear(): void {
    setPicked("");
    onPick(null);
  }

  return (
    <div className="mt-4">
      <p>Cover from the video (optional)</p>
      <p className="text-base text-navy/70">Choose the video from your photos and slide to the best shot of the food.</p>
      {picked && (
        <div className="mt-2 flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={picked} alt="" className="h-28 w-28 rounded-lg object-cover" />
          <div>
            <p className="text-base text-navy/70">Saved as the cover when you save the recipe.</p>
            <button type="button" onClick={clear} className="mt-1 text-base text-red-700 underline">
              Don&apos;t use it
            </button>
          </div>
        </div>
      )}
      {!picked && (
        <input type="file" accept="video/*" onChange={chooseFile} aria-label="Choose a video"
          className="mt-2 block file:mr-4 file:rounded-lg file:border-0 file:bg-navy file:px-5 file:py-3 file:text-lg file:font-semibold file:text-white"
        />
      )}
      {source && (
        <div className="mt-3 max-w-sm">
          <video
            ref={videoRef}
            src={source}
            muted
            playsInline
            preload="auto"
            onLoadedMetadata={loaded}
            onError={() => setProblem("This video can't be opened in this browser. Try Safari, or add a photo instead.")}
            className="w-full rounded-lg bg-black"
          />
          {duration > 0 && (
            <>
              <input type="range" min={0} max={duration} step={0.1} value={time} onChange={seek}
                aria-label="Move through the video" className="mt-3 w-full"
              />
              <button type="button" onClick={useFrame} className="button mt-2">Use this frame</button>
            </>
          )}
        </div>
      )}
      {problem && <p role="alert" className="mt-2 text-base text-red-700">{problem}</p>}
    </div>
  );
}
