"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ArrowRightIcon } from "@/components/ui/ArrowIcon";
import HomeCardHeader from "./HomeCardHeader";

export interface CommunityLfgItem {
  id: string;
  region: string;
  rankTier: string;
  mode: string;
  note: string;
  author: {
    username: string;
    handle: string | null;
    avatarUrl?: string | null;
  };
}

export interface CommunityFeedItem {
  id: string;
  content: string;
  mediaUrl?: string | null;
  likesCount?: number;
  commentsCount?: number;
  author: {
    username: string;
    handle: string | null;
    avatarUrl?: string | null;
  };
}

function UserAvatar({
  avatarUrl,
  name,
  size = "md",
}: {
  avatarUrl?: string | null;
  name: string;
  size?: "sm" | "md";
}) {
  const dimCls = size === "md" ? "h-9 w-9 text-xs" : "h-7 w-7 text-[10px]";
  const px = size === "md" ? 36 : 28;

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt=""
        loading="lazy"
        decoding="async"
        width={px}
        height={px}
        className={`${dimCls} shrink-0 rounded-full border border-white/15 object-cover`}
      />
    );
  }

  return (
    <div
      className={`${dimCls} flex shrink-0 items-center justify-center rounded-full border border-white/12 bg-black/60 font-deadlock font-black text-[#97da79]`}
    >
      {(name.replace(/^@/, "").charAt(0) || "U").toUpperCase()}
    </div>
  );
}

function EmptyCommunityState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-2.5 py-5 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-[#0a0a0a]">
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className="h-5 w-5 text-[#97da79]"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      </div>
      <div className="space-y-0.5">
        <p className="text-xs font-bold text-[#f7e9d5]">Nenhuma publicação recente na comunidade</p>
        <p className="text-[11px] text-neutral-400">
          Encontre parceiros para jogar ou compartilhe suas ideias com outros jogadores.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
        <Link
          href="/lfg"
          className="inline-flex items-center justify-center rounded-[3px] border border-[#97da79]/45 bg-[#0a0a0a] px-3 py-1.5 font-deadlock text-[10px] font-black uppercase tracking-wider text-[#97da79] hover:border-[#97da79] hover:text-[#f7e9d5] transition-colors"
        >
          Procurar Duo
        </Link>
        <Link
          href="/feed"
          className="inline-flex items-center justify-center rounded-[3px] border border-white/15 bg-black/40 px-3 py-1.5 font-deadlock text-[10px] font-black uppercase tracking-wider text-neutral-300 hover:border-white/30 hover:text-white transition-colors"
        >
          Publicar no Feed
        </Link>
      </div>
    </div>
  );
}

function SpotlightBlock({
  lfg,
  feed,
}: {
  lfg: CommunityLfgItem | null;
  feed: CommunityFeedItem | null;
}) {
  if (lfg) {
    return (
      <Link
        href="/lfg"
        className="group rounded-[4px] border border-white/12 bg-[#0a0a0a] p-3 hover:border-[#97da79]/55 transition-colors space-y-2"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-[3px] border border-[#97da79]/35 bg-[#97da79]/15 px-1.5 py-0.5 font-deadlock text-[9px] font-black uppercase text-[#97da79]">
            PROCURAR DUO • {lfg.region}
          </span>
          <span className="font-mono text-[10px] text-amber-300">
            {lfg.rankTier} • {lfg.mode}
          </span>
        </div>

        <div className="flex items-start gap-2.5 min-w-0">
          <UserAvatar avatarUrl={lfg.author.avatarUrl} name={lfg.author.username} size="md" />
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-xs font-bold text-[#f7e9d5] group-hover:text-[#97da79] transition-colors leading-snug">
              “{lfg.note}”
            </p>
            <p className="text-[10px] text-neutral-400 mt-1">
              por {lfg.author.username}
              {lfg.author.handle ? ` (@${lfg.author.handle})` : ""}
            </p>
          </div>
        </div>
      </Link>
    );
  }

  if (feed) {
    return (
      <Link
        href="/feed"
        className="group rounded-[4px] border border-white/12 bg-[#0a0a0a] p-3 hover:border-[#97da79]/55 transition-colors space-y-2"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-[3px] border border-white/15 bg-white/5 px-1.5 py-0.5 font-deadlock text-[9px] font-black uppercase text-neutral-300">
            FEED
          </span>
          {(typeof feed.likesCount === "number" || typeof feed.commentsCount === "number") && (
            <span className="font-mono text-[10px] text-neutral-400">
              {feed.likesCount ?? 0} curtidas • {feed.commentsCount ?? 0} comentários
            </span>
          )}
        </div>

        <div className="flex items-start gap-2.5 min-w-0">
          <UserAvatar avatarUrl={feed.author.avatarUrl} name={feed.author.username} size="md" />
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-xs font-bold text-[#f7e9d5] group-hover:text-[#97da79] transition-colors leading-snug">
              {feed.content}
            </p>
            <p className="text-[10px] text-neutral-400 mt-1">
              por {feed.author.username}
              {feed.author.handle ? ` (@${feed.author.handle})` : ""}
            </p>
          </div>
        </div>
      </Link>
    );
  }

  return null;
}

export default function HomeCommunityCard({
  lfgList,
  feedList,
  loading,
}: {
  lfgList: CommunityLfgItem[];
  feedList: CommunityFeedItem[];
  loading: boolean;
}) {
  const spotlightLfg = lfgList[0] ?? null;
  const spotlightFeed = !spotlightLfg ? feedList[0] ?? null : null;
  const secondaryLfg = spotlightLfg ? lfgList.slice(1, 2) : [];
  const secondaryFeed = spotlightLfg ? feedList.slice(0, 2) : feedList.slice(1, 3);
  const hasItems = Boolean(spotlightLfg || spotlightFeed);

  return (
    <div className="lg:col-span-4 dl-noise relative rounded-[4px] border border-[#f7e9d5]/12 border-t-2 border-t-[#97da79]/70 bg-[#0d0d0d] p-4 flex flex-col gap-3 shadow-[6px_6px_0_rgba(0,0,0,0.3)] sm:shadow-[12px_12px_0_rgba(0,0,0,0.3)]">
      <HomeCardHeader
        title="Comunidade & Procurar Duo"
        href="/feed"
        dividerClassName="border-[#97da79]/15"
        linkClassName="hover:text-[#97da79] focus-visible:ring-[#97da79]"
      />

      <div className="flex-1 flex flex-col gap-2">
        {loading ? (
          <>
            <div className="h-[92px] rounded-[4px] border border-white/10 bg-[#0a0a0a]" />
            <div className="h-11 rounded-[4px] border border-white/10 bg-black/40" />
            <div className="h-11 rounded-[4px] border border-white/10 bg-black/40" />
          </>
        ) : !hasItems ? (
          <EmptyCommunityState />
        ) : (
          <>
            <SpotlightBlock lfg={spotlightLfg} feed={spotlightFeed} />

            {secondaryLfg.map((post) => (
              <Link
                key={`lfg-${post.id}`}
                href="/lfg"
                className="group flex items-center justify-between gap-2.5 rounded-[4px] border border-white/10 bg-black/40 p-2.5 hover:border-[#97da79]/45 transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <UserAvatar avatarUrl={post.author.avatarUrl} name={post.author.username} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#f7e9d5] group-hover:text-[#97da79] transition-colors">
                      {post.note}
                    </p>
                    <p className="truncate text-[10px] text-neutral-400">
                      {post.region} • {post.rankTier} • por {post.author.username}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-[2px] border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[9px] text-amber-300">
                  {post.mode}
                </span>
              </Link>
            ))}

            {secondaryFeed.map((post) => (
              <Link
                key={`feed-${post.id}`}
                href="/feed"
                className="group flex items-center justify-between gap-2.5 rounded-[4px] border border-white/10 bg-black/40 p-2.5 hover:border-[#97da79]/45 transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <UserAvatar avatarUrl={post.author.avatarUrl} name={post.author.username} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-xs text-[#f7e9d5] group-hover:text-[#97da79] transition-colors">
                      {post.content}
                    </p>
                    <p className="truncate text-[10px] text-neutral-400">
                      Feed • por {post.author.username}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 font-deadlock text-[10px] font-black uppercase text-neutral-400 group-hover:text-[#97da79] shrink-0">
                  <span>Ver</span>
                  <ArrowRightIcon className="h-3 w-3 shrink-0 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </>
        )}
      </div>

      <div className="flex items-center justify-between pt-1 border-t border-white/5 font-deadlock text-[10px] font-black uppercase tracking-wider">
        <Link href="/lfg" className="group/link inline-flex items-center gap-1 text-neutral-400 hover:text-[#97da79] transition-colors">
          <span>Procurar Duo</span>
          <ArrowRightIcon className="h-3 w-3 shrink-0 transition-transform group-hover/link:translate-x-0.5" />
        </Link>
        <Link href="/feed" className="group/link inline-flex items-center gap-1 text-neutral-400 hover:text-[#97da79] transition-colors">
          <span>Abrir Feed</span>
          <ArrowRightIcon className="h-3 w-3 shrink-0 transition-transform group-hover/link:translate-x-0.5" />
        </Link>
      </div>
    </div>
  );
}
