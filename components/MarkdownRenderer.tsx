'use client';

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

function highlightVerifiableTokens(node: React.ReactNode): React.ReactNode {
  if (typeof node === 'string') {
    if (!node.includes('[DOĞRULANACAK]')) return node;
    const parts = node.split('[DOĞRULANACAK]');
    return parts.map((part, idx) => (
      <React.Fragment key={idx}>
        {part}
        {idx < parts.length - 1 && (
          <span className="mx-0.5 inline-block rounded-sm border border-[#D97706]/40 bg-[#FEF3C7]/80 px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#92400E] align-baseline">
            [DOĞRULANACAK]
          </span>
        )}
      </React.Fragment>
    ));
  }

  if (Array.isArray(node)) {
    return node.map((child, idx) => (
      <React.Fragment key={idx}>{highlightVerifiableTokens(child)}</React.Fragment>
    ));
  }

  return node;
}

export default function MarkdownRenderer({
  content,
  className = '',
}: MarkdownRendererProps) {
  return (
    <div
      className={`editorial-markdown prose prose-stone max-w-none prose-headings:font-serif prose-headings:text-[#1C1917] prose-p:text-[#292524] prose-p:leading-relaxed prose-li:text-[#292524] prose-strong:text-[#1C1917] ${className}`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          p: ({ children }) => <p>{highlightVerifiableTokens(children)}</p>,
          li: ({ children }) => <li>{highlightVerifiableTokens(children)}</li>,
          td: ({ children }) => <td>{highlightVerifiableTokens(children)}</td>,
          th: ({ children }) => <th>{highlightVerifiableTokens(children)}</th>,
          strong: ({ children }) => <strong>{highlightVerifiableTokens(children)}</strong>,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
