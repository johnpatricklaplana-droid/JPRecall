import { supabase } from "../lib/supbase";
import type { RevengeInput, RevengeTopic } from "../types/revengeTypes";

const COLUMNS = "id,topic,link,last_attempt,revenge_status,next_attempt,created_at";

// user_id is filled in by the database, and the RLS policy limits every query to the owner.
export async function listRevengeTopics(): Promise<RevengeTopic[]> {
    const { data, error } = await supabase.from("revenge_list").select(COLUMNS);
    if (error) throw error;
    return data as RevengeTopic[];
}

export async function createRevengeTopic(input: RevengeInput): Promise<RevengeTopic> {
    const { data, error } = await supabase
        .from("revenge_list")
        .insert(input)
        .select(COLUMNS)
        .single();
    if (error) throw error;
    return data as RevengeTopic;
}

export async function updateRevengeTopic(
    id: string,
    changes: Partial<RevengeInput>
): Promise<RevengeTopic> {
    // single() fails if no row changed, so a blocked or missing row is not reported as saved.
    const { data, error } = await supabase
        .from("revenge_list")
        .update(changes)
        .eq("id", id)
        .select(COLUMNS)
        .single();
    if (error) throw error;
    return data as RevengeTopic;
}

export async function deleteRevengeTopic(id: string): Promise<void> {
    const { error } = await supabase
        .from("revenge_list")
        .delete()
        .eq("id", id)
        .select("id")
        .single();
    if (error) throw error;
}