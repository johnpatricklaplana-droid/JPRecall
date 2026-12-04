import { MarkerType } from "@xyflow/react";
import type { ConnectionEdgeType, RoadmapDocument, SkillNodeType } from "../types/roadmapTypes";

type Link = { id: string; source: string; target: string };

/**
 * Returns why an arrow source -> target is not allowed, or null if it is fine.
 * These mirror the database rules. "Same roadmap" is automatic here because the
 * canvas only ever holds one roadmap.
 * Pass ignoreEdgeId when an existing arrow is being moved.
 */
export function getConnectionError(
    source: string,
    target: string,
    edges: ReadonlyArray<Link>,
    ignoreEdgeId?: string | null,
): string | null {
    if (source === target) return "A skill cannot connect to itself.";

    const others = edges.filter((edge) => edge.id !== ignoreEdgeId);

    if (others.some((edge) => edge.source === source && edge.target === target)) {
        return "These skills are already connected.";
    }

    // A cycle appears if the source can already be reached from the target.
    const visited = new Set<string>();
    const queue = [target];

    while (queue.length > 0) {
        const current = queue.pop()!;
        if (current === source) return "That arrow would create a circular path.";
        if (visited.has(current)) continue;
        visited.add(current);

        for (const edge of others) {
            if (edge.source === current) queue.push(edge.target);
        }
    }

    return null;
}

export function createEdge(source: string, target: string, id: string = crypto.randomUUID()): ConnectionEdgeType {
    return {
        id,
        source,
        target,
        type: "connection",
        markerEnd: { type: MarkerType.ArrowClosed, color: "#8e8e99", width: 15, height: 15 },
    };
}

export function toFlowElements(roadmap: RoadmapDocument): {
    nodes: SkillNodeType[];
    edges: ConnectionEdgeType[];
} {
    return {
        nodes: roadmap.nodes.map((node) => ({
            id: node.id,
            type: "skill",
            position: { x: node.position_x, y: node.position_y },
            data: { title: node.title, status: node.status, rating: node.rating },
        })),
        edges: roadmap.connections.map((connection) =>
            createEdge(connection.source_node_id, connection.target_node_id, connection.id),
        ),
    };
}

export function toDocument(
    id: string,
    title: string,
    nodes: ReadonlyArray<SkillNodeType>,
    edges: ReadonlyArray<Link>,
): RoadmapDocument {
    return {
        id,
        title,
        nodes: nodes.map((node) => ({
            id: node.id,
            title: node.data.title,
            status: node.data.status,
            rating: node.data.rating,
            position_x: node.position.x,
            position_y: node.position.y,
        })),
        connections: edges.map((edge) => ({
            id: edge.id,
            source_node_id: edge.source,
            target_node_id: edge.target,
        })),
    };
}

/** Stable text form of a roadmap, used to detect unsaved changes. */
export function toSnapshot({ title, nodes, connections }: RoadmapDocument): string {
    const byId = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id);

    return JSON.stringify([
        title,
        [...nodes].sort(byId).map((n) => [n.id, n.title, n.status, n.rating, n.position_x, n.position_y]),
        [...connections].sort(byId).map((c) => [c.id, c.source_node_id, c.target_node_id]),
    ]);
}