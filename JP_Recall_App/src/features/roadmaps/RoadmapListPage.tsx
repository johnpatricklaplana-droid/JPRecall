import "./Roadmaps.css";
import { Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { deleteRoadmap, listRoadmaps } from "../../services/roadmapService";
import type { RoadmapSummary } from "../../types/roadmapTypes";


export default function RoadmapListPage() {
    const [roadmaps, setRoadmaps] = useState<RoadmapSummary[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const load = useCallback(async () => {
        setIsLoading(true);
        setError(null);

        try {
            setRoadmaps(await listRoadmaps());
        } catch (loadError) {
            console.error("Failed to load roadmaps:", loadError);
            setError("Unable to load your roadmaps.");
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const handleDelete = async (roadmap: RoadmapSummary) => {
        if (!window.confirm(`Delete "${roadmap.title}" and all of its skills? This cannot be undone.`)) return;

        setDeletingId(roadmap.id);
        setError(null);

        try {
            await deleteRoadmap(roadmap.id);
            setRoadmaps((current) => current.filter((item) => item.id !== roadmap.id));
        } catch (deleteError) {
            console.error("Failed to delete roadmap:", deleteError);
            setError("Could not delete the roadmap. Please try again.");
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <div className="rm-list-page">
            <header className="rm-header">
                <div>
                    <h1>Roadmaps</h1>
                    <p>Visual learning paths for the skills you want to build.</p>
                </div>
                <Link to="/roadmaps/new" className="rm-button rm-button--primary">
                    <Plus size={16} aria-hidden="true" />
                    New roadmap
                </Link>
            </header>

            {error && (
                <div className="rm-error" role="alert">
                    <span>{error}</span>
                    <button type="button" className="rm-button" onClick={() => void load()}>Reload</button>
                </div>
            )}

            {isLoading ? (
                <p className="rm-muted" role="status">Loading roadmaps...</p>
            ) : roadmaps.length === 0 ? (
                !error && <p className="rm-muted rm-list-empty">No roadmaps yet. Create your first one.</p>
            ) : (
                <ul className="rm-list">
                    {roadmaps.map((roadmap) => (
                        <li key={roadmap.id}>
                            <Link to={`/roadmaps/${roadmap.id}/view`}>
                                <strong>{roadmap.title}</strong>
                                <span>
                                    {roadmap.completedSkills} of {roadmap.totalSkills} skills completed · Updated{" "}
                                    {new Date(roadmap.updatedAt).toLocaleDateString()}
                                </span>
                            </Link>
                            <button
                                type="button"
                                className="rm-tool rm-tool--danger"
                                aria-label={`Delete ${roadmap.title}`}
                                title="Delete roadmap"
                                disabled={deletingId !== null}
                                onClick={() => void handleDelete(roadmap)}
                            >
                                <Trash2 size={18} aria-hidden="true" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}