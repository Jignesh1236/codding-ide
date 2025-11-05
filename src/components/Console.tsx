import { useEffect, useRef } from "react";
import { Terminal as TerminalIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface ConsoleMessage {
  id: string;
  type: "log" | "error" | "warn" | "info";
  message: string;
  timestamp: Date;
}

interface ConsoleProps {
  messages: ConsoleMessage[];
  onClear: () => void;
}

export const Console = ({ messages, onClear }: ConsoleProps) => {
  const consoleEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const getMessageColor = (type: ConsoleMessage["type"]) => {
    switch (type) {
      case "error":
        return "text-destructive";
      case "warn":
        return "text-yellow-500";
      case "info":
        return "text-primary";
      default:
        return "text-foreground";
    }
  };

  return (
    <div className="h-full flex flex-col bg-[hsl(var(--console-bg))]">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-secondary/30">
        <div className="flex items-center gap-2">
          <TerminalIcon className="w-4 h-4" />
          <h3 className="text-sm font-semibold">CONSOLE</h3>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={onClear}
          title="Clear Console"
        >
          <X className="w-4 h-4" />
        </Button>
      </div>
      
      <div className="flex-1 overflow-y-auto p-2 font-mono text-sm">
        {messages.length === 0 ? (
          <p className="text-muted-foreground">Console output will appear here...</p>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className={`py-1 ${getMessageColor(msg.type)}`}>
              <span className="text-muted-foreground text-xs">
                [{msg.timestamp.toLocaleTimeString()}]
              </span>{" "}
              {msg.message}
            </div>
          ))
        )}
        <div ref={consoleEndRef} />
      </div>
    </div>
  );
};
