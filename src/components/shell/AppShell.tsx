"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { CharacterModal } from "@/components/characters/CharacterModal";
import { ClashModal } from "@/components/clash/ClashModal";
import { SiteFooter } from "@/components/shell/SiteFooter";
import { TopNav } from "@/components/shell/TopNav";
import { MusicProvider } from "@/context/MusicContext";
import { TalkProvider } from "@/context/TalkContext";
import { useWorld } from "@/context/WorldContext";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<ShellFallback>{children}</ShellFallback>}>
      <MusicProvider>
        <TalkProvider>
          <AppShellInner>{children}</AppShellInner>
        </TalkProvider>
      </MusicProvider>
    </Suspense>
  );
}

function ShellFallback({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-full min-h-screen flex-col bg-bg">
      <main className="min-h-0 flex-1">{children}</main>
    </div>
  );
}

function AppShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { world } = useWorld();
  const isAdmin = pathname?.startsWith("/admin");
  const isWalk = pathname?.startsWith("/building/walk");
  // The villa is a full-window stage; every other page scrolls under the bar
  const isStage = pathname?.startsWith("/villa");
  const isImmersive = isWalk;

  if (isAdmin) {
    return <>{children}</>;
  }

  if (isWalk) {
    return (
      <>
        {children}
        <CharacterModal />
        <ClashModal />
      </>
    );
  }

  return (
    <div className="flex h-full min-h-screen flex-col">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <TopNav overlay={!isStage} />
      <main
        id="main-content"
        className={isStage ? "min-h-0 flex-1" : "home-main flex-[1_0_auto]"}
        style={
          isImmersive
            ? { height: "calc(100% - var(--top))" }
            : { minHeight: "calc(100% - var(--top))" }
        }
      >
        {children}
      </main>
      {!isImmersive ? (
        <SiteFooter
          siteName={world.site.siteName}
          disclaimer={world.site.mockBadge}
        />
      ) : null}
      <CharacterModal />
      <ClashModal />
    </div>
  );
}
