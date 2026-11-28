import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import rehypeRaw from "rehype-raw";
import "highlight.js/styles/github-dark.css";
import { MermaidDiagram } from "@/components/MermaidDiagram";

interface ServerMarkdownRendererProps {
  content: string;
}

export const ServerMarkdownRenderer: React.FC<ServerMarkdownRendererProps> = ({
  content,
}) => {
  return (
    <div className="markdown-content text-slate-800 dark:text-slate-200">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight, rehypeRaw]}
        components={{
          h1: ({ children }) => (
            <h1 className="mt-8 mb-3 text-2xl font-bold text-slate-900 md:text-3xl dark:text-white">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="mt-7 mb-2.5 text-xl font-bold text-slate-900 md:text-2xl dark:text-white">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mt-5 mb-2 text-lg font-semibold text-slate-900 md:text-xl dark:text-white">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="mt-4 mb-2 text-base font-semibold text-slate-900 md:text-lg dark:text-white">
              {children}
            </h4>
          ),
          p: ({ children }) => (
            <p className="mb-4 text-base leading-relaxed text-slate-700 dark:text-slate-200">
              {children}
            </p>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 underline underline-offset-4 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
            >
              {children}
            </a>
          ),
          ul: ({ children }) => (
            <ul className="mb-4 ml-6 list-disc space-y-1.5 text-slate-700 dark:text-slate-200">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="mb-4 ml-6 list-decimal space-y-1.5 text-slate-700 dark:text-slate-200">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="text-base leading-relaxed">{children}</li>
          ),
          code: ({ className, children }) => {
            const match = /language-(\w+)/.exec(className || "");
            const isMermaid = match && match[1] === "mermaid";

            if (isMermaid) {
              const code = String(children).trim();
              return <MermaidDiagram code={code} />;
            }

            if (!className) {
              return (
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.9em] text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                  {children}
                </code>
              );
            }

            return (
              <pre className={className}>
                <code>{children}</code>
              </pre>
            );
          },
          blockquote: ({ children }) => (
            <blockquote className="my-4 border-l-4 border-blue-500 pl-4 italic text-slate-600 dark:text-slate-300">
              {children}
            </blockquote>
          ),
          table: ({ children }) => (
            <div className="mb-4 overflow-x-auto">
              <table className="w-full border-collapse border border-slate-200 dark:border-slate-700">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-slate-100 dark:bg-slate-800">{children}</thead>
          ),
          th: ({ children }) => (
            <th className="border border-slate-200 p-3 text-left font-semibold text-slate-900 dark:border-slate-700 dark:text-white">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border border-slate-200 p-3 text-slate-700 dark:border-slate-700 dark:text-slate-200">
              {children}
            </td>
          ),
          tr: ({ children }) => <tr>{children}</tr>,
          strong: ({ children }) => (
            <strong className="font-semibold text-slate-900 dark:text-white">
              {children}
            </strong>
          ),
          em: ({ children }) => <em>{children}</em>,
          hr: () => (
            <hr className="my-8 border-t border-slate-200 dark:border-slate-800" />
          ),
          img: ({ src, alt }) => (
            <span className="relative mb-4 block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={alt || ""}
                className="h-auto max-w-full rounded-lg"
              />
            </span>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};
