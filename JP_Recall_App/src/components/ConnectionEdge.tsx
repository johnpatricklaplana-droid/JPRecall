import {
    BaseEdge,
    EdgeLabelRenderer,
    getSmoothStepPath,
    useReactFlow,
    type EdgeProps,
} from "@xyflow/react";
import { X } from "lucide-react";
import { memo } from "react";
import type { ConnectionEdgeType } from "../types/roadmapTypes";

function ConnectionEdge({
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    markerEnd,
    selected,
}: EdgeProps<ConnectionEdgeType>) {
    const { deleteElements } = useReactFlow();
    const [path, labelX, labelY] = getSmoothStepPath({
        sourceX,
        sourceY,
        targetX,
        targetY,
        sourcePosition,
        targetPosition,
        borderRadius: 10,
    });

    return (
        <>
            <BaseEdge id={id} path={path} markerEnd={markerEnd} interactionWidth={24} />
            {selected && (
                <EdgeLabelRenderer>
                    <button
                        type="button"
                        className="rm-edge-remove nodrag nopan"
                        style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}
                        aria-label="Delete connection"
                        title="Delete connection"
                        onClick={(event) => {
                            event.stopPropagation();
                            void deleteElements({ edges: [{ id }] });
                        }}
                    >
                        <X size={14} aria-hidden="true" />
                    </button>
                </EdgeLabelRenderer>
            )}
        </>
    );
}

export default memo(ConnectionEdge);