import { supabase } from "../lib/supbase";
import type {
    ConnectionRecord,
    NodeRecord,
    RoadmapDocument,
    RoadmapSummary,
    SkillStatus,
} from "../types/roadmapTypes";

type SummaryRow = {
    id: string;
    title: string;
    updated_at: string;
    roadmap_nodes: { status: SkillStatus }[];
};

type RoadmapRow = {
    id: string;
    title: string;
    roadmap_nodes: (NodeRecord & { outgoing: ConnectionRecord[] })[];
};

export async function listRoadmaps(): Promise<RoadmapSummary[]> {
    const { data, error } = await supabase
        .from("roadmaps")
        .select("id,title,updated_at,roadmap_nodes(status)")
        .order("updated_at", { ascending: false });

    if (error) throw error;

    return (data as SummaryRow[]).map((row) => ({
        id: row.id,
        title: row.title,
        updatedAt: row.updated_at,
        totalSkills: row.roadmap_nodes.length,
        completedSkills: row.roadmap_nodes.filter((node) => node.status === "completed").length,
    }));
}

/** Returns null when the roadmap does not exist or belongs to someone else. */
export async function getRoadmap(id: string): Promise<RoadmapDocument | null> {
    const { data, error } = await supabase
        .from("roadmaps")
        .select(
            "id,title,roadmap_nodes(id,title,status,rating,position_x,position_y," +
            "outgoing:roadmap_connections!roadmap_connections_source_node_id_fkey(id,source_node_id,target_node_id))",
        )
        .eq("id", id)
        .maybeSingle();

    // 22P02 = the id in the URL is not a valid UUID.
    if (error?.code === "22P02") return null;
    if (error) throw error;
    if (!data) return null;

    const row = data as unknown as RoadmapRow;

    return {
        id: row.id,
        title: row.title,
        nodes: row.roadmap_nodes.map(({ outgoing: _outgoing, ...node }) => node),
        connections: row.roadmap_nodes.flatMap((node) => node.outgoing),
    };
}

export async function saveRoadmap(roadmap: RoadmapDocument): Promise<void> {
    const { error } = await supabase.rpc("save_roadmap", {
        p_roadmap_id: roadmap.id,
        p_title: roadmap.title,
        p_nodes: roadmap.nodes,
        p_connections: roadmap.connections,
    });

    if (error) throw error;
}

export async function deleteRoadmap(id: string): Promise<void> {
    const { data, error } = await supabase
        .from("roadmaps")
        .delete()
        .eq("id", id)
        .select("id")
        .maybeSingle();

    if (error) throw error;
    if (!data) throw new Error("Roadmap not found.");
}