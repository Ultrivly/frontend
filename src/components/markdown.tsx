import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Renders Markdown from messages and articles. Raw HTML in the source is not
 * rendered (react-markdown's default), so user content can't inject markup.
 */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-ultrivly">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer nofollow">
              {children}
            </a>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
