import { useMemo, memo, Children, isValidElement, cloneElement, ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import { Components } from "react-markdown";
import { CodeBlock } from "./CodeBlock";
import { SearchResult } from "../../types";
import "katex/dist/katex.min.css";

// Custom sanitization schema - allow safe HTML tags for math and formatting
const sanitizeSchema = {
  ...defaultSchema,
  tagNames: [
    ...(defaultSchema.tagNames || []),
    // Math-related tags the model outputs
    "sup",
    "sub",
    // KaTeX generates these
    "math",
    "semantics",
    "mrow",
    "mi",
    "mo",
    "mn",
    "msup",
    "msub",
    "mfrac",
    "msqrt",
    "mroot",
    "mtable",
    "mtr",
    "mtd",
    "mtext",
    "annotation",
  ],
  attributes: {
    ...defaultSchema.attributes,
    // Allow class and style on span/div for KaTeX
    span: [...(defaultSchema.attributes?.span || []), "class", "style"],
    div: [...(defaultSchema.attributes?.div || []), "class", "style"],
    math: ["xmlns"],
    annotation: ["encoding"],
  },
};

interface MarkdownProps {
  content: string;
  className?: string;
  searchResultsMap?: Map<number, SearchResult>; // For rendering [Source N] citations (keyed by global source number)
}

// Citation patterns:
// - [Source N] or 【Source N】 - single citation (regular or full-width brackets)
// - [Source 2, 7, 11] - grouped citations (comma-separated)
// - [Sources 2, 7] - plural form
// - [Source 2, 7, and 11] - with "and"
// Note: Some models (GPT OSS) use full-width brackets 【】 and narrow no-break spaces \u202f
const citationPattern =
  /(?:\[|\u3010)\s*Sources?\s*([\d,\s\u202f]+(?:and\s+\d+)?)\s*(?:\]|\u3011)/gi;

// Parse citation numbers from captured group (e.g., "2, 7, 11" or "2, 7, and 11")
function parseCitationNumbers(match: string): number[] {
  // Remove "and" and split by comma/whitespace
  const cleaned = match.replace(/\band\b/gi, ",");
  const numbers = cleaned.split(/[,\s]+/).filter(Boolean);
  return numbers.map((n) => parseInt(n, 10)).filter((n) => !isNaN(n));
}

// Extract domain from URL for citation display
function extractDomain(url: string): string {
  try {
    const hostname = new URL(url).hostname;
    return hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

// Process text nodes to convert citations to links
function processCitations(
  children: ReactNode,
  searchResultsMap?: Map<number, SearchResult>
): ReactNode {
  if (!searchResultsMap || searchResultsMap.size === 0) {
    return children;
  }

  return Children.map(children, (child) => {
    // If it's a string, process citations
    if (typeof child === "string") {
      const parts: ReactNode[] = [];
      let lastIndex = 0;
      let match;

      // Reset regex state
      citationPattern.lastIndex = 0;

      while ((match = citationPattern.exec(child)) !== null) {
        // Add text before the match
        if (match.index > lastIndex) {
          parts.push(child.slice(lastIndex, match.index));
        }

        // Parse all citation numbers from the match (handles grouped citations)
        const sourceNumbers = parseCitationNumbers(match[1]);

        // Create a link for each valid source number
        const citationLinks: ReactNode[] = [];
        for (const sourceNum of sourceNumbers) {
          const result = searchResultsMap.get(sourceNum);

          if (result) {
            // Valid source - render as emerald link with domain
            const domain = extractDomain(result.url);
            citationLinks.push(
              <a
                key={`citation-${match.index}-${sourceNum}`}
                href={result.url}
                target="_blank"
                rel="noopener noreferrer"
                className="citation-link text-[var(--accent-emerald)] hover:underline hover:shadow-[0_0_10px_var(--accent-emerald-glow)] transition-all"
                title={result.title}
              >
                [{domain}]
              </a>
            );
          }
        }

        if (citationLinks.length > 0) {
          parts.push(...citationLinks);
        } else {
          // No valid sources found - render as plain text
          parts.push(match[0]);
        }

        lastIndex = match.index + match[0].length;
      }

      // Add remaining text
      if (lastIndex < child.length) {
        parts.push(child.slice(lastIndex));
      }

      return parts.length > 0 ? parts : child;
    }

    // If it's a React element with children, recurse
    if (isValidElement(child) && child.props.children) {
      return cloneElement(child, {
        ...child.props,
        children: processCitations(child.props.children, searchResultsMap),
      });
    }

    return child;
  });
}

// Custom components for react-markdown
const components: Components = {
  // Inline code only - fenced code blocks are handled by pre component
  code({ children, ...props }) {
    const content = String(children).replace(/\n$/, "");
    return (
      <code className="inline-code" {...props}>
        {content}
      </code>
    );
  },

  // Headings with cyan accent
  h1: ({ children }) => <h1 className="md-h1">{children}</h1>,
  h2: ({ children }) => <h2 className="md-h2">{children}</h2>,
  h3: ({ children }) => <h3 className="md-h3">{children}</h3>,
  h4: ({ children }) => <h4 className="md-h4">{children}</h4>,
  h5: ({ children }) => <h5 className="md-h5">{children}</h5>,
  h6: ({ children }) => <h6 className="md-h6">{children}</h6>,

  // Paragraphs
  p: ({ children }) => <p className="md-p">{children}</p>,

  // Links
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="md-link"
    >
      {children}
    </a>
  ),

  // Blockquotes
  blockquote: ({ children }) => (
    <blockquote className="md-blockquote">{children}</blockquote>
  ),

  // Lists
  ul: ({ children }) => <ul className="md-ul">{children}</ul>,
  ol: ({ children }) => <ol className="md-ol">{children}</ol>,
  li: ({ children }) => <li className="md-li">{children}</li>,

  // Tables
  table: ({ children }) => (
    <div className="md-table-wrapper">
      <table className="md-table">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="md-thead">{children}</thead>,
  tbody: ({ children }) => <tbody className="md-tbody">{children}</tbody>,
  tr: ({ children }) => <tr className="md-tr">{children}</tr>,
  th: ({ children }) => <th className="md-th">{children}</th>,
  td: ({ children }) => <td className="md-td">{children}</td>,

  // Horizontal rule
  hr: () => <hr className="md-hr" />,

  // Strong and emphasis
  strong: ({ children }) => <strong className="md-strong">{children}</strong>,
  em: ({ children }) => <em className="md-em">{children}</em>,
  del: ({ children }) => <del className="md-del">{children}</del>,

  // Fenced code blocks (``` ```) - extract code content and render CodeBlock
  pre: ({ children }) => {
    // children is the <code> element rendered by react-markdown
    // Extract its props to get language and content
    if (
      children &&
      typeof children === "object" &&
      "props" in children
    ) {
      const codeProps = children.props as {
        className?: string;
        children?: React.ReactNode;
      };
      const match = /language-(\w+)/.exec(codeProps.className || "");
      const content = String(codeProps.children || "").replace(/\n$/, "");
      return <CodeBlock language={match?.[1]}>{content}</CodeBlock>;
    }
    // Fallback: render children as-is
    return <pre>{children}</pre>;
  },
};

export const Markdown = memo(function Markdown({ content, className = "", searchResultsMap }: MarkdownProps) {
  // Create custom components with citation processing
  const componentsWithCitations = useMemo(() => {
    if (!searchResultsMap || searchResultsMap.size === 0) {
      return components;
    }

    return {
      ...components,
      // Override paragraph to process citations
      p: ({ children }: { children?: ReactNode }) => (
        <p className="md-p">{processCitations(children, searchResultsMap)}</p>
      ),
      // Also process citations in list items
      li: ({ children }: { children?: ReactNode }) => (
        <li className="md-li">{processCitations(children, searchResultsMap)}</li>
      ),
      // Process citations in table cells
      td: ({ children }: { children?: ReactNode }) => (
        <td>{processCitations(children, searchResultsMap)}</td>
      ),
      th: ({ children }: { children?: ReactNode }) => (
        <th>{processCitations(children, searchResultsMap)}</th>
      ),
    };
  }, [searchResultsMap]);

  return (
    <div className={`markdown-content ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkBreaks, remarkGfm, remarkMath]}
        rehypePlugins={[
          rehypeRaw, // Parse HTML in markdown
          [rehypeSanitize, sanitizeSchema], // Sanitize HTML for security
          rehypeKatex, // Render LaTeX math
        ]}
        components={componentsWithCitations}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
});
