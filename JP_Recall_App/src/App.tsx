import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { supabase } from "./lib/supbase";
import ReviewSchedulePage from "./pages/ReviewSched";
import Sidebar from "./components/Sidebar";
import RegisterPage from "./RegisterPage";
import AuthCallback from "./AuthCallback";
import LongTermMemoryPage from "./pages/LongTermMemo";
import AiAssistantPage from "./pages/AiAssistant";
import LoginPage from "./LoginPage";
import ProfilePage from "./ProfilePage";
import { ThemeProvider } from "./contexts/ThemeContext";
import RevengeListPage from "./pages/RevengeList";

// Loaded only when needed, so React Flow does not slow down the other pages.
const RoadmapListPage = lazy(() => import("./features/roadmaps/RoadmapListPage"));
const RoadmapEditorPage = lazy(() => import("./features/roadmaps/RoadmapEditorPage"));
const RoadmapViewerPage = lazy(() => import("./features/roadmaps/RoadmapViewerPage"));

function Layout() {
    return (
        <div>
            <Sidebar />

            <main className="min-h-screen bg-[#F6F7FC] pt-14 md:pl-64 md:pt-0">
                <Suspense fallback={<FullPageStatus text="Loading..." />}>
                    <Outlet />
                </Suspense>
            </main>
        </div>
    );
}

function FullPageStatus({ text }: Readonly<{ text: string }>) {
    return (
        <div className="flex min-h-screen items-center justify-center gap-3 bg-[#F6F7FC] text-sm font-medium text-blue-600">
            <span
                aria-hidden="true"
                className="h-5 w-5 animate-spin rounded-full border-2 border-blue-100 border-t-blue-600 motion-reduce:animate-none"
            />
            <span>{text}</span>
        </div>
    );
}

function RootDestination() {
    const [isLoading, setIsLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    useEffect(() => {
        let isMounted = true;

        const loadSession = async () => {
            const { data } = await supabase.auth.getSession();
            if (isMounted) {
                setIsAuthenticated(Boolean(data.session));
                setIsLoading(false);
            }
        };

        void loadSession();

        return () => {
            isMounted = false;
        };
    }, []);

    if (isLoading) return <FullPageStatus text="Checking your session..." />;
    return <Navigate to={isAuthenticated ? "/review" : "/login"} replace />;
}

function ProtectedRoute({ children }: Readonly<{ children: ReactNode }>) {
    const location = useLocation();
    const [isLoading, setIsLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    useEffect(() => {
        let isMounted = true;

        const loadSession = async () => {
            const { data } = await supabase.auth.getSession();
            if (isMounted) {
                setIsAuthenticated(Boolean(data.session));
                setIsLoading(false);
            }
        };

        void loadSession();

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
            if (isMounted) {
                setIsAuthenticated(Boolean(session));
                setIsLoading(false);
            }
        });

        return () => {
            isMounted = false;
            subscription.unsubscribe();
        };
    }, []);

    if (isLoading) return <FullPageStatus text="Checking your session..." />;
    if (!isAuthenticated) {
        return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    }

    return children;
}

export default function App() {
    return (
        <ThemeProvider>
            <BrowserRouter>
                <Routes>
                    {/* No sidebar */}
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/auth-callback" element={<AuthCallback />} />
                    <Route path="/" element={<RootDestination />} />

                    {/* With sidebar */}
                    <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
                        <Route path="/long-term-memory" element={<LongTermMemoryPage />} />
                        <Route path="/review" element={<ReviewSchedulePage />} />
                        <Route path="/revenge-list" element={<RevengeListPage />} />
                        <Route path="/assistant" element={<AiAssistantPage />} />
                        <Route path="/roadmaps" element={<RoadmapListPage />} />
                        <Route path="/roadmaps/:roadmapId/view" element={<RoadmapViewerPage />} />
                        <Route path="/roadmaps/:roadmapId" element={<RoadmapEditorPage />} />
                        <Route path="/my-topics" element={<div className="p-8 text-slate-900">My Topics</div>} />
                        <Route path="/settings" element={<div className="p-8 text-slate-900">Settings</div>} />
                        <Route path="/profile" element={<ProfilePage />} />
                    </Route>
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </BrowserRouter>
        </ThemeProvider>
    );
}