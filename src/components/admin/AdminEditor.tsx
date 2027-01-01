"use client";

import dynamic from "next/dynamic";

/** Browser only: the editor starts from the world this browser has saved. */
export const AdminEditor = dynamic(
  () => import("@/components/admin/AdminShell").then((m) => m.AdminShell),
  {
    ssr: false,
    loading: () => (
      <div className="grid min-h-dvh place-items-center bg-bg text-[13px] text-dim">
        Opening the control room…
      </div>
    ),
  },
);
