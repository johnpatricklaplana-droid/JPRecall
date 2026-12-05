import { useReactFlow } from "@xyflow/react";
import {
    Box,
    Hand,
    Link,
    Maximize,
    Minus,
    MousePointer2,
    Trash2,
    Type,
    ZoomIn,
    type LucideIcon,
} from "lucide-react";
import type { CanvasTool } from "../services/skillActions";
import { FIT_VIEW_OPTIONS } from "../types/viewOptions";

type ToolButtonProps = {
    label: string;
    icon: LucideIcon;
    onClick: () => void;
    pressed?: boolean;
    disabled?: boolean;
    danger?: boolean;
};

function ToolButton({ label, icon: Icon, onClick, pressed, disabled, danger }: Readonly<ToolButtonProps>) {
    return (
        <button
            type="button"
            className={`rm-tool${danger ? " rm-tool--danger" : ""}`}
            aria-label={label}
            title={label}
            aria-pressed={pressed}
            disabled={disabled}
            onClick={onClick}
        >
            <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
        </button>
    );
}

type CanvasToolbarProps = {
    tool: CanvasTool;
    hasSelection: boolean;
    onToolChange: (tool: CanvasTool) => void;
    onAddSkill: () => void;
    onEditText: () => void;
    onDelete: () => void;
};

export function CanvasToolbar({
    tool,
    hasSelection,
    onToolChange,
    onAddSkill,
    onEditText,
    onDelete,
}: Readonly<CanvasToolbarProps>) {
    return (
        <div className="rm-toolbar" role="toolbar" aria-label="Canvas tools" aria-orientation="vertical">
            <ToolButton label="Select" icon={MousePointer2} pressed={tool === "select"} onClick={() => onToolChange("select")} />
            <ToolButton label="Pan" icon={Hand} pressed={tool === "hand"} onClick={() => onToolChange("hand")} />
            <ToolButton label="Add skill" icon={Box} onClick={onAddSkill} />
            <ToolButton label="Connect skills" icon={Link} pressed={tool === "link"} onClick={() => onToolChange("link")} />
            <ToolButton label="Rename skill" icon={Type} pressed={tool === "text"} onClick={onEditText} />
            <ToolButton label="Delete selected" icon={Trash2} disabled={!hasSelection} onClick={onDelete} danger />
        </div>
    );
}

export function ZoomControls() {
    const { fitView, zoomIn, zoomOut } = useReactFlow();

    return (
        <div className="rm-zoom" role="toolbar" aria-label="Zoom">
            <ToolButton label="Fit to screen" icon={Maximize} onClick={() => void fitView({ ...FIT_VIEW_OPTIONS, duration: 250 })} />
            <ToolButton label="Zoom out" icon={Minus} onClick={() => void zoomOut({ duration: 150 })} />
            <ToolButton label="Zoom in" icon={ZoomIn} onClick={() => void zoomIn({ duration: 150 })} />
        </div>
    );
}