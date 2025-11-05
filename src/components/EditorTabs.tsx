import { X, File } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileNode } from "./FileTree";

interface EditorTabsProps {
  openFiles: FileNode[];
  activeFileId: string | null;
  onSelectFile: (fileId: string) => void;
  onCloseFile: (fileId: string) => void;
}

export const EditorTabs = ({ 
  openFiles, 
  activeFileId, 
  onSelectFile, 
  onCloseFile 
}: EditorTabsProps) => {
  if (openFiles.length === 0) {
    return null;
  }

  return (
    <div className="flex items-center gap-0.5 bg-[hsl(var(--tab-inactive))] border-b border-border overflow-x-auto">
      {openFiles.map((file) => (
        <div
          key={file.id}
          className={`flex items-center gap-2 px-3 py-2 cursor-pointer group border-r border-border min-w-max ${
            file.id === activeFileId
              ? "bg-[hsl(var(--tab-active))]"
              : "bg-[hsl(var(--tab-inactive))] hover:bg-[hsl(var(--tab-active))]/50"
          }`}
          onClick={() => onSelectFile(file.id)}
        >
          <File className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="text-sm">{file.name}</span>
          <Button
            variant="ghost"
            size="icon"
            className="h-4 w-4 p-0 opacity-0 group-hover:opacity-100"
            onClick={(e) => {
              e.stopPropagation();
              onCloseFile(file.id);
            }}
          >
            <X className="w-3 h-3" />
          </Button>
        </div>
      ))}
    </div>
  );
};
