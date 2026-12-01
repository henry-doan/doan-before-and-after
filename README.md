# Doan before and after

A small React + TypeScript app for comparing two screenshots with a draggable before/after slider. Images are read into in-memory object URLs and are never saved or uploaded.

## Run it

```bash
yarn        # or npm install
yarn dev    # http://localhost:5173
yarn build  # production build in dist/
```

## Features

- Pick, drag-and-drop or paste (Ctrl/Cmd + V) the before and after images
- Editable labels
- Handle starts in the middle with a short hint wiggle
- Mouse, touch and keyboard: arrow keys, Shift for bigger steps, Home and End
- Show all before, reset to middle, show all after, swap, hint, full screen
- Warns when the two images have different proportions
- Light and dark themes

## The component

`src/components/CompareSlider.tsx` is self-contained and ready to move into `@doan/ui`:

```tsx
import { CompareSlider, type CompareSliderHandle } from "./components/CompareSlider";

const ref = useRef<CompareSliderHandle>(null);

<CompareSlider
  ref={ref}
  before="/legacy-machines.png"
  after="/redesigned-machines.png"
  beforeLabel="Before"
  afterLabel="After"
  defaultPosition={50}   // or control it with position + onPositionChange
  hintOnMount
/>;

ref.current?.setPosition(0);       // show all after
ref.current?.hint();               // replay the wiggle
ref.current?.requestFullscreen();
```

Pointer, touch and key events stop propagating, so it can sit inside carousels and presentations without triggering their navigation. Styles live under the `.cs` classes in `src/styles.css` and use the design system's tokens.
