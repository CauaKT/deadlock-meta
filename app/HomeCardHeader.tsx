import Link from "next/link";
import type { ReactNode } from "react";

interface HomeCardHeaderProps {
  title: string;
  href: string;
  accentColor?: string;
  dividerClassName?: string;
  linkClassName?: string;
  rightElement?: ReactNode;
  compact?: boolean;
}

export default function HomeCardHeader({
  title,
  href,
  dividerClassName = "",
  linkClassName = "",
  rightElement,
  compact = false,
}: HomeCardHeaderProps) {
  const spacingClassName = compact
    ? "min-h-[36px] px-3.5 py-2 -mx-3.5 -mt-3.5 mb-2"
    : "min-h-[42px] px-4 py-2.5 -mx-4 -mt-4 mb-3";

  return (
    <div
      className={`relative flex items-center ${rightElement ? "justify-between" : "justify-center"} gap-3 border-b border-[#222222] bg-[#111111] rounded-t-[3px] ${spacingClassName} ${dividerClassName}`}
    >
      <div className="flex items-center justify-center min-w-0">
        <Link
          href={href}
          className={`inline-block truncate rounded-[2px] font-deadlock font-title-official text-xs font-black uppercase tracking-wider text-[#f7e9d5] transition-colors focus-visible:outline-none focus-visible:ring-1 ${linkClassName}`}
        >
          {title}
        </Link>
      </div>

      {rightElement && <div className="shrink-0">{rightElement}</div>}
    </div>
  );
}


