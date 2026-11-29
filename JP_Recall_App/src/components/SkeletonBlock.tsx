type SkeletonBlockProps = {
    className: string;
};

export default function SkeletonBlock({
    className,
}: Readonly<SkeletonBlockProps>) {
    return (
        <span
            aria-hidden="true"
            className={`block animate-pulse rounded-md bg-blue-100 motion-reduce:animate-none ${className}`}
        />
    );
}
