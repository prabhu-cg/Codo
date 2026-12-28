"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { GeneratedFile } from "./adapters/types";

/** Shows generated source as text. It is never executed here. */
export function CodeViewer({ files }: { files: GeneratedFile[] }) {
  return (
    <Tabs defaultValue={files[0].path}>
      <TabsList>
        {files.map((file) => (
          <TabsTrigger key={file.path} value={file.path}>
            {file.path}
          </TabsTrigger>
        ))}
      </TabsList>
      {files.map((file) => (
        <TabsContent key={file.path} value={file.path}>
          <div className="bg-card rounded-card overflow-hidden border">
            <div className="bg-surface flex justify-end border-b px-3 py-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  navigator.clipboard.writeText(file.content).then(
                    () => toast.success(`Copied ${file.path}`),
                    () =>
                      toast.error("Couldn't copy. Select the text instead."),
                  )
                }
              >
                Copy
              </Button>
            </div>
            <pre
              tabIndex={0}
              aria-label={file.path}
              className="text-foreground max-h-[32rem] overflow-auto p-4 font-mono text-xs leading-relaxed"
            >
              {file.content}
            </pre>
          </div>
        </TabsContent>
      ))}
    </Tabs>
  );
}
