import "@xyflow/react/dist/style.css";
import "./Roadmaps.css";
import { useCallback, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { useRoadmapEditor } from "./userRoadmapEditor";
import { MAX_TITLE_LENGTH } from "../../types/roadmapTypes";
import RoadmapCanvas from "../../components/RoadmapCanvas";

const LEAVE_WARNING = "You have unsaved changes. Leave without saving?";

/** Warns before unsaved work is lost by closing the tab or clicking a link. */
function useUnsavedChangesWarning(isDirty: boolean) {
    useEffect(() => {
        if (!isDirty) return;

        const handleBeforeUnload = (event: BeforeUnloadEvent) => {
            event.preventDefault();
        };
        const handleClick = (event: MouseEvent) => {
            const link = (event.target as Element).closest?.("a[href]");
            if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey) return;
            if (!window.confirm(LEAVE_WARNING)) {
                event.preventDefault();
                event.stopPropagation();
            }
        };

        window.addEventListener("beforeunload", handleBeforeUnload);
        document.addEventListener("click", handleClick, true);
        return () => {
            window.removeEventListener("beforeunload", handleBeforeUnload);
            document.removeEventListener("click", handleClick, true);
        };
    }, [isDirty]);
}

export default function RoadmapEditorPage() {
    const { roadmapId = "new" } = useParams();
    const editor = useRoadmapEditor(roadmapId);
    const { setMessage, message } = editor;
    const isNew = roadmapId === "new";

    useUnsavedChangesWarning(editor.isDirty);

    const showWarning = useCallback(
        (text: string) => setMessage({ type: "error", text }),
        [setMessage],
    );

    useEffect(() => {
        if (!message) return;
        const timer = window.setTimeout(() => setMessage(null), 4000);
        return () => window.clearTimeout(timer);
    }, [message, setMessage]);

    if (editor.loadState.status !== "ready") {
        return (
            <div className="rm-page rm-page--center">
                {editor.loadState.status === "loading" ? (
                    <p role="status">Loading roadmap...</p>
                ) : (
                    <div role="alert">
                        <p>{editor.loadState.message}</p>
                        <div className="rm-actions">
                            <button type="button" className="rm-button" onClick={editor.retry}>Try again</button>
                            <Link to="/roadmaps" className="rm-button rm-button--primary">Back to roadmaps</Link>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="rm-page">
            <header className="rm-header">
                <div>
                    <h1>{isNew ? "Create roadmap" : "Edit roadmap"}</h1>
                    <p>Map the skills you want to learn and how they connect.</p>
                </div>
                <div className="rm-header-actions">
                    {editor.isDirty && <span className="rm-unsaved">Unsaved changes</span>}
                    <button
                        type="button"
                        className="rm-button rm-button--primary rm-button--save"
                        disabled={editor.isSaving || !editor.isDirty}
                        onClick={() => void editor.save()}
                    >
                        {editor.isSaving ? "Saving..." : "Save roadmap"}
                    </button>
                </div>
            </header>

            <label className="rm-title-field">
                <span>Roadmap title</span>
                <input
                    type="text"
                    value={editor.title}
                    maxLength={MAX_TITLE_LENGTH}
                    placeholder="e.g. Java Backend Developer"
                    onChange={(event) => editor.setTitle(event.target.value)}
                />
            </label>

            <RoadmapCanvas
                nodes={editor.nodes}
                edges={editor.edges}
                setNodes={editor.setNodes}
                setEdges={editor.setEdges}
                onNodesChange={editor.onNodesChange}
                onEdgesChange={editor.onEdgesChange}
                onWarning={showWarning}
            />

            {message && (
                <div className={`rm-toast rm-toast--${message.type}`} role={message.type === "error" ? "alert" : "status"}>
                    <span>{message.text}</span>
                    <button type="button" aria-label="Dismiss notification" onClick={() => setMessage(null)}>×</button>
                </div>
            )}
        </div>
    );
}