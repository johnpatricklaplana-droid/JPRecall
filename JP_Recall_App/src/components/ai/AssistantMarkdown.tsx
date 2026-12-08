import type { ComponentProps } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

const components: Components = {
    h1: (props) => <h3 className="mb-2 mt-5 text-base font-bold text-slate-900 first:mt-0" {...omitNode(props)} />,
    h2: (props) => <h3 className="mb-2 mt-5 text-base font-bold text-slate-900 first:mt-0" {...omitNode(props)} />,
    h3: (props) => <h4 className="mb-1.5 mt-4 text-sm font-bold text-slate-900 first:mt-0" {...omitNode(props)} />,
    h4: (props) => <h4 className="mb-1.5 mt-4 text-sm font-bold text-slate-900 first:mt-0" {...omitNode(props)} />,
    p: (props) => <p className="my-3 first:mt-0 last:mb-0" {...omitNode(props)} />,
    ul: (props) => <ul className="my-3 list-disc space-y-1.5 pl-5 marker:text-slate-400" {...omitNode(props)} />,
    ol: (props) => <ol className="my-3 list-decimal space-y-1.5 pl-5 marker:text-slate-500" {...omitNode(props)} />,
    li: (props) => <li className="pl-1" {...omitNode(props)} />,
    strong: (props) => <strong className="font-semibold text-slate-900" {...omitNode(props)} />,
    a: (props) => (
        <a
            className="font-medium text-blue-700 underline underline-offset-2"
            target="_blank"
            rel="noopener noreferrer"
            {...omitNode(props)}
        />
    ),
    blockquote: (props) => (
        <blockquote className="my-3 border-l-2 border-slate-200 pl-4 text-slate-500" {...omitNode(props)} />
    ),
    hr: () => <hr className="my-5 border-slate-200" />,
    pre: (props) => (
        <pre
            className="my-3 overflow-x-auto rounded-2xl bg-slate-100 p-4 text-[13px] leading-6 text-slate-900"
            {...omitNode(props)}
        />
    ),
    code: ({ className, children, ...rest }) => {
        const isBlock = /language-/.test(className ?? "");
        return isBlock ? (
            <code className={`font-mono ${className ?? ""}`}>{children}</code>
        ) : (
            <code
                className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[0.85em] text-slate-900"
                {...omitNode(rest)}
            >
                {children}
            </code>
        );
    },
    table: (props) => (
        <div className="my-3 overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full border-collapse text-left text-sm" {...omitNode(props)} />
        </div>
    ),
    th: (props) => (
        <th className="border-b border-slate-200 bg-slate-50 px-3 py-2 font-semibold text-slate-900" {...omitNode(props)} />
    ),
    td: (props) => <td className="border-t border-slate-100 px-3 py-2 align-top" {...omitNode(props)} />,
};

/** react-markdown passes the AST `node` prop; it must not reach the DOM. */
function omitNode<T extends { node?: unknown }>(props: T): Omit<T, "node"> {
    const { node: _node, ...rest } = props;
    void _node;
    return rest;
}

type AssistantMarkdownProps = Readonly<Pick<ComponentProps<typeof ReactMarkdown>, "children">>;

export default function AssistantMarkdown({ children }: AssistantMarkdownProps) {
    return (
        <div className="text-[15px] leading-7 text-slate-700 [overflow-wrap:anywhere]">
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={components}
                disallowedElements={["img"]}
                unwrapDisallowed
            >
                {children}
            </ReactMarkdown>
        </div>
    );
}