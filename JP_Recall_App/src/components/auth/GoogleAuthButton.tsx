type GoogleAuthButtonProps = {
    label: string;
    disabled?: boolean;
    onClick: () => void;
};

export default function GoogleAuthButton({
    label,
    disabled = false,
    onClick,
}: Readonly<GoogleAuthButtonProps>) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className="mt-6 flex w-full items-center justify-center gap-3 rounded-md border border-[#D9DDE7] bg-white px-4 py-3 text-sm font-medium text-[#14161F] transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
            <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.4a4.6 4.6 0 0 1-2 3v2.5h3.3c1.9-1.8 2.9-4.4 2.9-7.4Z" />
                <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.7-2.4l-3.3-2.5c-.9.6-2.1 1-3.4 1a5.9 5.9 0 0 1-5.5-4.1H3.1v2.6A10 10 0 0 0 12 22Z" />
                <path fill="#FBBC05" d="M6.5 14a6 6 0 0 1 0-3.9V7.5H3.1a10 10 0 0 0 0 9l3.4-2.6Z" />
                <path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.5l3.4 2.6A5.9 5.9 0 0 1 12 6Z" />
            </svg>
            {label}
        </button>
    );
}
