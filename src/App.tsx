import { useEffect, useRef, useState } from "react";
import { CompareSlider, type CompareSliderHandle } from "./components/CompareSlider";
import { ImageDrop } from "./components/ImageDrop";
import { useLocalImage } from "./hooks/useLocalImage";
import { useTheme } from "./hooks/useTheme";

export default function App() {
  const before = useLocalImage();
  const after = useLocalImage();
  const [beforeLabel, setBeforeLabel] = useState("Before");
  const [afterLabel, setAfterLabel] = useState("After");
  const [position, setPosition] = useState(50);
  const slider = useRef<CompareSliderHandle>(null);
  const { theme, toggle } = useTheme();

  const ready = Boolean(before.image && after.image);
  const ratioB = before.image ? before.image.width / before.image.height : null;
  const ratioA = after.image ? after.image.width / after.image.height : null;
  const mismatch = ratioA !== null && ratioB !== null && Math.abs(ratioA - ratioB) > 0.01;

  // Paste an image to fill the first empty slot.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = Array.from(e.clipboardData?.items ?? []).find((i) => i.type.startsWith("image/"));
      const file = item?.getAsFile();
      if (!file) return;
      e.preventDefault();
      (before.image ? after : before).load(file);
    };
    // Keep the browser from opening files dropped outside the drop zones.
    const block = (e: DragEvent) => e.preventDefault();
    document.addEventListener("paste", onPaste);
    window.addEventListener("dragover", block);
    window.addEventListener("drop", block);
    return () => {
      document.removeEventListener("paste", onPaste);
      window.removeEventListener("dragover", block);
      window.removeEventListener("drop", block);
    };
  }, [before, after]);

  const swap = () => {
    const b = before.image;
    before.set(after.image);
    after.set(b);
    setBeforeLabel(afterLabel);
    setAfterLabel(beforeLabel);
  };

  return (
    <main className="wrap">
      <header className="top">
        <div>
          <h1>Compare screenshots</h1>
          <p>
            Add a before and an after image, then drag the handle to compare. Images stay in your browser and are
            never saved or uploaded.
          </p>
        </div>
        <button type="button" className="btn" onClick={toggle}>
          {theme === "dark" ? "Light mode" : "Dark mode"}
        </button>
      </header>

      <section className="pickers" aria-label="Images">
        <ImageDrop
          title="Before"
          image={before.image}
          label={beforeLabel}
          onLabelChange={setBeforeLabel}
          onFile={before.load}
          onClear={before.clear}
          hint="You can also paste with Ctrl + V"
        />
        <ImageDrop
          title="After"
          image={after.image}
          label={afterLabel}
          onLabelChange={setAfterLabel}
          onFile={after.load}
          onClear={after.clear}
          hint="Paste fills the first empty slot"
        />
      </section>

      <section className="stage" aria-label="Comparison">
        {ready && before.image && after.image ? (
          <CompareSlider
            ref={slider}
            before={before.image.url}
            after={after.image.url}
            beforeLabel={beforeLabel || "Before"}
            afterLabel={afterLabel || "After"}
            aspectRatio={ratioB ?? undefined}
            position={position}
            onPositionChange={setPosition}
          />
        ) : (
          <div className="empty">
            <b>Add both images to start comparing</b>
            <span>Use the same screen at the same window size for the cleanest line-up.</span>
          </div>
        )}

        {mismatch && (
          <div className="warn" role="status">
            These images have different proportions, so they won't line up exactly. The frame follows the before
            image.
          </div>
        )}

        <div className="bar">
          <div className="group">
            <button type="button" className="btn" disabled={!ready} onClick={() => slider.current?.setPosition(100)}>
              Show all before
            </button>
            <button
              type="button"
              className="btn btn--primary"
              disabled={!ready}
              onClick={() => slider.current?.setPosition(50)}
            >
              Reset to middle
            </button>
            <button type="button" className="btn" disabled={!ready} onClick={() => slider.current?.setPosition(0)}>
              Show all after
            </button>
          </div>
          <div className="group">
            <button type="button" className="btn" disabled={!ready} onClick={swap}>
              Swap
            </button>
            <button type="button" className="btn" disabled={!ready} onClick={() => slider.current?.hint()}>
              Hint wiggle
            </button>
            <button
              type="button"
              className="btn"
              disabled={!ready}
              onClick={() => slider.current?.requestFullscreen()}
            >
              Full screen
            </button>
          </div>
        </div>
        {ready && <span className="readout">Handle at {Math.round(position)}%</span>}
        <p className="note">
          Drag the handle or click anywhere on the image. With the handle focused: ← →, Shift for bigger steps, Home
          and End.
        </p>
      </section>
    </main>
  );
}
