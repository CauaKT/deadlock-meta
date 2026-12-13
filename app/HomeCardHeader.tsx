import Link from "next/link";

interface HomeCardHeaderProps {
  title: string;
  href: string;
  dividerClassName: string;
  linkClassName: string;
}

export default function HomeCardHeader({
  title,
  href,
  dividerClassName,
  linkClassName,
}: HomeCardHeaderProps) {
  return (
    <div className={`flex items-center justify-center border-b pb-2.5 ${dividerClassName}`}>
      <Link
        href={href}
        className={`inline-block rounded-[2px] px-2 py-1 font-deadlock font-title-official text-xs font-black uppercase tracking-wider text-[#f7e9d5] transition-colors focus-visible:outline-none focus-visible:ring-1 ${linkClassName}`}
      >
        {title}
      </Link>
    </div>
  );
}
