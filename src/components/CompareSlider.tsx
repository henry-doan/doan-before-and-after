import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";

export interface CompareSliderProps {
  /** Image URL shown on the left of the handle. */
  before: string;
  /** Image URL shown on the right of the handle. */
  after: string;
  beforeLabel?: string;
  afterLabel?: string;
  /** Controlled handle position, 0–100. Omit to let the component manage it. */
  position?: number;
  /** Starting position when uncontrolled. Defaults to 50 (the middle). */
  defaultPosition?: number;
  onPositionChange?: (position: number) => void;
  /** Width / height of the frame. Defaults to the before image's natural ratio. */
  aspectRatio?: number;
  /** Play a small wiggle on mount so people know the handle moves. */
  hintOnMount?: boolean;
  className?: string;
  style?: CSSProperties;
}

export interface CompareSliderHandle {
  /** Move the handle, optionally animating. */
  setPosition: (position: number, animate?: boolean) => void;
  /** Play the hint wiggle. */
  hint: () => void;
  /** Show the comparison full screen. */
  requestFullscreen: () => void;
}

const clamp = (n: number) => Math.min(100, Math.max(0, n));

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * Before/after image comparison with a draggable handle.
 * Works with mouse, touch and keyboard. Pointer and key events stop
 * propagating, so it can sit inside carousels or presentations.
 */
export const CompareSlider = forwardRef<CompareSliderHandle, CompareSliderProps>(
  function CompareSlider(
    {
      before,
      after,
      beforeLabel = "Before",
      afterLabel = "After",
      position,
      defaultPosition = 50,
      onPositionChange,
      aspectRatio,
      hintOnMount = true,
      className,
      style,
    },
    ref,
  ) {
    const rootRef = useRef<HTMLDivElement>(null);
    const handleRef = useRef<HTMLButtonElement>(null);
    const [internal, setInternal] = useState(clamp(defaultPosition));
    const [animate, setAnimate] = useState(false);
    const [dragging, setDragging] = useState(false);
    const [naturalRatio, setNaturalRatio] = useState<number | null>(null);
    const timers = useRef<number[]>([]);

    const isControlled = position !== undefined;
    const pos = clamp(isControlled ? position : internal);

    const update = useCallback(
      (next: number, withAnimation = false) => {
        const value = clamp(next);
        setAnimate(withAnimation);
        if (!isControlled) setInternal(value);
        onPositionChange?.(value);
      },
      [isControlled, onPositionChange],
    );

    const clearTimers = () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
    };

    const hint = useCallback(() => {
      clearTimers();
      if (prefersReducedMotion()) {
        update(50);
        return;
      }
      [58, 42, 50].forEach((value, i) => {
        timers.current.push(window.setTimeout(() => update(value, true), i * 520));
      });
    }, [update]);

    useImperativeHandle(
      ref,
      () => ({
        setPosition: (p, withAnimation = true) => update(p, withAnimation),
        hint,
        requestFullscreen: () => {
          rootRef.current?.requestFullscreen?.().catch(() => undefined);
        },
      }),
      [update, hint],
    );

    useEffect(() => {
      if (!hintOnMount) return;
      const t = window.setTimeout(hint, 600);
      return () => {
        window.clearTimeout(t);
        clearTimers();
      };
      // Only on mount and when the images change.
    }, [before, after]);

    const fromPointer = (clientX: number) => {
      const box = rootRef.current?.getBoundingClientRect();
      if (!box || box.width === 0) return pos;
      return ((clientX - box.left) / box.width) * 100;
    };

    const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      clearTimers();
      setDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
      const onHandle = handleRef.current?.contains(e.target as Node) ?? false;
      update(fromPointer(e.clientX), !onHandle);
      handleRef.current?.focus({ preventScroll: true });
    };

    const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
      if (!dragging) return;
      e.stopPropagation();
      update(fromPointer(e.clientX));
    };

    const endDrag = (e: PointerEvent<HTMLDivElement>) => {
      if (!dragging) return;
      setDragging(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    };

    const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
      const step = e.shiftKey ? 10 : 2;
      const moves: Record<string, number> = {
        ArrowLeft: pos - step,
        ArrowDown: pos - step,
        ArrowRight: pos + step,
        ArrowUp: pos + step,
        PageDown: pos - 10,
        PageUp: pos + 10,
        Home: 0,
        End: 100,
      };
      if (!(e.key in moves)) return;
      e.preventDefault();
      e.stopPropagation();
      clearTimers();
      update(moves[e.key], e.key === "Home" || e.key === "End");
    };

    const ratio = aspectRatio ?? naturalRatio ?? 16 / 10;
    const rounded = Math.round(pos);
    const classes = ["cs", animate && "cs--animate", dragging && "cs--dragging", className]
      .filter(Boolean)
      .join(" ");

    return (
      <div
        ref={rootRef}
        className={classes}
        style={{ ...style, aspectRatio: String(ratio), ["--cs-pos" as string]: pos }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        onTouchEnd={(e) => e.stopPropagation()}
      >
        <img
          className="cs__img"
          src={before}
          alt={beforeLabel}
          draggable={false}
          onLoad={(e) => {
            const img = e.currentTarget;
            if (img.naturalHeight) setNaturalRatio(img.naturalWidth / img.naturalHeight);
          }}
        />
        <img className="cs__img cs__img--after" src={after} alt={afterLabel} draggable={false} />
        <span className="cs__divider" aria-hidden="true" />
        <span className="cs__label cs__label--before">{beforeLabel}</span>
        <span className="cs__label cs__label--after">{afterLabel}</span>
        <button
          ref={handleRef}
          type="button"
          className="cs__handle"
          role="slider"
          aria-label={`Comparison position: ${beforeLabel} on the left, ${afterLabel} on the right`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={rounded}
          aria-valuetext={`${rounded}% ${beforeLabel}, ${100 - rounded}% ${afterLabel}`}
          onKeyDown={onKeyDown}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m9 6-6 6 6 6" />
            <path d="m15 6 6 6-6 6" />
          </svg>
        </button>
      </div>
    );
  },
);
