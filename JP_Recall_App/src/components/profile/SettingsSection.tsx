import type { ReactNode } from "react";

type SettingsSectionProps = {
    title: string;
    description: string;
    danger?: boolean;
    children: ReactNode;
};

export default function SettingsSection({
    title,
    description,
    danger = false,
    children,
}: Readonly<SettingsSectionProps>) {
    return (
        <section className="grid grid-cols-1 gap-4 border-t border-[#E5E7EE] py-7 last:border-b md:grid-cols-[220px_minmax(0,1fr)] md:gap-10">
            <div>
                <h2
                    className={`text-sm font-semibold ${danger ? "text-[#A32D2D]" : "text-[#14161F]"}`}
                >
                    {title}
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-[#6B7185]">
                    {description}
                </p>
            </div>
            <div className="min-w-0">{children}</div>
        </section>
    );
}
