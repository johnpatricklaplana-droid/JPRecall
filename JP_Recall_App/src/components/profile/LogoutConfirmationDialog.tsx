type LogoutConfirmationDialogProps = {
    error: string;
    isLoggingOut: boolean;
    onCancel: () => void;
    onConfirm: () => void;
};

export default function LogoutConfirmationDialog({
    error,
    isLoggingOut,
    onCancel,
    onConfirm,
}: Readonly<LogoutConfirmationDialogProps>) {
    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-900/40 px-4 py-6 backdrop-blur-sm">
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="logout-dialog-title"
                aria-describedby="logout-dialog-description"
                className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-900/20"
            >
                <h2 id="logout-dialog-title" className="text-lg font-semibold text-slate-900">
                    Log out?
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">
                    End your current session.
                </p>
                <p id="logout-dialog-description" className="mt-5 text-sm leading-relaxed text-slate-600">
                    Are you sure you want to log out of JPRecall?
                </p>

                {error && (
                    <div
                        role="alert"
                        className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-600"
                    >
                        {error}
                    </div>
                )}

                <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={isLoggingOut}
                        className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={isLoggingOut}
                        className="rounded-xl bg-[#14161F] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#2B2F40] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {isLoggingOut ? "Logging out..." : "Log out"}
                    </button>
                </div>
            </section>
        </div>
    );
}
