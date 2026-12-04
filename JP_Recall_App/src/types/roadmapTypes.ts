import type { Edge, Node } from "@xyflow/react";

/** Matches the BOOLEAN column: true = Completed, false = Not Started. */
export type SkillStatus = boolean;

export const SKILL_STATUSES: ReadonlyArray<{ value: SkillStatus; label: string }> = [
    { value: false, label: "Not Started" },
    { value: true, label: "Completed" },
];

export const MAX_TITLE_LENGTH = 150;

export type SkillData = {
    title: string;
    status: SkillStatus;
    rating: number | null;
};

export type SkillNodeType = Node<SkillData, "skill">;
export type ConnectionEdgeType = Edge<Record<string, never>, "connection">;

/** Row shapes sent to and received from Supabase. */
export type NodeRecord = SkillData & {
    id: string;
    position_x: number;
    position_y: number;
};

export type ConnectionRecord = {
    id: string;
    source_node_id: string;
    target_node_id: string;
};

export type RoadmapDocument = {
    id: string;
    title: string;
    nodes: NodeRecord[];
    connections: ConnectionRecord[];
};

export type RoadmapSummary = {
    id: string;
    title: string;
    updatedAt: string;
    totalSkills: number;
    completedSkills: number;
};