"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Share2, Copy, Download, QrCode, Globe, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { togglePoolPublic } from "@/actions/roulette";
import { generateQrMatrix, serializePoolExport } from "@/lib/roulette/pool-share";
import type { PoolItem } from "./pool-manager";

interface PoolShareDialogProps {
  pool: PoolItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPoolsChange: () => void;
}

export function PoolShareDialog({
  pool,
  open,
  onOpenChange,
  onPoolsChange,
}: PoolShareDialogProps) {
  const [isPublic, setIsPublic] = useState(Boolean(pool.isPublic));
  const [shareCode, setShareCode] = useState<string | null>(
    pool.shareCode ?? null
  );
  const [isToggling, setIsToggling] = useState(false);

  const sharePath = shareCode ? `/roulette/share/${shareCode}` : "";
  const shareUrl =
    typeof window !== "undefined" && sharePath
      ? `${window.location.origin}${sharePath}`
      : sharePath;

  const qrMatrix = shareUrl ? generateQrMatrix(shareUrl) : null;

  async function handleTogglePublic() {
    setIsToggling(true);
    const nextPublic = !isPublic;
    const res = await togglePoolPublic({
      poolId: pool.id,
      isPublic: nextPublic,
    });
    setIsToggling(false);

    if (!res.success) {
      toast.error(res.error || "Failed to update sharing settings");
      return;
    }

    setIsPublic(res.data.isPublic);
    setShareCode(res.data.shareCode);
    toast.success(
      res.data.isPublic ? "Pool is now public" : "Pool is now private"
    );
    onPoolsChange();
  }

  async function handleCopyUrl() {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    toast.success("Share link copied to clipboard");
  }

  function getExportJson() {
    return serializePoolExport({
      name: pool.name,
      recipes: pool.recipes.map((r) => ({
        recipeId: r.recipeId,
        weight: r.weight,
        title: r.recipe.title,
      })),
    });
  }

  async function handleCopyJson() {
    await navigator.clipboard.writeText(getExportJson());
    toast.success("Pool JSON copied to clipboard");
  }

  function handleDownloadJson() {
    const json = getExportJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${pool.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "pool"}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Pool JSON downloaded");
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="h-4 w-4" />
            Share &amp; Export &ldquo;{pool.name}&rdquo;
          </DialogTitle>
          <DialogDescription>
            Share a public read-only link or export this pool as JSON.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div className="flex items-center gap-2.5">
              {isPublic ? (
                <Globe className="h-4 w-4 text-emerald-600" />
              ) : (
                <Lock className="h-4 w-4 text-muted-foreground" />
              )}
              <div>
                <p className="text-sm font-medium">
                  {isPublic ? "Publicly Shared" : "Private Pool"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {isPublic
                    ? "Anyone with the link can view and clone"
                    : "Only you can see this pool"}
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant={isPublic ? "outline" : "default"}
              size="sm"
              disabled={isToggling}
              onClick={handleTogglePublic}
            >
              {isToggling ? "Saving..." : isPublic ? "Make Private" : "Make Public"}
            </Button>
          </div>

          {isPublic && shareCode && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Input readOnly value={shareUrl} className="text-xs" />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleCopyUrl}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>

              {qrMatrix && (
                <div className="flex flex-col items-center gap-2 rounded-lg border bg-white p-4">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-neutral-600">
                    <QrCode className="h-3.5 w-3.5" />
                    Scan to open shared pool
                  </div>
                  <svg
                    width={147}
                    height={147}
                    viewBox={`0 0 ${qrMatrix.length} ${qrMatrix.length}`}
                    shapeRendering="crispEdges"
                    aria-label="Share URL QR Code"
                  >
                    <rect
                      width={qrMatrix.length}
                      height={qrMatrix.length}
                      fill="#ffffff"
                    />
                    {qrMatrix.map((row, r) =>
                      row.map((cell, c) =>
                        cell ? (
                          <rect
                            key={`${r}-${c}`}
                            x={c}
                            y={r}
                            width={1}
                            height={1}
                            fill="#111827"
                          />
                        ) : null
                      )
                    )}
                  </svg>
                </div>
              )}
            </div>
          )}

          <div className="space-y-2 border-t pt-4">
            <p className="text-sm font-medium">Export Pool as JSON</p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={handleCopyJson}
              >
                <Copy className="mr-1.5 h-3.5 w-3.5" />
                Copy JSON
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={handleDownloadJson}
              >
                <Download className="mr-1.5 h-3.5 w-3.5" />
                Download JSON
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
