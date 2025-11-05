import { useState, useRef } from "react";
import { File, Folder, FolderOpen, Plus, Trash2, Edit2, Upload, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";

export interface FileNode {
  id: string;
  name: string;
  type: "file" | "folder";
  content?: string;
  children?: FileNode[];
}

interface FileTreeProps {
  files: FileNode[];
  onSelectFile: (file: FileNode) => void;
  onCreateFile: (parentId: string | null, type: "file" | "folder") => void;
  onDeleteFile: (id: string) => void;
  onRenameFile: (id: string, newName: string) => void;
  selectedFileId?: string;
  onImportFiles?: (data: FileNode[]) => void;
  onAddFiles?: (nodes: FileNode[]) => void;
  onMoveNode?: (id: string, targetFolderId: string | null) => void;
}

const FileTreeItem = ({ 
  node, 
  onSelectFile, 
  onDelete, 
  onRename,
  isSelected,
  onCreateFile,
  onMoveNode
}: { 
  node: FileNode; 
  onSelectFile: (file: FileNode) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, newName: string) => void;
  isSelected: boolean;
  onCreateFile: (parentId: string | null, type: "file" | "folder") => void;
  onMoveNode?: (id: string, targetFolderId: string | null) => void;
}) => {
  const [isOpen, setIsOpen] = useState(true);
  const [isRenaming, setIsRenaming] = useState(false);
  const [newName, setNewName] = useState(node.name);

  const handleRename = () => {
    if (newName && newName !== node.name) {
      onRename(node.id, newName);
    }
    setIsRenaming(false);
  };

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>) => {
    e.stopPropagation();
    try {
      e.dataTransfer.setData("application/x-file-node-id", node.id);
      e.dataTransfer.effectAllowed = "move";
    } catch {}
  };

  const handleDragOverItem = (e: React.DragEvent<HTMLDivElement>) => {
    if (node.type !== "folder") return;
    e.preventDefault();
    e.stopPropagation();
    try {
      e.dataTransfer.dropEffect = "move";
    } catch {}
  };

  const handleDropOnItem = (e: React.DragEvent<HTMLDivElement>) => {
    if (node.type !== "folder") return;
    e.preventDefault();
    e.stopPropagation();
    const draggedId = e.dataTransfer.getData("application/x-file-node-id");
    if (draggedId) {
      if (draggedId !== node.id) {
        onMoveNode?.(draggedId, node.id);
      }
      return;
    }
  };

  return (
    <div className="select-none">
      <div 
        className={`flex items-center gap-2 px-2 py-1 hover:bg-secondary/50 cursor-pointer group ${
          isSelected ? "bg-accent/20" : ""
        }`}
        draggable
        onDragStart={handleDragStart}
        onDragOver={handleDragOverItem}
        onDrop={handleDropOnItem}
        onClick={() => {
          if (node.type === "folder") {
            setIsOpen(!isOpen);
          } else {
            onSelectFile(node);
          }
        }}
      >
        {node.type === "folder" ? (
          isOpen ? <FolderOpen className="w-4 h-4 text-primary" /> : <Folder className="w-4 h-4 text-primary" />
        ) : (
          <File className="w-4 h-4 text-muted-foreground" />
        )}
        
        {isRenaming ? (
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onBlur={handleRename}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleRename();
              if (e.key === "Escape") setIsRenaming(false);
            }}
            className="h-6 text-sm"
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className="flex-1 text-sm truncate">{node.name}</span>
        )}
        
        <div className="opacity-0 group-hover:opacity-100 flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={(e) => {
              e.stopPropagation();
              setIsRenaming(true);
            }}
          >
            <Edit2 className="w-3 h-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(node.id);
            }}
          >
            <Trash2 className="w-3 h-3" />
          </Button>
        </div>
      </div>
      
      {node.type === "folder" && isOpen && node.children && (
        <div className="ml-4">
          {node.children.map((child) => (
            <FileTreeItem
            key={child.id}
            node={child}
            onSelectFile={onSelectFile}
            onDelete={onDelete}
            onRename={onRename}
            isSelected={isSelected}
            onCreateFile={onCreateFile}
            onMoveNode={onMoveNode}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const FileTree = ({ 
  files, 
  onSelectFile, 
  onCreateFile, 
  onDeleteFile, 
  onRenameFile,
  selectedFileId,
  onImportFiles,
  onAddFiles,
  onMoveNode
}: FileTreeProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const filesUploadInputRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    try {
      const json = JSON.stringify(files, null, 2);
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "project.json";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error("Export failed:", e);
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFilesUploadClick = () => {
    filesUploadInputRef.current?.click();
  };

  const handleImportChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (Array.isArray(data)) {
        onImportFiles?.(data as FileNode[]);
      } else if (data && Array.isArray(data.files)) {
        onImportFiles?.(data.files as FileNode[]);
      } else {
        console.warn("Invalid import format; expected an array of FileNode");
      }
    } catch (err) {
      console.error("Import failed:", err);
    } finally {
      e.target.value = ""; // reset input
    }
  };

  const genId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const readAllEntries = (reader: any): Promise<any[]> => {
    return new Promise((resolve, reject) => {
      const entries: any[] = [];
      const read = () => {
        reader.readEntries(
          (results: any[]) => {
            if (!results || results.length === 0) {
              resolve(entries);
            } else {
              entries.push(...results);
              read();
            }
          },
          (err: any) => reject(err)
        );
      };
      read();
    });
  };

  const entryToNode = async (entry: any): Promise<FileNode> => {
    if (entry.isFile) {
      const file: File = await new Promise((resolve) => entry.file(resolve));
      let content = "";
      try {
        content = await file.text();
      } catch (e) {
        content = "";
      }
      return {
        id: genId(),
        name: file.name,
        type: "file",
        content,
      };
    }
    if (entry.isDirectory) {
      const reader = entry.createReader();
      const childEntries = await readAllEntries(reader);
      const children = await Promise.all(childEntries.map((child: any) => entryToNode(child)));
      return {
        id: genId(),
        name: entry.name,
        type: "folder",
        children,
      };
    }
    // Fallback unknown
    return {
      id: genId(),
      name: entry.name || "unknown",
      type: "file",
      content: "",
    };
  };

  const buildTreeFromFolderSelection = async (fileList: FileList): Promise<FileNode[]> => {
    const genId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const root: FileNode[] = [];
    const dirMap = new Map<string, FileNode>();

    for (const f of Array.from(fileList)) {
      const rel = (f as any).webkitRelativePath || f.name;
      const parts = rel.split("/");
      const fileName = parts.pop() as string;

      let currentChildren = root;
      let currentPath = "";

      for (const dir of parts) {
        currentPath = currentPath ? `${currentPath}/${dir}` : dir;
        let folderNode = dirMap.get(currentPath);
        if (!folderNode) {
          folderNode = { id: genId(), name: dir, type: "folder", children: [] };
          dirMap.set(currentPath, folderNode);
          currentChildren.push(folderNode);
        }
        currentChildren = folderNode.children as FileNode[];
      }

      let content = "";
      try {
        content = await f.text();
      } catch {}
      currentChildren.push({ id: genId(), name: fileName, type: "file", content });
    }

    return root;
  };

  const handleFolderInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = e.target.files;
    if (!list || list.length === 0) return;
    try {
      const nodes = await buildTreeFromFolderSelection(list);
      onAddFiles?.(nodes);
    } catch (err) {
      console.error("Folder upload failed:", err);
    } finally {
      e.target.value = "";
    }
  };

  const handleFilesUploadChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = e.target.files;
    if (!list || list.length === 0) return;
    try {
      const nodes: FileNode[] = [];
      for (const f of Array.from(list)) {
        let content = "";
        try {
          content = await f.text();
        } catch {}
        nodes.push({ id: genId(), name: f.name, type: "file", content });
      }
      if (nodes.length > 0) onAddFiles?.(nodes);
    } catch (err) {
      console.error("Files upload failed:", err);
    } finally {
      e.target.value = "";
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.dataTransfer.dropEffect = "copy";
    } catch {}
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const dt = e.dataTransfer;
    const items = dt.items ? Array.from(dt.items) : [];

    // Handle internal move to root first
    const internalId = dt.getData("application/x-file-node-id");
    if (internalId) {
      onMoveNode?.(internalId, null);
      return;
    }

    const nodes: FileNode[] = [];

    if (items.length > 0) {
      for (const item of items) {
        if (item.kind === "file") {
          const entry: any = (item as any).webkitGetAsEntry ? (item as any).webkitGetAsEntry() : null;
          if (entry) {
            try {
              const node = await entryToNode(entry);
              nodes.push(node);
            } catch (err) {
              console.error("Failed to read dropped entry:", err);
            }
          } else {
            const file = item.getAsFile();
            if (file) {
              let content = "";
              try {
                content = await file.text();
              } catch {}
              nodes.push({ id: genId(), name: file.name, type: "file", content });
            }
          }
        }
      }
    } else {
      // Fallback: use files list
      const filesList = Array.from(dt.files || []);
      for (const file of filesList) {
        let content = "";
        try {
          content = await file.text();
        } catch {}
        nodes.push({ id: genId(), name: file.name, type: "file", content });
      }
    }

    if (nodes.length > 0) {
      onAddFiles?.(nodes);
    }
  };

  return (
    <div className="h-full flex flex-col bg-[hsl(var(--sidebar-bg))]">
      <div className="flex items-center justify-between p-3 border-b border-border bg-secondary/30">
        <h2 className="text-sm font-semibold">FILES</h2>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => onCreateFile(null, "file")}
            title="New File"
          >
            <File className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => onCreateFile(null, "folder")}
            title="New Folder"
          >
            <Folder className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={handleImportClick}
            title="Import Project"
          >
            <Upload className="w-4 h-4" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                title="Upload"
              >
                <Upload className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleFilesUploadClick}>Upload Files</DropdownMenuItem>
              <DropdownMenuItem onClick={() => folderInputRef.current?.click()}>Upload Folder</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={handleExport}
            title="Export Project"
          >
            <Download className="w-4 h-4" />
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={handleImportChange}
          />
          <input
            ref={filesUploadInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={handleFilesUploadChange}
          />
          <input
            ref={folderInputRef}
            type="file"
            multiple
            // non-standard attribute supported by Chromium-based browsers
            webkitdirectory=""
            className="hidden"
            onChange={handleFolderInputChange}
          />
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-2" onDragOver={handleDragOver} onDrop={handleDrop}>
        {files.map((file) => (
          <FileTreeItem
            key={file.id}
            node={file}
            onSelectFile={onSelectFile}
            onDelete={onDeleteFile}
            onRename={onRenameFile}
            isSelected={selectedFileId === file.id}
            onCreateFile={onCreateFile}
            onMoveNode={onMoveNode}
          />
        ))}
      </div>
    </div>
  );
};
