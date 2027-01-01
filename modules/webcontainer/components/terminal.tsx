"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import type { WebContainer, WebContainerProcess } from "@webcontainer/api"
import { Terminal } from "xterm";
import { FitAddon } from "xterm-addon-fit";
import { WebLinksAddon } from "xterm-addon-web-links";
import { SearchAddon } from "xterm-addon-search";
import "xterm/css/xterm.css";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Copy, Trash2, Download } from "lucide-react";
import { cn } from "@/lib/utils";

  const terminalThemes = {
    dark: {
      background: "#09090B",
      foreground: "#FAFAFA",
      cursor: "#FAFAFA",
      cursorAccent: "#09090B",
      selection: "#27272A",
      black: "#18181B",
      red: "#EF4444",
      green: "#22C55E",
      yellow: "#EAB308",
      blue: "#3B82F6",
      magenta: "#A855F7",
      cyan: "#06B6D4",
      white: "#F4F4F5",
      brightBlack: "#3F3F46",
      brightRed: "#F87171",
      brightGreen: "#4ADE80",
      brightYellow: "#FDE047",
      brightBlue: "#60A5FA",
      brightMagenta: "#C084FC",
      brightCyan: "#22D3EE",
      brightWhite: "#FFFFFF",
    },
    light: {
      background: "#FFFFFF",
      foreground: "#18181B",
      cursor: "#18181B",
      cursorAccent: "#FFFFFF",
      selection: "#E4E4E7",
      black: "#18181B",
      red: "#DC2626",
      green: "#16A34A",
      yellow: "#CA8A04",
      blue: "#2563EB",
      magenta: "#9333EA",
      cyan: "#0891B2",
      white: "#F4F4F5",
      brightBlack: "#71717A",
      brightRed: "#EF4444",
      brightGreen: "#22C55E",
      brightYellow: "#EAB308",
      brightBlue: "#3B82F6",
      brightMagenta: "#A855F7",
      brightCyan: "#06B6D4",
      brightWhite: "#FAFAFA",
    },
  };

interface TerminalProps {
  logs: string;
  failed: boolean;
  className?: string;
  theme?: "dark" | "light";
  webContainerInstance: WebContainer;
}

function TerminalComponent({ className, theme = "dark", webContainerInstance, logs, failed }: TerminalProps) {
  const [view, setView] = useState<"shell" | "logs">()
  const showLogs = view === "logs" || (failed && !view)
  const output = useRef<HTMLPreElement>(null)
  useEffect(() => {
    if (output.current) output.current.scrollTop = output.current.scrollHeight
  }, [logs, showLogs])

  const terminalRef = useRef<HTMLDivElement>(null);
  const term = useRef<Terminal | null>(null);
  const fitAddon = useRef<FitAddon | null>(null);
  const searchAddon = useRef<SearchAddon | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  
  const initializeTerminal = useCallback(() => {
    if (!terminalRef.current || term.current) return;

    const terminal = new Terminal({
      cursorBlink: true,
      fontFamily: '"Fira Code", "JetBrains Mono", "Consolas", monospace',
      fontSize: 14,
      lineHeight: 1.2,
      letterSpacing: 0,
      theme: terminalThemes[theme],
      allowTransparency: false,
      convertEol: true,
      scrollback: 1000,
      tabStopWidth: 4,
    });

    // Add addons
    const fitAddonInstance = new FitAddon();
    const webLinksAddon = new WebLinksAddon();
    const searchAddonInstance = new SearchAddon();

    terminal.loadAddon(fitAddonInstance);
    terminal.loadAddon(webLinksAddon);
    terminal.loadAddon(searchAddonInstance);

    terminal.open(terminalRef.current);
    
    fitAddon.current = fitAddonInstance;
    searchAddon.current = searchAddonInstance;
    term.current = terminal;

    if (terminalRef.current.clientWidth && terminalRef.current.clientHeight) fitAddonInstance.fit()
    terminal.writeln("WebContainer Terminal")
    return terminal
  }, [theme])

  const clearTerminal = useCallback(() => {
    if (term.current) {
      term.current.clear();
      term.current.writeln("🚀 WebContainer Terminal");

    }
  }, []);

  const copyTerminalContent = useCallback(async () => {
    if (term.current) {
      const content = term.current.getSelection();
      if (content) {
        try {
          await navigator.clipboard.writeText(content);
        } catch (error) {
          console.error("Failed to copy to clipboard:", error);
        }
      }
    }
  }, []);

  const downloadTerminalLog = useCallback(() => {
    if (term.current) {
      const buffer = term.current.buffer.active;
      let content = "";
      
      for (let i = 0; i < buffer.length; i++) {
        const line = buffer.getLine(i);
        if (line) {
          content += line.translateToString(true) + "\n";
        }
      }

      const blob = new Blob([showLogs ? logs : content], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `terminal-log-${new Date().toISOString().slice(0, 19)}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    }
  }, [logs, showLogs]);

  const searchInTerminal = useCallback((term: string) => {
    if (searchAddon.current && term) {
      searchAddon.current.findNext(term);
    }
  }, []);

  useEffect(() => {
    const terminal = initializeTerminal()
    if (!terminal || !terminalRef.current) return
    let closed = false
    let shell: WebContainerProcess | undefined
    let frame = 0
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const el = terminalRef.current
        if (!closed && el?.clientWidth && el.clientHeight) fitAddon.current?.fit()
      })
    })
    observer.observe(terminalRef.current)
    async function connect(screen: Terminal) {
      const process = await webContainerInstance.spawn("jsh", {
        terminal: { cols: screen.cols, rows: screen.rows },
      })
      if (closed) { process.kill(); return process.exit }
      shell = process
      const input = process.input.getWriter()
      screen.onData(data => { if (!closed) void input.write(data).catch(() => { if (!closed) setIsConnected(false) }) })
      screen.onResize(size => { if (!closed) process.resize(size) })
      setIsConnected(true)
      await Promise.all([
        process.exit,
        process.output.pipeTo(new WritableStream({ write(data) { if (!closed) screen.write(data) } })),
      ])
    }
    connect(terminal).catch(() => {
      if (!closed) terminal.writeln("Shell unavailable. Reopen the preview to retry.")
    }).finally(() => { if (!closed) setIsConnected(false) })
    return () => {
      closed = true
      observer.disconnect()
      cancelAnimationFrame(frame)
      fitAddon.current = null
      searchAddon.current = null
      shell?.kill()
      terminal.dispose()
      term.current = null
    }
  }, [initializeTerminal, webContainerInstance])

  return (
    <div className={cn("flex flex-col h-full bg-background border rounded-lg overflow-hidden", className)}>
      {/* Terminal Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b bg-muted/50">
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
          </div>
          <button className="text-sm font-medium" aria-pressed={!showLogs} onClick={() => { setView("shell"); term.current?.focus() }}>Terminal</button>
          <button className="text-sm aria-pressed:underline" aria-pressed={showLogs} onClick={() => setView("logs")}>Logs</button>
          {isConnected && (
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              <span className="text-xs text-muted-foreground">Connected</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1">
          {!showLogs && showSearch && (
            <div className="flex items-center gap-2">
              <Input
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  searchInTerminal(e.target.value);
                }}
                className="h-6 w-32 text-xs"
              />
            </div>
          )}
          
          <Button
            variant="ghost"
            size="sm"
            disabled={showLogs}
            onClick={() => setShowSearch(!showSearch)}
            className="h-6 w-6 p-0"
          >
            <Search className="h-3 w-3" />
          </Button>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={showLogs ? () => navigator.clipboard.writeText(logs) : copyTerminalContent}
            className="h-6 w-6 p-0"
          >
            <Copy className="h-3 w-3" />
          </Button>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={downloadTerminalLog}
            className="h-6 w-6 p-0"
          >
            <Download className="h-3 w-3" />
          </Button>
          
          <Button
            variant="ghost"
            size="sm"
            disabled={showLogs} onClick={clearTerminal}
            className="h-6 w-6 p-0"
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      </div>

      {/* Terminal Content */}
      <div className="flex-1 relative">
        <div 
          ref={terminalRef} 
          className={cn("absolute inset-0 p-2", showLogs && "invisible")}
          style={{ 
            background: terminalThemes[theme].background,
          }}
        />
        {showLogs && <pre ref={output} className="absolute inset-0 overflow-auto whitespace-pre-wrap break-all p-2 text-xs select-text">{logs}</pre>}
      </div>
    </div>
  );
}

TerminalComponent.displayName = "TerminalComponent";

export default TerminalComponent;