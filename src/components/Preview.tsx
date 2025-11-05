import { useEffect, useRef, useState } from "react";
import { Eye, RotateCw, Code, Inspect } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";

interface PreviewProps {
  html: string;
  css: string;
  javascript: string;
}

interface InspectElement {
  tag: string;
  id: string;
  classes: string;
  attributes: Record<string, string>;
}

export const Preview = ({ html, css, javascript }: PreviewProps) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [key, setKey] = useState(0);
  const [showDevTools, setShowDevTools] = useState(false);
  const [inspectedElements, setInspectedElements] = useState<InspectElement[]>([]);
  const [objectLogs, setObjectLogs] = useState<{ label: string; value: string }[]>([]);

  const refresh = () => {
    setKey((prev) => prev + 1);
    setInspectedElements([]);
    setObjectLogs([]);
  };

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === "inspect-element") {
        setInspectedElements((prev) => {
          const filtered = prev.filter(
            (el) => !(el.tag === event.data.element.tag && el.id === event.data.element.id)
          );
          return [event.data.element, ...filtered.slice(0, 4)];
        });
      } else if (event.data.type === "object-log") {
        setObjectLogs((prev) => [...prev.slice(-9), event.data.entry]);
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    let iframeDoc: Document | null = null;
    try {
      iframeDoc = iframe.contentDocument || iframe.contentWindow?.document || null;
    } catch (err) {
      console.warn("Preview iframe not accessible due to sandbox/cross-origin:", err);
      return;
    }
    if (!iframeDoc) return;

    const content = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>${css}</style>
        </head>
        <body>
          ${html}
          <script>
            (function() {
              const originalLog = console.log;
              const originalError = console.error;
              const originalWarn = console.warn;
              const originalInfo = console.info;

              function serializeValue(val) {
                if (val === null) return 'null';
                if (val === undefined) return 'undefined';
                if (typeof val === 'function') return '[Function]';
                if (typeof val === 'object') {
                  try {
                    return JSON.stringify(val, null, 2);
                  } catch (e) {
                    return Object.prototype.toString.call(val);
                  }
                }
                return String(val);
              }

              console.log = function(...args) {
                const message = args.map(arg => serializeValue(arg)).join(' ');
                window.parent.postMessage({ type: 'console-log', message }, '*');

                args.forEach((arg, idx) => {
                  if (typeof arg === 'object' && arg !== null) {
                    window.parent.postMessage({
                      type: 'object-log',
                      entry: {
                        label: 'Object ' + (idx + 1),
                        value: serializeValue(arg)
                      }
                    }, '*');
                  }
                });

                originalLog.apply(console, args);
              };

              console.error = function(...args) {
                const message = args.map(arg => serializeValue(arg)).join(' ');
                window.parent.postMessage({ type: 'console-error', message }, '*');
                originalError.apply(console, args);
              };

              console.warn = function(...args) {
                const message = args.map(arg => serializeValue(arg)).join(' ');
                window.parent.postMessage({ type: 'console-warn', message }, '*');
                originalWarn.apply(console, args);
              };

              console.info = function(...args) {
                const message = args.map(arg => serializeValue(arg)).join(' ');
                window.parent.postMessage({ type: 'console-info', message }, '*');
                originalInfo.apply(console, args);
              };

              document.addEventListener('click', function(e) {
                const el = e.target;
                if (el && el.nodeType === 1) {
                  const element = {
                    tag: el.tagName.toLowerCase(),
                    id: el.id || 'N/A',
                    classes: el.className || 'N/A',
                    attributes: {}
                  };
                  Array.from(el.attributes || []).forEach(attr => {
                    element.attributes[attr.name] = attr.value;
                  });
                  window.parent.postMessage({ type: 'inspect-element', element }, '*');
                  e.stopPropagation();
                }
              }, true);

              try {
                ${javascript}
              } catch (error) {
                window.parent.postMessage({ type: 'console-error', message: 'Error: ' + error.message }, '*');
              }
            })();
          </script>
        </body>
      </html>
    `;

    iframeDoc.open();
    iframeDoc.write(content);
    iframeDoc.close();
  }, [html, css, javascript, key]);

  return (
    <div className="h-full flex flex-col bg-[hsl(var(--console-bg))]">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-secondary/30">
        <div className="flex items-center gap-2">
          <Eye className="w-4 h-4" />
          <h3 className="text-sm font-semibold">LIVE PREVIEW</h3>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={() => setShowDevTools(!showDevTools)}
            title="Toggle DevTools"
          >
            <Code className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={refresh}
            title="Refresh Preview"
          >
            <RotateCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {showDevTools ? (
        <div className="flex-1 flex flex-col overflow-hidden">
          <Tabs defaultValue="inspector" className="h-full flex flex-col">
            <TabsList className="grid w-full grid-cols-2 rounded-none border-b">
              <TabsTrigger value="inspector" className="rounded-none">
                <Inspect className="w-4 h-4 mr-2" />
                Inspector
              </TabsTrigger>
              <TabsTrigger value="objects" className="rounded-none">
                <Code className="w-4 h-4 mr-2" />
                Objects
              </TabsTrigger>
            </TabsList>

            <TabsContent value="inspector" className="flex-1 overflow-hidden">
              <ScrollArea className="h-full">
                <div className="p-3 space-y-2">
                  {inspectedElements.length === 0 ? (
                    <p className="text-muted-foreground text-sm">Click elements in the preview to inspect them...</p>
                  ) : (
                    inspectedElements.map((el, idx) => (
                      <div key={idx} className="bg-secondary/50 rounded border border-border p-2 text-xs font-mono">
                        <div className="text-primary font-semibold mb-1">&lt;{el.tag}{el.id !== 'N/A' ? ` id="${el.id}"` : ''}{el.classes !== 'N/A' ? ` class="${el.classes}"` : ''}&gt;</div>
                        {Object.entries(el.attributes).length > 0 && (
                          <div className="ml-2 text-foreground/70 space-y-1">
                            {Object.entries(el.attributes).map(([key, value]) => (
                              <div key={key}>
                                <span className="text-yellow-500">{key}</span>: "{value}"
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="objects" className="flex-1 overflow-hidden">
              <ScrollArea className="h-full">
                <div className="p-3 space-y-2">
                  {objectLogs.length === 0 ? (
                    <p className="text-muted-foreground text-sm">Logged objects will appear here...</p>
                  ) : (
                    objectLogs.map((log, idx) => (
                      <div key={idx} className="bg-secondary/50 rounded border border-border p-2">
                        <div className="text-primary font-semibold text-xs mb-1">{log.label}</div>
                        <pre className="text-xs whitespace-pre-wrap break-words text-foreground/80 overflow-auto max-h-32">
                          {log.value}
                        </pre>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </div>
      ) : (
        <div className="flex-1 bg-white overflow-hidden">
          <iframe
            key={key}
            ref={iframeRef}
            className="w-full h-full border-none"
            title="preview"
            sandbox="allow-scripts allow-same-origin"
          />
        </div>
      )}
    </div>
  );
};
