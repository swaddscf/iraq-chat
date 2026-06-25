import React, { useState } from 'react';

function parseText(text) {
  if (!text) return [];
  const parts = [];
  let remaining = text;
  let key = 0;

  const patterns = [
    { regex: /(https?:\/\/[^\s]+)/g, type: 'url' },
    { regex: /(^|\s)(@[\w\u0600-\u06FF]+)/g, type: 'mention' },
    { regex: /\*\*(.+?)\*\*/g, type: 'bold' },
    { regex: /\|\|(.+?)\|\|/g, type: 'spoiler' },
  ];

  while (remaining.length > 0) {
    let earliest = null;
    let earliestType = null;
    let earliestMatch = null;

    for (const p of patterns) {
      const regex = new RegExp(p.regex.source, p.regex.flags);
      const match = regex.exec(remaining);
      if (match && (earliest === null || match.index < earliest)) {
        earliest = match.index;
        earliestType = p.type;
        earliestMatch = match;
      }
    }

    if (earliest === null) {
      parts.push({ type: 'text', content: remaining, key: key++ });
      break;
    }

    if (earliest > 0) {
      parts.push({ type: 'text', content: remaining.substring(0, earliest), key: key++ });
    }

    if (earliestType === 'url') {
      parts.push({ type: 'url', content: earliestMatch[1], key: key++ });
      remaining = remaining.substring(earliest + earliestMatch[1].length);
    } else if (earliestType === 'mention') {
      const prefix = earliestMatch[1];
      const mention = earliestMatch[2];
      if (prefix.trim()) parts.push({ type: 'text', content: prefix, key: key++ });
      parts.push({ type: 'mention', content: mention, key: key++ });
      remaining = remaining.substring(earliest + earliestMatch[0].length);
    } else if (earliestType === 'bold') {
      parts.push({ type: 'bold', content: earliestMatch[1], key: key++ });
      remaining = remaining.substring(earliest + earliestMatch[0].length);
    } else if (earliestType === 'spoiler') {
      parts.push({ type: 'spoiler', content: earliestMatch[1], key: key++ });
      remaining = remaining.substring(earliest + earliestMatch[0].length);
    }
  }

  return parts;
}

function SpoilerText({ content }) {
  const [revealed, setRevealed] = useState(false);
  return (
    <span
      onClick={e => { e.stopPropagation(); setRevealed(!revealed); }}
      className={`inline cursor-pointer rounded px-0.5 transition-all ${
        revealed ? 'bg-transparent' : 'bg-gray-600/60 text-transparent hover:bg-gray-600/40'
      }`}
    >
      {content}
    </span>
  );
}

export default function TextFormatter({ text, onMentionClick, className = '' }) {
  const parts = parseText(text);

  return (
    <span className={className}>
      {parts.map(part => {
        if (part.type === 'url') {
          let href = part.content;
          if (!href.startsWith('http')) href = 'https://' + href;
          return (
            <a key={part.key} href={href} target="_blank" rel="noopener noreferrer" className="text-sky-400 hover:underline inline" onClick={e => e.stopPropagation()}>
              {part.content}
            </a>
          );
        }
        if (part.type === 'mention') {
          return (
            <button key={part.key} onClick={e => { e.stopPropagation(); onMentionClick?.(part.content); }} className="text-emerald-400 hover:underline inline cursor-pointer font-medium">
              {part.content}
            </button>
          );
        }
        if (part.type === 'bold') {
          return <strong key={part.key} className="font-bold">{part.content}</strong>;
        }
        if (part.type === 'spoiler') {
          return <SpoilerText key={part.key} content={part.content} />;
        }
        return <React.Fragment key={part.key}>{part.content}</React.Fragment>;
      })}
    </span>
  );
}
