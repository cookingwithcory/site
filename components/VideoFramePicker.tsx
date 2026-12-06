"use client";

import { useEffect, useRef, useState } from "react";

import { coverCrop } from "@/lib/photos";

/** Where the picker starts: near the end, where a cooking video usually shows the finished dish. */
const START_AT = 0.85;

/** Draws the 4:3 part of the video's current frame that the recipe cards show, and returns it as a JPEG. */
function captureFrame(video: HTMLVideoElement, verticalPercent: number): Promise<Blob> {
  const crop = coverCrop(video.videoWidth, video.videoHeight, verticalPercent);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(crop.width);
  canvas.height = Math.round(crop.height);
  canvas.getContext("2d")!.drawImage(
    video, crop.x, crop.y, crop.width, crop.height, 0, 0, canvas.width, canvas.height,
  );
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("That frame could not be read."))),
      "image/jpeg",
      0.92,
    );
  });
}

/**
 * The recipe's one video cover: shows the saved one, lets Cory replace it with a frame from the video file on the
 * iPad (the reel's own cover is often not the food), or remove it.
 * The video never leaves the device: only the chosen frame is handed back, and the form uploads it on save.
 */
export function VideoFramePicker({ saved, onPick, onRemove }: {
  /** The cover already saved with the recipe, if any. */
  saved: string | null;
  /** A new frame, which replaces the saved cover on save. */
  onPick: (frame: Blob) => void;
  /** No cover at all: drops both a picked frame and the saved cover. */
  onRemove: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [source, setSource] = useState("");
  const [duration, setDuration] = useState(0);
  const [time, setTime] = useState(0);
  // Where the card's 4:3 window sits on a tall video: 0 top, 100 bottom. 50 is what the cards showed before.
  const [vertical, setVertical] = useState(50);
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
    setVertical(50);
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
      const frame = await captureFrame(videoRef.current!, vertical);
      setPicked(URL.createObjectURL(frame));
      setSource("");
      onPick(frame);
    } catch (caught) {
      setProblem(caught instanceof Error ? caught.message : "That frame could not be read.");
    }
  }

  function remove(): void {
    setPicked("");
    onRemove();
  }

  const shown = picked || saved;

  return (
    <div className="mt-4">
      <p>Cover from the video (optional)</p>
      <p className="text-base text-navy/70">Choose the video from your photos, slide to the best shot of the food, then move it up or down to frame it.</p>
      {shown && !source && (
        <div className="mt-2 flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={shown} alt="" className="h-28 w-28 rounded-lg object-cover" />
          <div>
            <p className="text-base text-navy/70">
              {picked ? "Saved as the cover when you save the recipe." : "From the video. Shown until you add a photo."}
            </p>
            <button type="button" onClick={remove} className="mt-1 text-base text-red-700 underline">
              Remove
            </button>
          </div>
        </div>
      )}
      {/* A new video's frame takes the place of the cover above, so there is only ever one. */}
      <input type="file" accept="video/*" onChange={chooseFile} onClick={(event) => { event.currentTarget.value = ""; }}
        aria-label={shown ? "Choose a video to replace the cover" : "Choose a video"}
        className="mt-2 block file:mr-4 file:rounded-lg file:border-0 file:bg-navy file:px-5 file:py-3 file:text-lg file:font-semibold file:text-white"
      />
      {source && (
        <div className="mt-3 max-w-sm">
          <div className="flex gap-3">
            {/* Same 4:3 window and cropping as the recipe cards, so what shows here is what gets saved. */}
            <video
              ref={videoRef}
              src={source}
              muted
              playsInline
              preload="auto"
              onLoadedMetadata={loaded}
              onError={() => setProblem("This video can't be opened in this browser. Try Safari, or add a photo instead.")}
              style={{ objectPosition: `50% ${vertical}%` }}
              className="aspect-4/3 min-w-0 flex-1 rounded-lg bg-black object-cover"
            />
            {duration > 0 && (
              <input type="range" min={0} max={100} step={1} value={vertical}
                onChange={(event) => setVertical(Number(event.target.value))}
                aria-label="Move the frame up or down" aria-orientation="vertical"
                style={{ writingMode: "vertical-lr" }}
                className="w-8"
              />
            )}
          </div>
          {duration > 0 && (
            <>
              <input type="range" min={0} max={duration} step={0.1} value={time} onChange={seek}
                aria-label="Move through the video" className="mt-3 w-full"
              />
              <div className="mt-2 flex items-center gap-4">
                <button type="button" onClick={useFrame} className="button">Use this frame</button>
                <button type="button" onClick={() => setSource("")} className="text-base underline">Cancel</button>
              </div>
            </>
          )}
        </div>
      )}
      {problem && <p role="alert" className="mt-2 text-base text-red-700">{problem}</p>}
    </div>
  );
}
