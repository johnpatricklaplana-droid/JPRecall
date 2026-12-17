import { Handle, NodeToolbar, Position, type NodeProps } from "@xyflow/react";
import { Plus, Star, X } from "lucide-react";
import { memo, useEffect, useRef, useState, type MouseEvent } from "react";
import { useSkillActions } from "../services/skillActions";
import { MAX_TITLE_LENGTH, SKILL_STATUSES, SKILL_STATUS_LABELS, type SkillNodeType } from "../types/roadmapTypes";

function TitleInput({ id, title }: Readonly<{ id: string; title: string }>) {
    const { finishEditing } = useSkillActions();
    const [value, setValue] = useState(title);
    const inputRef = useRef<HTMLInputElement>(null);
    const isDone = useRef(false);

    useEffect(() => {
        // A brand new node is hidden until React Flow measures it, so wait a moment.
        const timer = window.setTimeout(() => {
            inputRef.current?.focus({ preventScroll: true });
            inputRef.current?.select();
        }, 50);
        return () => window.clearTimeout(timer);
    }, []);

    const finish = (nextTitle: string | null) => {
        if (isDone.current) return;
        isDone.current = true;
        finishEditing(id, nextTitle);
    };

    return (
        <input
            ref={inputRef}
            className="rm-node-input nodrag nopan"
            aria-label="Skill title"
            value={value}
            maxLength={MAX_TITLE_LENGTH}
            onChange={(event) => setValue(event.target.value)}
            onBlur={() => finish(value)}
            onKeyDown={(event) => {
                event.stopPropagation();
                if (event.nativeEvent.isComposing) return;
                if (event.key === "Enter") finish(value);
                if (event.key === "Escape") finish(null);
            }}
        />
    );
}

function SkillNode({ id, data, selected }: NodeProps<SkillNodeType>) {
    const actions = useSkillActions();
    const isEditing = actions.editingId === id;
    const canEdit = actions.tool !== "hand";

    // Keep button clicks from also selecting or dragging the node.
    const run = (action: () => void) => (event: MouseEvent) => {
        event.stopPropagation();
        action();
    };

    const className = [
        "rm-node",
        `rm-node--${data.status}`,
        selected ? "is-selected" : "",
        actions.linkSourceId === id ? "is-link-source" : "",
    ].join(" ");

    return (
        <div
            className={className}
            onDoubleClick={() => canEdit && actions.startEditing(id)}
        >
            <Handle type="target" position={Position.Left} className="rm-handle" />

            {isEditing ? (
                <TitleInput id={id} title={data.title} />
            ) : (
                <div className="rm-node-title">{data.title}</div>
            )}
            {data.status === "in_progress" ? (
                <span className="rm-node-badge">{SKILL_STATUS_LABELS.in_progress}</span>
            ) : (
                <span className="rm-sr-only">Status: {SKILL_STATUS_LABELS[data.status]}</span>
            )}

            {data.status === "completed" && (
                <div className="rm-stars nodrag nopan" role="group" aria-label="Rating">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <button
                            key={star}
                            type="button"
                            className="rm-star"
                            disabled={!canEdit}
                            aria-label={`Rate ${star} out of 5`}
                            aria-pressed={data.rating === star}
                            onDoubleClick={(event) => event.stopPropagation()}
                            // Clicking the current rating again clears it.
                            onClick={run(() => actions.setRating(id, data.rating === star ? null : star))}
                        >
                            <Star
                                size={20}
                                strokeWidth={1.8}
                                fill={star <= (data.rating ?? 0) ? "currentColor" : "none"}
                                aria-hidden="true"
                            />
                        </button>
                    ))}
                </div>
            )}

            {selected && canEdit && (
                <>
                    <button
                        type="button"
                        className="rm-node-add nodrag nopan"
                        aria-label="Add connected skill"
                        title="Add connected skill"
                        onDoubleClick={(event) => event.stopPropagation()}
                        onClick={run(() => actions.addChild(id))}
                    >
                        <Plus size={16} aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        className="rm-node-remove nodrag nopan"
                        aria-label="Delete skill"
                        title="Delete skill"
                        onClick={run(() => actions.removeSkill(id))}
                    >
                        <X size={15} aria-hidden="true" />
                    </button>
                </>
            )}

            {/* Shown by React Flow only when this is the single selected node. */}
            <NodeToolbar position={Position.Bottom} offset={10}>
                {canEdit && (
                    <div className="rm-status-picker nodrag nopan" role="group" aria-label="Skill status">
                        {SKILL_STATUSES.map((status) => (
                            <button
                                key={status}
                                type="button"
                                aria-pressed={data.status === status}
                                onClick={run(() => actions.setStatus(id, status))}
                            >
                                <span className={`rm-swatch rm-swatch--${status}`} aria-hidden="true" />
                                {SKILL_STATUS_LABELS[status]}
                            </button>
                        ))}
                    </div>
                )}
            </NodeToolbar>

            <Handle type="source" position={Position.Right} className="rm-handle" />
        </div>
    );
}

export default memo(SkillNode);