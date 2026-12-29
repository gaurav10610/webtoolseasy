"use client";

import Link from "next/link";
import { ToolComponentProps } from "@/types/component";
import { useToolState } from "@/hooks/useToolState";
import { ToolLayout } from "../common/ToolLayout";
import { MediaStudioApp } from "../studio/MediaStudioApp";

export default function VideoCompressor({
  hostname,
  queryParams,
}: Readonly<ToolComponentProps>) {
  const toolState = useToolState({
    hostname: hostname || "",
    queryParams,
  });

  return (
    <ToolLayout
      snackBar={{
        open: toolState.snackBar.open,
        message: toolState.snackBar.message,
        onClose: toolState.snackBar.close,
      }}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs dark:border-blue-900/50 dark:bg-blue-950/30">
        <span className="font-medium text-blue-900 dark:text-blue-200">
          Powered by the hardware-accelerated WebCodecs Media Studio engine (Discord 19 MB, GitHub 9.5 MB, WhatsApp 15.5 MB, Gmail 18 MB MIME-safe &amp; custom targets).
        </span>
        <Link
          href="/media"
          className="font-bold text-blue-700 hover:underline dark:text-blue-300"
        >
          Browse 30 Specialized Presets &rarr;
        </Link>
      </div>
      <MediaStudioApp defaultTab="compress" />
    </ToolLayout>
  );
}
