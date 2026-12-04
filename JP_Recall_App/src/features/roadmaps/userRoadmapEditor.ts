import { useEdgesState, useNodesState } from "@xyflow/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { ConnectionEdgeType, SkillNodeType } from "../../types/roadmapTypes";
import { getRoadmap, saveRoadmap } from "../../services/roadmapService";
import { toDocument, toFlowElements, toSnapshot } from "../../services/roadmapGraph";

type LoadState =
    | { status: "loading" }
    | { status: "ready" }
    | { status: "error"; message: string };

export type SaveMessage = { type: "success" | "error"; text: string };

const EMPTY_SNAPSHOT = toSnapshot({ id: "", title: "", nodes: [], connections: [] });

/** Loads, tracks and saves one roadmap. routeId is "new" or a roadmap UUID. */
export function useRoadmapEditor(routeId: string) {
    const navigate = useNavigate();
    const [nodes, setNodes, onNodesChange] = useNodesState<SkillNodeType>([]);
    const [edges, setEdges, onEdgesChange] = useEdgesState<ConnectionEdgeType>([]);
    const [title, setTitle] = useState("");
    const [roadmapId, setRoadmapId] = useState(() => crypto.randomUUID() as string);
    const [savedSnapshot, setSavedSnapshot] = useState(EMPTY_SNAPSHOT);
    const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });
    const [reloadCount, setReloadCount] = useState(0);
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState<SaveMessage | null>(null);

    // The route whose data is currently on screen.
    const shownRoute = useRef<string | null>(null);
    const isMounted = useRef(true);

    useEffect(() => {
        isMounted.current = true;
        return () => {
            isMounted.current = false;
        };
    }, []);

    useEffect(() => {
        // Already showing it (for example right after the first save).
        if (shownRoute.current === routeId) return;
        shownRoute.current = null;
        setMessage(null);

        if (routeId === "new") {
            shownRoute.current = routeId;
            setRoadmapId(crypto.randomUUID());
            setTitle("");
            setNodes([]);
            setEdges([]);
            setSavedSnapshot(EMPTY_SNAPSHOT);
            setLoadState({ status: "ready" });
            return;
        }

        let isCancelled = false;
        setLoadState({ status: "loading" });

        getRoadmap(routeId)
            .then((roadmap) => {
                if (isCancelled) return;

                if (!roadmap) {
                    setLoadState({ status: "error", message: "Roadmap not found." });
                    return;
                }

                const elements = toFlowElements(roadmap);
                shownRoute.current = routeId;
                setRoadmapId(roadmap.id);
                setTitle(roadmap.title);
                setNodes(elements.nodes);
                setEdges(elements.edges);
                setSavedSnapshot(toSnapshot(roadmap));
                setLoadState({ status: "ready" });
            })
            .catch((error) => {
                console.error("Failed to load roadmap:", error);
                if (!isCancelled) {
                    setLoadState({ status: "error", message: "Unable to load this roadmap." });
                }
            });

        return () => {
            isCancelled = true;
        };
    }, [routeId, reloadCount, setNodes, setEdges]);

    const isDirty =
        loadState.status === "ready" &&
        toSnapshot(toDocument(roadmapId, title, nodes, edges)) !== savedSnapshot;

    const save = useCallback(async () => {
        if (isSaving) return;

        const trimmedTitle = title.trim();
        if (!trimmedTitle) {
            setMessage({ type: "error", text: "Give your roadmap a title before saving." });
            return;
        }

        const roadmap = toDocument(roadmapId, trimmedTitle, nodes, edges);
        setIsSaving(true);
        setMessage(null);

        try {
            await saveRoadmap(roadmap);
            if (!isMounted.current) return;

            setSavedSnapshot(toSnapshot(roadmap));
            setTitle((current) => (current.trim() === trimmedTitle ? trimmedTitle : current));
            setMessage({ type: "success", text: "Roadmap saved." });

            if (shownRoute.current === "new") {
                shownRoute.current = roadmapId;
                navigate(`/roadmaps/${roadmapId}`, { replace: true });
            }
        } catch (error) {
            console.error("Failed to save roadmap:", error);
            if (isMounted.current) {
                setMessage({
                    type: "error",
                    text: "Could not save your roadmap. Your changes are still here, so please try again.",
                });
            }
        } finally {
            if (isMounted.current) setIsSaving(false);
        }
    }, [isSaving, title, roadmapId, nodes, edges, navigate]);

    return {
        nodes,
        edges,
        setNodes,
        setEdges,
        onNodesChange,
        onEdgesChange,
        title,
        setTitle,
        loadState,
        retry: () => setReloadCount((count) => count + 1),
        isDirty,
        isSaving,
        save,
        message,
        setMessage,
    };
}