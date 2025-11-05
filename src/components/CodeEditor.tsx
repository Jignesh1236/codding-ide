import Editor from "@monaco-editor/react";
import { FileNode } from "./FileTree";

interface CodeEditorProps {
  file: FileNode | null;
  onContentChange: (content: string) => void;
}

export const CodeEditor = ({ file, onContentChange }: CodeEditorProps) => {
  const getLanguage = (filename: string) => {
    const ext = filename.split(".").pop()?.toLowerCase();
    const languageMap: Record<string, string> = {
      js: "javascript",
      jsx: "javascript",
      ts: "typescript",
      tsx: "typescript",
      py: "python",
      html: "html",
      css: "css",
      json: "json",
      md: "markdown",
      txt: "plaintext",
    };
    return languageMap[ext || ""] || "plaintext";
  };

  if (!file) {
    return (
      <div className="h-full flex items-center justify-center bg-[hsl(var(--editor-bg))] text-muted-foreground">
        <p>Select a file to start editing</p>
      </div>
    );
  }

  return (
    <div className="h-full bg-[hsl(var(--editor-bg))]">
      <Editor
        height="100%"
        language={getLanguage(file.name)}
        value={file.content || ""}
        onChange={(value) => onContentChange(value || "")}
        theme="vs-dark"
        options={{
          minimap: { enabled: false },
          fontSize: 14,
          fontFamily: "Monaco, Menlo, 'Ubuntu Mono', Consolas, monospace",
          lineNumbers: "on",
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 2,
          wordWrap: "on",
        }}
      />
    </div>
  );
};
