import { useCallback, useEffect, useRef, useState } from "react";

export interface LocalImage {
  url: string;
  name: string;
  width: number;
  height: number;
}

/**
 * Holds one image picked by the user as an in-memory object URL.
 * Nothing is uploaded or stored; the URL is revoked when replaced or cleared.
 */
export function useLocalImage() {
  const [image, setImage] = useState<LocalImage | null>(null);
  const current = useRef<LocalImage | null>(null);

  const replace = useCallback((next: LocalImage | null) => {
    if (current.current) URL.revokeObjectURL(current.current.url);
    current.current = next;
    setImage(next);
  }, []);

  const load = useCallback(
    (file: File | null | undefined) => {
      if (!file || !file.type.startsWith("image/")) return;
      const url = URL.createObjectURL(file);
      const probe = new Image();
      probe.onload = () =>
        replace({
          url,
          name: file.name || "Pasted image",
          width: probe.naturalWidth,
          height: probe.naturalHeight,
        });
      probe.onerror = () => URL.revokeObjectURL(url);
      probe.src = url;
    },
    [replace],
  );

  const clear = useCallback(() => replace(null), [replace]);

  /** Swap without revoking: used when exchanging before and after. */
  const set = useCallback((next: LocalImage | null) => {
    current.current = next;
    setImage(next);
  }, []);

  useEffect(
    () => () => {
      if (current.current) URL.revokeObjectURL(current.current.url);
    },
    [],
  );

  return { image, load, clear, set };
}
