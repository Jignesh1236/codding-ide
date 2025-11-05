import { useState, useRef, useEffect } from "react";
import { Terminal as TerminalIcon } from "lucide-react";
import { Input } from "@/components/ui/input";

interface TerminalLine {
  id: string;
  type: "command" | "output";
  content: string;
}

interface TerminalProps {
  onCommand: (command: string) => { output: string; cwd?: string; clear?: boolean };
  cwd: string;
}

export const Terminal = ({ onCommand, cwd }: TerminalProps) => {
  const [lines, setLines] = useState<TerminalLine[]>([
    { id: "welcome", type: "output", content: "Welcome to CodePlatform Terminal. Type 'help' for available commands." }
  ]);
  const [currentCommand, setCurrentCommand] = useState("");
  const terminalEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [lines]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCommand.trim()) return;

    const commandLine: TerminalLine = {
      id: Date.now().toString(),
      type: "command",
      content: currentCommand,
    };

    const result = onCommand(currentCommand);
    if (result.clear) {
      setLines([]);
      setCurrentCommand("");
      return;
    }

    const newLines: TerminalLine[] = [commandLine];
    if (result.output) {
      newLines.push({ id: Date.now().toString() + "-output", type: "output", content: result.output });
    }
    setLines((prev) => [...prev, ...newLines]);
    setCurrentCommand("");
  };

  return (
    <div className="h-full flex flex-col bg-[hsl(var(--console-bg))]">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-border bg-secondary/30">
        <TerminalIcon className="w-4 h-4" />
        <h3 className="text-sm font-semibold">TERMINAL</h3>
      </div>
      
      <div 
        className="flex-1 overflow-y-auto p-2 font-mono text-sm cursor-text"
        onClick={() => inputRef.current?.focus()}
      >
        {lines.map((line) => (
          <div key={line.id} className="py-0.5">
            {line.type === "command" ? (
              <span>
                <span className="text-primary">{`workspace${cwd}/>`}</span> {line.content}
              </span>
            ) : (
              <span className="text-muted-foreground">{line.content}</span>
            )}
          </div>
        ))}
        
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <span className="text-primary">{`workspace${cwd}/>`}</span>
          <Input
            ref={inputRef}
            value={currentCommand}
            onChange={(e) => setCurrentCommand(e.target.value)}
            className="flex-1 border-none bg-transparent p-0 h-auto focus-visible:ring-0 font-mono text-sm"
            placeholder="Type a command..."
            autoFocus
          />
        </form>
        <div ref={terminalEndRef} />
      </div>
    </div>
  );
};
