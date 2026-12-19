import { Fragment } from 'react';

/** `**bold**` or `*italic*`, the only Markdown allowed in content texts (plan §4.1). */
const EMPHASIS = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/;

/**
 * Shows a content text with its simple Markdown: `**bold**` becomes <strong> and `*italic*`
 * becomes <em>. Everything else is plain text, so a content file can never inject HTML.
 */
export function Markdown({ text }: { text: string }) {
  return text.split(EMPHASIS).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}
