import { useId, useState, type DragEvent } from "react";
import type { LocalImage } from "../hooks/useLocalImage";

interface ImageDropProps {
  title: string;
  image: LocalImage | null;
  label: string;
  onLabelChange: (value: string) => void;
  onFile: (file: File | undefined) => void;
  onClear: () => void;
  hint: string;
}

/** A pick/drop zone for one image, plus its label field. */
export function ImageDrop({ title, image, label, onLabelChange, onFile, onClear, hint }: ImageDropProps) {
  const [over, setOver] = useState(false);
  const inputId = useId();
  const labelId = useId();

  const onDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setOver(false);
    onFile(e.dataTransfer.files?.[0]);
  };

  return (
    <div className="pick">
      <div className="pick__head">
        <h2>{title}</h2>
        {image && (
          <button type="button" className="link" onClick={onClear}>
            Clear
          </button>
        )}
      </div>
      <label
        htmlFor={inputId}
        className={`drop${over ? " drop--over" : ""}`}
        onDragEnter={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
      >
        <input
          id={inputId}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            onFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {image ? (
          <>
            <img src={image.url} alt="" className="drop__thumb" />
            <span className="drop__text">
              <b>{image.name}</b>
              {image.width} × {image.height} · click to replace
            </span>
          </>
        ) : (
          <span className="drop__text">
            <b>Choose or drop an image</b>
            {hint}
          </span>
        )}
      </label>
      <div className="field">
        <label htmlFor={labelId}>Label</label>
        <input id={labelId} value={label} onChange={(e) => onLabelChange(e.target.value)} />
      </div>
    </div>
  );
}
