import { useState, useEffect } from "react";
import { FileTree, FileNode } from "@/components/FileTree";
import { CodeEditor } from "@/components/CodeEditor";
import { Console, ConsoleMessage } from "@/components/Console";
import { Terminal } from "@/components/Terminal";
import { Preview } from "@/components/Preview";
import { EditorTabs } from "@/components/EditorTabs";
import { DockableWindow } from "@/components/DockableWindow";
import { Button } from "@/components/ui/button";
import { Play, Code2, LayoutDashboard, Eye } from "lucide-react";
import { Mosaic, MosaicWindow, MosaicNode } from "react-mosaic-component";
import "react-mosaic-component/react-mosaic-component.css";
import "@/styles/mosaic-custom.css";
import { toast } from "sonner";

export type ViewId = "files" | "editor" | "console" | "terminal" | "preview";

const ELEMENT_MAP: Record<ViewId, string> = {
  files: "File Explorer",
  editor: "Code Editor",
  console: "Console",
  terminal: "Terminal",
  preview: "Live Preview",
};

const Index = () => {
  const [files, setFiles] = useState<FileNode[]>([
    {
      id: "1",
      name: "index.html",
      type: "file",
      content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>My Web Project</title>
</head>
<body>
  <h1>Hello, CodePlatform!</h1>
  <p>Start coding your amazing project here.</p>
</body>
</html>`,
    },
    {
      id: "2",
      name: "style.css",
      type: "file",
      content: `body {
  font-family: Arial, sans-serif;
  margin: 0;
  padding: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  min-height: 100vh;
}

h1 {
  font-size: 2.5rem;
  margin-bottom: 1rem;
}`,
    },
    {
      id: "3",
      name: "script.js",
      type: "file",
      content: `console.log('Welcome to CodePlatform!');

// Your JavaScript code here
document.addEventListener('DOMContentLoaded', () => {
  console.log('Page loaded successfully!');
});`,
    },
  ]);

  const [openFiles, setOpenFiles] = useState<FileNode[]>([]);
  const [activeFile, setActiveFile] = useState<FileNode | null>(null);
  const [consoleMessages, setConsoleMessages] = useState<ConsoleMessage[]>([]);
  const [previewContent, setPreviewContent] = useState({ html: "", css: "", javascript: "" });
  const [autoPreview, setAutoPreview] = useState(true);
  const [cwd, setCwd] = useState<string>("/");
  
  const [mosaicLayout, setMosaicLayout] = useState<MosaicNode<ViewId> | null>({
    direction: "row",
    first: "files",
    second: {
      direction: "row",
      first: {
        direction: "column",
        first: "editor",
        second: {
          direction: "row",
          first: "console",
          second: "terminal",
          splitPercentage: 50,
        },
        splitPercentage: 60,
      },
      second: "preview",
      splitPercentage: 65,
    },
    splitPercentage: 15,
  });

  useEffect(() => {
    const htmlFile = files.find((f) => f.name.endsWith(".html"));
    const cssFile = files.find((f) => f.name.endsWith(".css"));
    const jsFile = files.find((f) => f.name.endsWith(".js"));

    setPreviewContent({
      html: htmlFile?.content || "",
      css: cssFile?.content || "",
      javascript: jsFile?.content || "",
    });
  }, []);

  useEffect(() => {
    if (autoPreview) {
      const htmlFile = files.find((f) => f.name.endsWith(".html"));
      const cssFile = files.find((f) => f.name.endsWith(".css"));
      const jsFile = files.find((f) => f.name.endsWith(".js"));

      setPreviewContent({
        html: htmlFile?.content || "",
        css: cssFile?.content || "",
        javascript: jsFile?.content || "",
      });
    }
  }, [files, autoPreview]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type?.startsWith("console-")) {
        const messageType = event.data.type.replace("console-", "") as ConsoleMessage["type"];
        addConsoleMessage(messageType, event.data.message);
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  const addConsoleMessage = (type: ConsoleMessage["type"], message: string) => {
    const newMessage: ConsoleMessage = {
      id: Date.now().toString(),
      type,
      message,
      timestamp: new Date(),
    };
    setConsoleMessages((prev) => [...prev, newMessage]);
  };

  const findFileById = (id: string, fileList: FileNode[] = files): FileNode | null => {
    for (const file of fileList) {
      if (file.id === id) return file;
      if (file.children) {
        const found = findFileById(id, file.children);
        if (found) return found;
      }
    }
    return null;
  };

  const updateFileContent = (id: string, content: string, fileList: FileNode[] = files): FileNode[] => {
    return fileList.map((file) => {
      if (file.id === id) {
        return { ...file, content };
      }
      if (file.children) {
        return { ...file, children: updateFileContent(id, content, file.children) };
      }
      return file;
    });
  };

  const handleSelectFile = (file: FileNode) => {
    if (file.type === "folder") return;
    
    setActiveFile(file);
    if (!openFiles.find((f) => f.id === file.id)) {
      setOpenFiles((prev) => [...prev, file]);
    }
  };

  const handleCloseFile = (fileId: string) => {
    const newOpenFiles = openFiles.filter((f) => f.id !== fileId);
    setOpenFiles(newOpenFiles);
    
    if (activeFile?.id === fileId) {
      setActiveFile(newOpenFiles.length > 0 ? newOpenFiles[0] : null);
    }
  };

  const handleContentChange = (content: string) => {
    if (!activeFile) return;
    
    const updatedFiles = updateFileContent(activeFile.id, content);
    setFiles(updatedFiles);
    
    const updatedFile = findFileById(activeFile.id, updatedFiles);
    if (updatedFile) {
      setActiveFile(updatedFile);
      setOpenFiles((prev) =>
        prev.map((f) => (f.id === updatedFile.id ? updatedFile : f))
      );
    }
  };

  const handleCreateFile = (parentId: string | null, type: "file" | "folder") => {
    const newFile: FileNode = {
      id: Date.now().toString(),
      name: type === "file" ? "newfile.txt" : "newfolder",
      type,
      content: type === "file" ? "" : undefined,
      children: type === "folder" ? [] : undefined,
    };

    if (parentId === null) {
      setFiles((prev) => [...prev, newFile]);
    }
    toast.success(`${type === "file" ? "File" : "Folder"} created successfully`);
  };

  const handleDeleteFile = (id: string) => {
    const deleteFromTree = (fileList: FileNode[]): FileNode[] => {
      return fileList.filter((file) => {
        if (file.id === id) return false;
        if (file.children) {
          file.children = deleteFromTree(file.children);
        }
        return true;
      });
    };

    setFiles((prev) => deleteFromTree(prev));
    setOpenFiles((prev) => prev.filter((f) => f.id !== id));
    if (activeFile?.id === id) {
      setActiveFile(null);
    }
    toast.success("Deleted successfully");
  };

  const handleRenameFile = (id: string, newName: string) => {
    const renameInTree = (fileList: FileNode[]): FileNode[] => {
      return fileList.map((file) => {
        if (file.id === id) {
          return { ...file, name: newName };
        }
        if (file.children) {
          return { ...file, children: renameInTree(file.children) };
        }
        return file;
      });
    };

    setFiles((prev) => renameInTree(prev));
    if (activeFile?.id === id) {
      setActiveFile({ ...activeFile, name: newName });
    }
  };

  const handleImportFiles = (data: FileNode[]) => {
    try {
      setFiles(data);
      setOpenFiles([]);
      setActiveFile(null);
      toast.success("Project imported successfully");
    } catch (e) {
      toast.error("Import failed");
      console.error(e);
    }
  };

  const handleAddFiles = (nodes: FileNode[]) => {
    try {
      setFiles((prev) => [...prev, ...nodes]);
      toast.success("Files/folders added");
    } catch (e) {
      toast.error("Add failed");
      console.error(e);
    }
  };

  const handleRunCode = () => {
    const htmlFile = files.find((f) => f.name.endsWith(".html"));
    const cssFile = files.find((f) => f.name.endsWith(".css"));
    const jsFile = files.find((f) => f.name.endsWith(".js"));

    setPreviewContent({
      html: htmlFile?.content || "",
      css: cssFile?.content || "",
      javascript: jsFile?.content || "",
    });

    addConsoleMessage("info", "Code executed successfully");
    toast.success("Code executed!");
  };

  const resetLayout = () => {
    setMosaicLayout({
      direction: "row",
      first: "files",
      second: {
        direction: "row",
        first: {
          direction: "column",
          first: "editor",
          second: {
            direction: "row",
            first: "console",
            second: "terminal",
            splitPercentage: 50,
          },
          splitPercentage: 60,
        },
        second: "preview",
        splitPercentage: 65,
      },
      splitPercentage: 15,
    });
    toast.success("Layout reset to default");
  };

  // -------- File move helpers --------
  const containsId = (node: FileNode, searchId: string): boolean => {
    if (node.id === searchId) return true;
    if (node.children) {
      return node.children.some((child) => containsId(child, searchId));
    }
    return false;
  };

  const removeNodeById = (id: string, list: FileNode[]): { newList: FileNode[]; removed: FileNode | null } => {
    let removed: FileNode | null = null;
    const newList = list
      .map((n) => {
        if (n.id === id) {
          removed = n;
          return null;
        }
        if (n.children) {
          const res = removeNodeById(id, n.children);
          if (res.removed) removed = res.removed;
          return { ...n, children: res.newList };
        }
        return n;
      })
      .filter(Boolean) as FileNode[];
    return { newList, removed };
  };

  const addNodeToFolder = (targetId: string, node: FileNode, list: FileNode[]): FileNode[] => {
    return list.map((n) => {
      if (n.id === targetId && n.type === "folder") {
        const children = n.children ? [...n.children, node] : [node];
        return { ...n, children };
      }
      if (n.children) {
        return { ...n, children: addNodeToFolder(targetId, node, n.children) };
      }
      return n;
    });
  };

  const handleMoveNode = (id: string, targetFolderId: string | null) => {
    const source = findFileById(id);
    if (!source) return;
    if (targetFolderId) {
      const target = findFileById(targetFolderId);
      if (!target || target.type !== "folder") return;
      // prevent moving into its own descendant
      if (containsId(source, targetFolderId)) {
        toast.error("Cannot move a folder into its descendant");
        return;
      }
    }

    const { newList, removed } = removeNodeById(id, files);
    if (!removed) return;

    let updated = newList;
    if (targetFolderId) {
      updated = addNodeToFolder(targetFolderId, removed, updated);
    } else {
      updated = [...updated, removed];
    }
    setFiles(updated);
    toast.success("Moved successfully");
  };

  // -------- Terminal helpers --------
  const normalizePath = (base: string, p: string): string => {
    const isAbs = p.startsWith("/");
    const full = (isAbs ? p : base.replace(/\/$/, "") + "/" + p).split("/");
    const stack: string[] = [];
    for (const seg of full) {
      if (!seg || seg === ".") continue;
      if (seg === "..") stack.pop();
      else stack.push(seg);
    }
    return "/" + stack.join("/");
  };

  const getDirByPath = (path: string): FileNode[] | null => {
    if (path === "/") return files;
    const parts = path.split("/").filter(Boolean);
    let current: FileNode[] = files;
    for (const seg of parts) {
      const next = current.find((n) => n.name === seg && n.type === "folder");
      if (!next || !next.children) return null;
      current = next.children;
    }
    return current;
  };

  const findInDir = (path: string, name: string): FileNode | null => {
    const dir = getDirByPath(path);
    if (!dir) return null;
    return dir.find((n) => n.name === name) || null;
  };

  const handleTerminalCommand = (command: string): { output: string; cwd?: string; clear?: boolean } => {
    const raw = command.trim();
    if (!raw) return { output: "" };
    const parts = raw.split(/\s+/);
    const cmd = parts[0].toLowerCase();

    // echo with redirection: echo text > file
    const echoMatch = raw.match(/^echo\s+(.+?)\s*>\s*(.+)$/i);
    if (echoMatch && cmd === "echo") {
      const text = echoMatch[1];
      const fileName = echoMatch[2];
      const targetPath = cwd;
      const existing = findInDir(targetPath, fileName);
      if (existing) {
        if (existing.type === "file") {
          setFiles((prev) => updateFileContent(existing.id, text, prev));
          return { output: `Wrote to ${fileName}` };
        }
        return { output: `${fileName} is a directory` };
      } else {
        // create new file in cwd
        const newNode: FileNode = { id: Date.now().toString(), name: fileName, type: "file", content: text };
        const addInPath = (list: FileNode[], path: string[]): FileNode[] => {
          if (path.length === 0) return [...list, newNode];
          const [seg, ...rest] = path;
          return list.map((n) => {
            if (n.name === seg && n.type === "folder") {
              const children = n.children ? addInPath(n.children, rest) : rest.length === 0 ? [newNode] : [];
              return { ...n, children };
            }
            return n;
          });
        };
        const partsPath = cwd.split("/").filter(Boolean);
        setFiles((prev) => addInPath(prev, partsPath));
        return { output: `Created ${fileName}` };
      }
    }

    switch (cmd) {
      case "help":
        return {
          output:
            "Commands: pwd, ls [path], cd <path>, cat <file>, touch <file>, mkdir <dir>, rm <name>, echo <text> > <file>, npm install (simulated), clear",
        };
      case "clear":
        return { output: "", clear: true };
      case "pwd":
        return { output: cwd };
      case "cd": {
        const target = parts[1] || "/";
        const newPath = normalizePath(cwd, target);
        const dir = getDirByPath(newPath);
        if (!dir) return { output: `No such directory: ${target}` };
        setCwd(newPath);
        return { output: newPath, cwd: newPath };
      }
      case "ls": {
        const target = parts[1] ? normalizePath(cwd, parts[1]) : cwd;
        const dir = getDirByPath(target);
        if (!dir) return { output: `No such directory: ${target}` };
        return { output: dir.map((n) => (n.type === "folder" ? n.name + "/" : n.name)).join("  ") };
      }
      case "cat": {
        const name = parts[1];
        if (!name) return { output: "Usage: cat <file>" };
        const file = findInDir(cwd, name);
        if (!file) return { output: `File not found: ${name}` };
        if (file.type !== "file") return { output: `${name} is a directory` };
        return { output: file.content || "" };
      }
      case "touch": {
        const name = parts[1];
        if (!name) return { output: "Usage: touch <file>" };
        const exists = findInDir(cwd, name);
        if (exists) return { output: `Already exists: ${name}` };
        const newNode: FileNode = { id: Date.now().toString(), name, type: "file", content: "" };
        const addInPath = (list: FileNode[], path: string[]): FileNode[] => {
          if (path.length === 0) return [...list, newNode];
          const [seg, ...rest] = path;
          return list.map((n) => {
            if (n.name === seg && n.type === "folder") {
              const children = n.children ? addInPath(n.children, rest) : rest.length === 0 ? [newNode] : [];
              return { ...n, children };
            }
            return n;
          });
        };
        const partsPath = cwd.split("/").filter(Boolean);
        setFiles((prev) => addInPath(prev, partsPath));
        return { output: `Created ${name}` };
      }
      case "mkdir": {
        const name = parts[1];
        if (!name) return { output: "Usage: mkdir <dir>" };
        const exists = findInDir(cwd, name);
        if (exists) return { output: `Already exists: ${name}` };
        const newNode: FileNode = { id: Date.now().toString(), name, type: "folder", children: [] };
        const addInPath = (list: FileNode[], path: string[]): FileNode[] => {
          if (path.length === 0) return [...list, newNode];
          const [seg, ...rest] = path;
          return list.map((n) => {
            if (n.name === seg && n.type === "folder") {
              const children = n.children ? addInPath(n.children, rest) : rest.length === 0 ? [newNode] : [];
              return { ...n, children };
            }
            return n;
          });
        };
        const partsPath = cwd.split("/").filter(Boolean);
        setFiles((prev) => addInPath(prev, partsPath));
        return { output: `Created directory ${name}` };
      }
      case "rm": {
        const name = parts[1];
        if (!name) return { output: "Usage: rm <name>" };
        const target = findInDir(cwd, name);
        if (!target) return { output: `Not found: ${name}` };
        const { newList } = removeNodeById(target.id, files);
        setFiles(newList);
        return { output: `Removed ${name}` };
      }
      case "npm": {
        if (parts[1] === "install") {
          return { output: "Simulated: npm install completed." };
        }
        return { output: `Unsupported npm command in browser: ${parts.slice(1).join(" ")}` };
      }
      case "date":
        return { output: new Date().toString() };
      default:
        return { output: `Command not found: ${cmd}. Type 'help' for commands.` };
    }
  };

  const renderTile = (id: ViewId) => {
    switch (id) {
      case "files":
        return (
          <FileTree
            files={files}
            onSelectFile={handleSelectFile}
            onCreateFile={handleCreateFile}
            onDeleteFile={handleDeleteFile}
            onRenameFile={handleRenameFile}
            selectedFileId={activeFile?.id}
            onImportFiles={handleImportFiles}
            onAddFiles={handleAddFiles}
            onMoveNode={handleMoveNode}
          />
        );
      case "editor":
        return (
          <div className="h-full flex flex-col">
            <EditorTabs
              openFiles={openFiles}
              activeFileId={activeFile?.id || null}
              onSelectFile={(id) => {
                const file = findFileById(id);
                if (file) handleSelectFile(file);
              }}
              onCloseFile={handleCloseFile}
            />
            <div className="flex-1">
              <CodeEditor
                file={activeFile}
                onContentChange={handleContentChange}
              />
            </div>
          </div>
        );
      case "console":
        return <Console messages={consoleMessages} onClear={() => setConsoleMessages([])} />;
      case "terminal":
        return <Terminal onCommand={handleTerminalCommand} cwd={cwd} />;
      case "preview":
        return (
          <Preview
            html={previewContent.html}
            css={previewContent.css}
            javascript={previewContent.javascript}
          />
        );
      default:
        return <div>Unknown panel</div>;
    }
  };

  return (
    <div className="h-screen flex flex-col bg-background">
      <header className="h-12 bg-card border-b border-border flex items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <Code2 className="w-6 h-6 text-primary" />
          <h1 className="text-lg font-bold">CodePlatform</h1>
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            variant={autoPreview ? "default" : "outline"}
            onClick={() => setAutoPreview(!autoPreview)}
            className="gap-2"
            size="sm"
          >
            <Eye className="w-4 h-4" />
            {autoPreview ? "Auto Preview" : "Manual Preview"}
          </Button>
          <Button variant="outline" onClick={resetLayout} className="gap-2" size="sm">
            <LayoutDashboard className="w-4 h-4" />
            Reset Layout
          </Button>
          <Button onClick={handleRunCode} className="gap-2" disabled={autoPreview}>
            <Play className="w-4 h-4" />
            Run Code
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-hidden">
        <Mosaic<ViewId>
          renderTile={(id, path) => (
            <MosaicWindow<ViewId>
              path={path}
              title={ELEMENT_MAP[id]}
              createNode={() => "editor"}
              toolbarControls={<div />}
            >
              {renderTile(id)}
            </MosaicWindow>
          )}
          value={mosaicLayout}
          onChange={setMosaicLayout}
          className="mosaic-custom-theme"
        />
      </div>
    </div>
  );
};

export default Index;
