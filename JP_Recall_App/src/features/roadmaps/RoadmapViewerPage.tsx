import "@xyflow/react/dist/style.css";
import "./Roadmaps.css";
import {
    Background,
    BackgroundVariant,
    Handle,
    Position,
    ReactFlow,
    ReactFlowProvider,
    useEdgesState,
    useNodesState,
    useReactFlow,
    type NodeProps,
    type OnNodesChange,
} from "@xyflow/react";
import { ArrowLeft, Maximize, Minimize, Minus, Pencil, Star, ZoomIn } from "lucide-react";
import { memo, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ConnectionEdge from "../../components/ConnectionEdge";
import { getRoadmap } from "../../services/roadmapService";
import { toFlowElements } from "../../services/roadmapGraph";
import { FIT_VIEW_OPTIONS } from "../../types/viewOptions";
import {
    SKILL_STATUS_LABELS,
    type ConnectionEdgeType,
    type RoadmapDocument,
    type SkillNodeType,
} from "../../types/roadmapTypes";

type LoadState =
    | { status: "loading" }
    | { status: "ready" }
    | { status: "error"; message: string };

const viewEdgeTypes = { connection: ConnectionEdge };

const ViewSkillNode = memo(({ data }: NodeProps<SkillNodeType>) => (
    <div className={`rm-view-node rm-view-node--${data.status}`}>
        <Handle type="target" position={Position.Left} className="rm-view-handle" isConnectable={false} />
        <strong className="rm-view-node-title">{data.title}</strong>
        {data.status === "in_progress" && (
            <span className="rm-node-badge">{SKILL_STATUS_LABELS.in_progress}</span>
        )}
        {data.status === "completed" && (
            <span
                className="rm-view-node-rating"
                aria-label={`Rating ${data.rating ?? 0} out of 5`}
            >
                {Array.from({ length: 5 }, (_, index) => (
                    <Star
                        key={index}
                        size={14}
                        strokeWidth={1.8}
                        fill={index < (data.rating ?? 0) ? "currentColor" : "none"}
                        aria-hidden="true"
                    />
                ))}
            </span>
        )}
        <Handle type="source" position={Position.Right} className="rm-view-handle" isConnectable={false} />
    </div>
));

const viewNodeTypes = { skill: ViewSkillNode };

function ViewerControls({ onToggleFullscreen, isFullscreen }: Readonly<{
    onToggleFullscreen: () => void;
    isFullscreen: boolean;
}>) {
    const { fitView, zoomIn, zoomOut } = useReactFlow<SkillNodeType, ConnectionEdgeType>();

    return (
        <div className="rm-view-zoom" role="toolbar" aria-label="Roadmap view controls">
            <button
                type="button"
                aria-label={isFullscreen ? "Exit full screen" : "Enter full screen"}
                title={isFullscreen ? "Exit full screen" : "Full screen"}
                onClick={onToggleFullscreen}
            >
                {isFullscreen ? <Minimize size={20} aria-hidden="true" /> : <Maximize size={20} aria-hidden="true" />}
            </button>
            <button
                type="button"
                aria-label="Fit roadmap to screen"
                title="Fit to screen"
                onClick={() => void fitView({ ...FIT_VIEW_OPTIONS, duration: 250 })}
            >
                <span className="rm-view-fit-icon" aria-hidden="true">Fit</span>
            </button>
            <button type="button" aria-label="Zoom out" title="Zoom out" onClick={() => void zoomOut({ duration: 150 })}>
                <Minus size={20} aria-hidden="true" />
            </button>
            <button type="button" aria-label="Zoom in" title="Zoom in" onClick={() => void zoomIn({ duration: 150 })}>
                <ZoomIn size={20} aria-hidden="true" />
            </button>
        </div>
    );
}

function RoadmapViewCanvas({
    nodes,
    edges,
    onNodesChange,
}: Readonly<{
    nodes: SkillNodeType[];
    edges: ConnectionEdgeType[];
    onNodesChange: OnNodesChange<SkillNodeType>;
}>) {
    const canvasRef = useRef<HTMLDivElement>(null);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [fullscreenError, setFullscreenError] = useState<string | null>(null);

    useEffect(() => {
        const syncFullscreen = () => setIsFullscreen(document.fullscreenElement === canvasRef.current);
        document.addEventListener("fullscreenchange", syncFullscreen);
        return () => document.removeEventListener("fullscreenchange", syncFullscreen);
    }, []);

    const toggleFullscreen = async () => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        setFullscreenError(null);
        try {
            if (document.fullscreenElement === canvas) {
                await document.exitFullscreen();
            } else {
                await canvas.requestFullscreen();
            }
        } catch (error) {
            console.error("Could not toggle roadmap fullscreen:", error);
            setFullscreenError("Full screen is unavailable in this browser.");
        }
    };

    return (
        <div className="rm-view-canvas" ref={canvasRef}>
            <ReactFlowProvider>
                <ReactFlow<SkillNodeType, ConnectionEdgeType>
                    nodes={nodes}
                    edges={edges}
                    nodeTypes={viewNodeTypes}
                    edgeTypes={viewEdgeTypes}
                    onNodesChange={onNodesChange}
                    nodesDraggable
                    nodesConnectable={false}
                    elementsSelectable={false}
                    edgesReconnectable={false}
                    nodesFocusable={false}
                    edgesFocusable={false}
                    minZoom={0.2}
                    maxZoom={2}
                    fitView
                    fitViewOptions={FIT_VIEW_OPTIONS}
                >
                    <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
                    <ViewerControls onToggleFullscreen={() => void toggleFullscreen()} isFullscreen={isFullscreen} />
                </ReactFlow>
            </ReactFlowProvider>
            {fullscreenError && (
                <p className="rm-view-fullscreen-error" role="status">{fullscreenError}</p>
            )}
        </div>
    );
}

export default function RoadmapViewerPage() {
    const { roadmapId } = useParams();
    const [roadmap, setRoadmap] = useState<RoadmapDocument | null>(null);
    const [nodes, setNodes, onNodesChange] = useNodesState<SkillNodeType>([]);
    const [edges, setEdges] = useEdgesState<ConnectionEdgeType>([]);
    const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });
    const [retryCount, setRetryCount] = useState(0);

    useEffect(() => {
        let isCancelled = false;
        setLoadState({ status: "loading" });

        if (!roadmapId) {
            setLoadState({ status: "error", message: "Roadmap not found." });
            return () => {
                isCancelled = true;
            };
        }

        getRoadmap(roadmapId)
            .then((loadedRoadmap) => {
                if (isCancelled) return;
                if (!loadedRoadmap) {
                    setRoadmap(null);
                    setLoadState({ status: "error", message: "Roadmap not found." });
                    return;
                }

                const elements = toFlowElements(loadedRoadmap);
                setRoadmap(loadedRoadmap);
                setNodes(elements.nodes);
                setEdges(elements.edges);
                setLoadState({ status: "ready" });
            })
            .catch((error) => {
                console.error("Failed to load roadmap viewer:", error);
                if (!isCancelled) {
                    setRoadmap(null);
                    setLoadState({ status: "error", message: "Unable to load this roadmap." });
                }
            });

        return () => {
            isCancelled = true;
        };
    }, [roadmapId, retryCount, setNodes, setEdges]);

    if (loadState.status !== "ready" || !roadmap) {
        return (
            <div className="rm-viewer-page rm-viewer-page--center">
                {loadState.status === "loading" ? (
                    <p role="status">Loading roadmap...</p>
                ) : (
                    <div role="alert">
                        <p>{loadState.status === "error" ? loadState.message : "Roadmap not found."}</p>
                        <div className="rm-viewer-actions">
                            <button
                                type="button"
                                className="rm-button"
                                onClick={() => setRetryCount((count) => count + 1)}
                            >
                                Try again
                            </button>
                            <Link to="/roadmaps" className="rm-button rm-button--primary">Back to roadmaps</Link>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    const completedCount = nodes.filter((node) => node.data.status === "completed").length;
    const ratedNodes = nodes.filter((node) => node.data.rating !== null);
    const averageRating = ratedNodes.length
        ? ratedNodes.reduce((total, node) => total + (node.data.rating ?? 0), 0) / ratedNodes.length
        : null;
    const completionPercent = nodes.length ? (completedCount / nodes.length) * 100 : 0;

    return (
        <section className="rm-viewer-page">
            <header className="rm-viewer-header">
                <Link to="/roadmaps" className="rm-viewer-back">
                    <ArrowLeft size={18} aria-hidden="true" />
                    Back to Roadmaps
                </Link>
                <div className="rm-viewer-title-row">
                    <div className="rm-viewer-title-group">
                        <h1>{roadmap.title}</h1>
                        <div className="rm-viewer-summary" aria-label="Roadmap progress">
                            <div className="rm-viewer-summary-text">
                                <span>{completedCount}/{nodes.length} Skills Completed</span>
                                <span aria-hidden="true">·</span>
                                <span>Avg Rating {averageRating === null ? "—" : averageRating.toFixed(1)} ★</span>
                            </div>
                            <div
                                className="rm-viewer-progress"
                                role="progressbar"
                                aria-label="Skills completed"
                                aria-valuemin={0}
                                aria-valuemax={nodes.length}
                                aria-valuenow={completedCount}
                            >
                                <span style={{ width: `${completionPercent}%` }} />
                            </div>
                        </div>
                    </div>
                    <Link to={`/roadmaps/${roadmap.id}`} className="rm-button rm-viewer-edit">
                        <Pencil size={17} aria-hidden="true" />
                        Edit roadmap
                    </Link>
                </div>
            </header>

            <RoadmapViewCanvas nodes={nodes} edges={edges} onNodesChange={onNodesChange} />
        </section>
    );
}