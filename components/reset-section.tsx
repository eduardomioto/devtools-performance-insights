"use client";

import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ResetSectionProps {
  requestCount: number;
  onReset: () => void;
}

export function ResetSection({ requestCount, onReset }: ResetSectionProps) {
  return (
    <div className="flex flex-col items-start justify-between gap-4 border-t pt-6 sm:flex-row sm:items-center">
      <p className="num text-xs text-muted-foreground">Analysis complete · {requestCount} requests processed</p>
      <Button variant="secondary" onClick={onReset} className="h-9 rounded-[10px] border">
        <Upload className="mr-2 h-4 w-4" strokeWidth={1.5} />
        Analyze new profile
      </Button>
    </div>
  );
}
