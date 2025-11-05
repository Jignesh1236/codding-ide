import { ReactNode } from "react";

interface DockableWindowProps {
  title: string;
  children: ReactNode;
}

export const DockableWindow = ({ title, children }: DockableWindowProps) => {
  return (
    <div className="h-full flex flex-col bg-card">
      <div className="flex items-center px-3 py-2 border-b border-border bg-secondary/30">
        <h3 className="text-sm font-semibold">{title}</h3>
      </div>
      <div className="flex-1 overflow-hidden">
        {children}
      </div>
    </div>
  );
};
