import { Fragment, type ReactNode } from "react";
import type { PatchNoteInline } from "@/lib/deadlock";


export function renderHighlightedText(text: string, query: string): ReactNode {
  if (!query) return text;
  const lowerText = text.toLowerCase();
  const lowerQuery = query.toLowerCase();
  const parts: ReactNode[] = [];
  let cursor = 0;
  let matchIdx = lowerText.indexOf(lowerQuery, cursor);

  while (matchIdx !== -1) {
    if (matchIdx > cursor) {
      parts.push(text.slice(cursor, matchIdx));
    }
    parts.push(
      <mark
        key={`${matchIdx}-${cursor}`}
        data-patch-match="true"
        className="lp-search-match rounded-[2px] bg-amber-400/30 px-0.5 text-amber-100 ring-1 ring-amber-400/40"
      >
        {text.slice(matchIdx, matchIdx + query.length)}
      </mark>,
    );
    cursor = matchIdx + query.length;
    matchIdx = lowerText.indexOf(lowerQuery, cursor);
  }

  if (cursor < text.length) parts.push(text.slice(cursor));
  return parts.length > 0 ? parts : text;
}

export function ArrowRightSvg({ className = "mx-1.5 inline h-3 w-3 text-amber-400" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      className={className}
      fill="currentColor"
    >
      <path
        fillRule="evenodd"
        d="M1 8a.75.75 0 0 1 .75-.75h9.793L8.27 4.03a.75.75 0 0 1 1.06-1.06l4.5 4.5a.75.75 0 0 1 0 1.06l-4.5 4.5a.75.75 0 0 1-1.06-1.06l3.273-3.22H1.75A.75.75 0 0 1 1 8Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

export function expandTierLabels(text: string): string {
  return text.replace(/\bT([123])\b/g, "Tier $1");
}

export function renderStatTransitions(text: string, highlight: string): ReactNode {
  const source = expandTierLabels(text);
  // Destaca transições explícitas (ex: 57.8%->54.7%, from 28s to 29s, de 28s para 29s, +1s -> +1,25s, 26 -> 18 + 0,3)
  const regex =
    /([+\-~]?\d[\d.,/%]*(?:\s*\+\s*\d[\d.,/%]*)?[a-zA-Z%]*)\s*(?:->|⇒)\s*([+\-~]?\d[\d.,/%]*(?:\s*\+\s*\d[\d.,/%]*)?[a-zA-Z%]*)|(\b(?:from|de)\s+)([+\-~0-9"][^;()\-]{0,40}?(?=\s+(?:to|para)\b))\s+(?:to|para)\s+((?:~?[+\-]?\d[\d.,/+\%\w\s-]*?(?:\s*\+\s*\d[\d.,/%]*[a-zA-Z%]*)?(?=$|(?![.,]\d)[.,;)\s]|(?=\s+(?:em|no|na|durante|por|quando|para|de)\b))|["“][^"”]{2,45}["”]))(?=$|(?![.,]\d)[.,;)\s]|(?=\s+(?:em|no|na|durante|por|quando|para|de)\b))/gi;

  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null = regex.exec(source);

  while (match !== null) {
    const start = match.index;
    const end = regex.lastIndex;

    if (match[1] !== undefined && match[2] !== undefined) {
      if (start > lastIndex) {
        nodes.push(
          <Fragment key={`t-${lastIndex}`}>
            {renderHighlightedText(source.slice(lastIndex, start), highlight)}
          </Fragment>,
        );
      }
      nodes.push(
        <span key={`d-${start}`} className="inline-flex items-center whitespace-nowrap">
          <span className="text-neutral-400">
            {renderHighlightedText(match[1], highlight)}
          </span>
          <ArrowRightSvg />
          <strong className="font-bold text-[#f7e9d5]">
            {renderHighlightedText(match[2], highlight)}
          </strong>
        </span>,
      );
      lastIndex = end;
      match = regex.exec(source);
      continue;
    }

    const prep = match[3] ?? "";
    const oldVal = (match[4] ?? "").trim();
    const newVal = (match[5] ?? "").trim();
    const validOld =
      oldVal.length > 0 &&
      (/\d/.test(oldVal) || /^["“]/.test(oldVal)) &&
      !/\bup$/i.test(oldVal);

    if (!validOld || !newVal) {
      match = regex.exec(source);
      continue;
    }

    if (start > lastIndex) {
      nodes.push(
        <Fragment key={`t-${lastIndex}`}>
          {renderHighlightedText(source.slice(lastIndex, start), highlight)}
        </Fragment>,
      );
    }

    const keepTogether = oldVal.length + newVal.length <= 24;
    nodes.push(
      <Fragment key={`f-${start}`}>
        {renderHighlightedText(prep, highlight)}
        <span
          className={
            keepTogether ? "inline-flex items-center whitespace-nowrap" : "inline"
          }
        >
          <span className="text-neutral-400">
            {renderHighlightedText(oldVal, highlight)}
          </span>
          <ArrowRightSvg />
          <strong className="font-bold text-[#f7e9d5]">
            {renderHighlightedText(newVal, highlight)}
          </strong>
        </span>
      </Fragment>,
    );

    lastIndex = end;
    match = regex.exec(source);
  }

  if (lastIndex === 0) return renderHighlightedText(source, highlight);
  if (lastIndex < source.length) {
    nodes.push(
      <Fragment key={`t-${lastIndex}`}>
        {renderHighlightedText(source.slice(lastIndex), highlight)}
      </Fragment>,
    );
  }
  return nodes;
}

export function renderFormattedLine(text: string, highlight: string): ReactNode {
  return renderStatTransitions(text, highlight);
}

export function renderRuns(
  runs: PatchNoteInline[],
  highlight: string,
  skipChars = 0,
): ReactNode {
  let remainingSkip = skipChars;
  let checkedTier = false;

  return runs.map((run, idx) => {
    let text = run.text;
    if (remainingSkip > 0) {
      if (text.length <= remainingSkip) {
        remainingSkip -= text.length;
        return null;
      }
      text = text.slice(remainingSkip);
      remainingSkip = 0;
    }

    if (run.type === "link") {
      return (
        <a
          key={idx}
          href={run.href}
          target="_blank"
          rel="noopener noreferrer"
          className={`text-amber-400 underline decoration-amber-500/40 underline-offset-2 hover:text-amber-300 ${
            run.bold ? "font-bold" : ""
          } ${run.italic ? "italic" : ""}`}
        >
          {renderHighlightedText(text, highlight)}
        </a>
      );
    }

    let content: ReactNode;
    if (!checkedTier && text.trim().length > 0) {
      checkedTier = true;
      const trimmedLeading = text.trimStart();
      content = renderFormattedLine(trimmedLeading, highlight);
    } else {
      content = renderStatTransitions(text, highlight);
    }

    if (run.bold) content = <strong className="font-bold text-[#f7e9d5]">{content}</strong>;
    if (run.italic) content = <em className="italic text-neutral-200">{content}</em>;
    if (run.underline) content = <span className="underline underline-offset-2">{content}</span>;
    return <Fragment key={idx}>{content}</Fragment>;
  });
}
