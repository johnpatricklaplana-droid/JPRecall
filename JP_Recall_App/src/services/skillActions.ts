import { createContext, useContext } from "react";
import type { SkillStatus } from "../types/roadmapTypes";

export type CanvasTool = "select" | "hand" | "link" | "text";

export type SkillActions = {
    tool: CanvasTool;
    editingId: string | null;
    linkSourceId: string | null;
    startEditing: (id: string) => void;
    finishEditing: (id: string, title: string | null) => void;
    setStatus: (id: string, status: SkillStatus) => void;
    setRating: (id: string, rating: number | null) => void;
    addChild: (id: string) => void;
    removeSkill: (id: string) => void;
};

export const SkillActionsContext = createContext<SkillActions | null>(null);

export function useSkillActions(): SkillActions {
    const actions = useContext(SkillActionsContext);
    if (!actions) throw new Error("useSkillActions must be used inside RoadmapCanvas.");
    return actions;
}