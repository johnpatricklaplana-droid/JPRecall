import {
    Background,
    BackgroundVariant,
    ReactFlow,
    ReactFlowProvider,
    useReactFlow,
    type Connection,
    type OnConnectEnd,
    type OnEdgesChange,
    type OnNodesChange,
} from "@xyflow/react";
import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type Dispatch,
    type SetStateAction,
} from "react";
import SkillNode from "./SkillNode";
import ConnectionEdge from "./ConnectionEdge";
import type { ConnectionEdgeType, SkillData, SkillNodeType } from "../types/roadmapTypes";
import { SkillActionsContext, type CanvasTool, type SkillActions } from "../services/skillActions";
import { createEdge, getConnectionError } from "../services/roadmapGraph";
import { FIT_VIEW_OPTIONS } from "../types/viewOptions";
import { CanvasToolbar, ZoomControls } from "./canvasToolbar";

const nodeTypes = { skill: SkillNode };
const edgeTypes = { connection: ConnectionEdge };

const NODE_WIDTH = 260;
const NODE_HEIGHT = 80;
const DEFAULT_TITLE = "New skill";

type RoadmapCanvasProps = {
    nodes: SkillNodeType[];
    edges: ConnectionEdgeType[];
    setNodes: Dispatch<SetStateAction<SkillNodeType[]>>;
    setEdges: Dispatch<SetStateAction<ConnectionEdgeType[]>>;
    onNodesChange: OnNodesChange<SkillNodeType>;
    onEdgesChange: OnEdgesChange<ConnectionEdgeType>;
    onWarning: (text: string) => void;
};

function Canvas({
    nodes,
    edges,
    setNodes,
    setEdges,
    onNodesChange,
    onEdgesChange,
    onWarning,
}: Readonly<RoadmapCanvasProps>) {
    const { screenToFlowPosition, deleteElements, getNodes, getEdges } =
        useReactFlow<SkillNodeType, ConnectionEdgeType>();
    const wrapperRef = useRef<HTMLDivElement>(null);
    const reconnectingId = useRef<string | null>(null);
    const [tool, setTool] = useState<CanvasTool>("select");
    const [editingId, setEditingId] = useState<string | null>(null);
    const [linkSourceId, setLinkSourceId] = useState<string | null>(null);

    const hasSelection = nodes.some((node) => node.selected) || edges.some((edge) => edge.selected);

    const changeTool = useCallback((nextTool: CanvasTool) => {
        setTool(nextTool);
        setLinkSourceId(null);
    }, []);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") changeTool("select");
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [changeTool]);

    const updateData = useCallback(
        (id: string, update: (data: SkillData) => SkillData) => {
            setNodes((current) =>
                current.map((node) => (node.id === id ? { ...node, data: update(node.data) } : node)),
            );
        },
        [setNodes],
    );

    /** Adds a node (nudged down until it overlaps nothing) and starts naming it. */
    const insertSkill = useCallback(
        (x: number, y: number) => {
            const existing = getNodes();
            const position = { x: Math.round(x), y: Math.round(y) };
            const overlaps = () =>
                existing.some(
                    (node) =>
                        Math.abs(node.position.x - position.x) < NODE_WIDTH + 20 &&
                        Math.abs(node.position.y - position.y) < NODE_HEIGHT + 20,
                );
            while (overlaps()) position.y += 40;

            const id: string = crypto.randomUUID();
            setNodes((current) => [
                ...current.map((node) => ({ ...node, selected: false })),
                {
                    id,
                    type: "skill",
                    position,
                    selected: true,
                    data: { title: DEFAULT_TITLE, status: "not_started", rating: null },
                },
            ]);
            setEdges((current) => current.map((edge) => ({ ...edge, selected: false })));
            changeTool("select");
            setEditingId(id);
            return id;
        },
        [getNodes, setNodes, setEdges, changeTool],
    );

    const addSkillAtCenter = () => {
        const bounds = wrapperRef.current?.getBoundingClientRect();
        if (!bounds) return;
        const center = screenToFlowPosition({
            x: bounds.left + bounds.width / 2,
            y: bounds.top + bounds.height / 2,
        });
        insertSkill(center.x - NODE_WIDTH / 2, center.y - NODE_HEIGHT / 2);
    };

    const connect = useCallback(
        (source: string, target: string) => {
            const error = getConnectionError(source, target, getEdges());
            if (error) {
                onWarning(error);
                return;
            }
            setEdges((current) => [...current, createEdge(source, target)]);
        },
        [getEdges, setEdges, onWarning],
    );

    const actions = useMemo<SkillActions>(
        () => ({
            tool,
            editingId,
            linkSourceId,
            startEditing: setEditingId,
            finishEditing: (id, title) => {
                setEditingId((current) => (current === id ? null : current));
                // Escape (null) or a blank title keeps the old one.
                const trimmed = title?.trim();
                if (trimmed) updateData(id, (data) => ({ ...data, title: trimmed }));
            },
            setStatus: (id, status) =>
                updateData(id, (data) => ({
                    ...data,
                    status,
                    rating: status === "completed" ? data.rating : null,
                })),
            setRating: (id, rating) => updateData(id, (data) => ({ ...data, rating })),
            addChild: (id) => {
                const parent = getNodes().find((node) => node.id === id);
                if (!parent) return;
                const childId = insertSkill(parent.position.x + NODE_WIDTH + 100, parent.position.y);
                setEdges((current) => [...current, createEdge(id, childId)]);
            },
            removeSkill: (id) => void deleteElements({ nodes: [{ id }] }),
        }),
        [tool, editingId, linkSourceId, updateData, getNodes, insertSkill, setEdges, deleteElements],
    );

    const handleEditText = () => {
        const selected = nodes.filter((node) => node.selected);
        if (selected.length === 1) {
            changeTool("select");
            setEditingId(selected[0].id);
        } else {
            changeTool("text");
        }
    };

    const handleDelete = () => {
        void deleteElements({
            nodes: getNodes().filter((node) => node.selected),
            edges: getEdges().filter((edge) => edge.selected),
        });
    };

    const handleNodeClick = (_event: unknown, node: SkillNodeType) => {
        if (tool === "text") {
            setEditingId(node.id);
            changeTool("select");
        } else if (tool === "link") {
            if (!linkSourceId) {
                setLinkSourceId(node.id);
            } else {
                if (linkSourceId !== node.id) connect(linkSourceId, node.id);
                setLinkSourceId(null);
            }
        }
    };

    const isValidConnection = useCallback(
        (connection: Connection | ConnectionEdgeType) =>
            getConnectionError(connection.source, connection.target, getEdges(), reconnectingId.current) === null,
        [getEdges],
    );

    // Explain why a dragged arrow was refused.
    const handleConnectEnd: OnConnectEnd = (_event, state) => {
        if (state.isValid !== false || !state.fromNode || !state.toNode || !state.fromHandle) return;
        const forward = state.fromHandle.type === "source";
        const source = forward ? state.fromNode.id : state.toNode.id;
        const target = forward ? state.toNode.id : state.fromNode.id;
        const error = getConnectionError(source, target, getEdges(), reconnectingId.current);
        if (error) onWarning(error);
    };

    // Editing an arrow: drag one of its ends onto another skill.
    const handleReconnect = (oldEdge: ConnectionEdgeType, connection: Connection) => {
        const { source, target } = connection;
        if (source === oldEdge.source && target === oldEdge.target) return;
        if (getConnectionError(source, target, getEdges(), oldEdge.id)) return;
        // A new id makes the database replace the old row.
        setEdges((current) =>
            current.map((edge) => (edge.id === oldEdge.id ? createEdge(source, target) : edge)),
        );
    };

    const hint =
        tool === "link"
            ? linkSourceId
                ? "Now click the skill the arrow should point to. Esc to cancel."
                : "Click the skill the arrow starts from."
            : tool === "text"
                ? "Click a skill to rename it."
                : null;

    return (
        <div className={`rm-canvas rm-canvas--${tool}`} ref={wrapperRef}>
            <SkillActionsContext.Provider value={actions}>
                <ReactFlow<SkillNodeType, ConnectionEdgeType>
                    nodes={nodes}
                    edges={edges}
                    nodeTypes={nodeTypes}
                    edgeTypes={edgeTypes}
                    onNodesChange={onNodesChange}
                    onEdgesChange={onEdgesChange}
                    onNodeClick={handleNodeClick}
                    onPaneClick={() => setLinkSourceId(null)}
                    onConnect={({ source, target }) => connect(source, target)}
                    onConnectEnd={handleConnectEnd}
                    isValidConnection={isValidConnection}
                    onReconnectStart={(_event, edge) => {
                        reconnectingId.current = edge.id;
                    }}
                    onReconnect={handleReconnect}
                    onReconnectEnd={(event, _edge, handleType, state) => {
                        handleConnectEnd(event, state);
                        reconnectingId.current = null;
                    }}
                    nodesDraggable={tool !== "hand"}
                    nodesConnectable={tool !== "hand"}
                    elementsSelectable={tool !== "hand"}
                    edgesReconnectable={tool === "select"}
                    deleteKeyCode={["Backspace", "Delete"]}
                    nodeDragThreshold={3}
                    zoomOnDoubleClick={false}
                    minZoom={0.2}
                    maxZoom={2}
                    fitView
                    fitViewOptions={FIT_VIEW_OPTIONS}
                >
                    <Background variant={BackgroundVariant.Lines} gap={22} />
                </ReactFlow>
                <ZoomControls />
            </SkillActionsContext.Provider>

            <CanvasToolbar
                tool={tool}
                hasSelection={hasSelection}
                onToolChange={changeTool}
                onAddSkill={addSkillAtCenter}
                onEditText={handleEditText}
                onDelete={handleDelete}
            />

            {hint && <p className="rm-hint" role="status">{hint}</p>}
            {!hint && nodes.length === 0 && (
                <p className="rm-empty">Use the cube tool on the left to add your first skill.</p>
            )}
        </div>
    );
}

export default function RoadmapCanvas(props: Readonly<RoadmapCanvasProps>) {
    return (
        <ReactFlowProvider>
            <Canvas {...props} />
        </ReactFlowProvider>
    );
}