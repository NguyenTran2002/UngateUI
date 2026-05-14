import { useState, useCallback, memo } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";

// Custom theme matching our terminal aesthetic
const customTheme: { [key: string]: React.CSSProperties } = {
  'code[class*="language-"]': {
    color: "var(--text-primary)",
    background: "none",
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: "12px",
    textAlign: "left",
    whiteSpace: "pre",
    wordSpacing: "normal",
    wordBreak: "normal",
    wordWrap: "normal",
    lineHeight: "1.6",
    tabSize: 2,
    hyphens: "none",
  },
  'pre[class*="language-"]': {
    color: "var(--text-primary)",
    background: "var(--bg-tertiary)",
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: "12px",
    textAlign: "left",
    whiteSpace: "pre",
    wordSpacing: "normal",
    wordBreak: "normal",
    wordWrap: "normal",
    lineHeight: "1.6",
    tabSize: 2,
    hyphens: "none",
    padding: "16px 20px",
    margin: "0",
    overflow: "auto",
    borderRadius: "0",
  },
  comment: { color: "var(--text-muted)", fontStyle: "italic" },
  prolog: { color: "var(--text-muted)" },
  doctype: { color: "var(--text-muted)" },
  cdata: { color: "var(--text-muted)" },
  punctuation: { color: "var(--text-secondary)" },
  namespace: { opacity: 0.7 },
  property: { color: "var(--accent-cyan)" },
  tag: { color: "var(--accent-cyan)" },
  boolean: { color: "var(--accent-amber)" },
  number: { color: "var(--accent-amber)" },
  constant: { color: "var(--accent-amber)" },
  symbol: { color: "var(--accent-amber)" },
  deleted: { color: "var(--error)" },
  selector: { color: "var(--success)" },
  "attr-name": { color: "var(--accent-amber)" },
  string: { color: "var(--success)" },
  char: { color: "var(--success)" },
  builtin: { color: "var(--accent-cyan)" },
  inserted: { color: "var(--success)" },
  operator: { color: "var(--text-secondary)" },
  entity: { color: "var(--accent-cyan)", cursor: "help" },
  url: { color: "var(--accent-cyan)" },
  ".language-css .token.string": { color: "var(--text-secondary)" },
  ".style .token.string": { color: "var(--text-secondary)" },
  atrule: { color: "var(--accent-cyan)" },
  "attr-value": { color: "var(--success)" },
  keyword: { color: "var(--accent-amber)" },
  function: { color: "var(--accent-cyan)" },
  "class-name": { color: "var(--accent-cyan)" },
  regex: { color: "var(--accent-amber)" },
  important: { color: "var(--accent-amber)", fontWeight: "bold" },
  variable: { color: "var(--text-primary)" },
  bold: { fontWeight: "bold" },
  italic: { fontStyle: "italic" },
};

interface CodeBlockProps {
  language?: string;
  children: string;
}

export const CodeBlock = memo(function CodeBlock({ language, children }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    await navigator.clipboard.writeText(children);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [children]);

  // Normalize language name - undefined means no language specified (treat as text)
  const normalizedLanguage = language?.toLowerCase() || "text";
  const isTextBlock = !language; // No language specified = prose/text content

  // Preserve blank lines by replacing empty lines with a non-breaking space
  // SyntaxHighlighter collapses empty lines, so we need placeholder content
  const processedContent = children
    .split("\n")
    .map((line) => (line === "" ? "\u00A0" : line))
    .join("\n");

  return (
    <div className="code-block-wrapper my-4 relative group">
      {/* Header with language label and copy button */}
      <div className="flex items-center justify-between bg-bg-hover border border-border border-b-0 px-4 py-2">
        <span className="text-[length:var(--text-xs)] text-text-muted uppercase tracking-wider">
          {normalizedLanguage}
        </span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-[length:var(--text-xs)] uppercase tracking-wider text-text-muted hover:text-text-primary transition-colors"
        >
          {copied ? (
            <>
              <svg
                className="w-3 h-3 text-success"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
              <span className="text-success">Copied</span>
            </>
          ) : (
            <>
              <svg
                className="w-3 h-3"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Code block */}
      <div className="border border-border border-l-[3px] overflow-x-auto" style={{ borderLeftColor: "var(--md-primary)" }}>
        <SyntaxHighlighter
          language={normalizedLanguage}
          style={customTheme}
          customStyle={{
            margin: 0,
            background: "var(--bg-tertiary)",
            // Text blocks (no language) wrap lines; code blocks scroll horizontally
            ...(isTextBlock && {
              whiteSpace: "pre-wrap",
              wordWrap: "break-word",
              wordBreak: "break-word",
            }),
          }}
          codeTagProps={{
            style: {
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: "12px",
              // Apply same wrapping to inner code element
              ...(isTextBlock && {
                whiteSpace: "pre-wrap",
                wordWrap: "break-word",
                wordBreak: "break-word",
              }),
            },
          }}
        >
          {processedContent}
        </SyntaxHighlighter>
      </div>
    </div>
  );
});
