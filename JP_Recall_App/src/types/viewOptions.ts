import type { FitViewOptions } from "@xyflow/react";

/** Leaves room for the floating tools and never zooms in past 100%. */
export const FIT_VIEW_OPTIONS: FitViewOptions = {
    maxZoom: 1,
    padding: { top: "70px", right: "48px", bottom: "70px", left: "72px" },
};