"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { usePlayground } from "@/modules/playground/hooks/usePlayground";
import { usePanelRef } from "react-resizable-panels"
import { useParams } from "next/navigation";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { TemplateFileTree } from "@/modules/playground/components/playground-explorer";
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { AlertCircle, FileText, Save, Settings, X } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { PlaygroundEditor } from "@/modules/playground/components/playground-editor";
import dynamic from "next/dynamic"
import { nameOf } from "@/modules/playground/lib"

const WebContainerPreview = dynamic(() => import("@/modules/webcontainer/components/WebContainerPreview"), { ssr: false })

export default function Page() {
  const { id } = useParams<{ id: string }>()
  return <Workspace key={id} id={id} />
}

function Workspace({ id }: { id: string }) {
  const preview = usePanelRef()
  const lastWidth = useRef(50)
  const [previewStarted, setPreviewStarted] = useState(false)
  const [isPreviewVisible, setIsPreviewVisible] = useState(false)
  function togglePreview() {
    if (isPreviewVisible && preview.current) {
      lastWidth.current = preview.current.getSize().asPercentage || 50
      preview.current.collapse()
    } else if (preview.current) preview.current.resize(lastWidth.current + "%")
    else setPreviewStarted(true)
    setIsPreviewVisible(!isPreviewVisible)
  }
  const { playgroundData, templateData, error, commit, saving, activeFileID, openFiles, openFile,
    setActiveFileID, closeAllFiles, closeFile, updateFileContent } = usePlayground(id)
  const activeFile = openFiles.find(file => file.id === activeFileID)
  const dirty = useMemo(() => openFiles.filter(file => file.hasUnsavedChanges), [openFiles])
  const hasUnsavedChanges = dirty.length > 0
  const handleSave = () => activeFile && commit({ edits: [activeFile] })
  const handleSaveAll = () => commit({ edits: dirty })

  useEffect(() => {
    function save(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault()
        if (event.shiftKey && dirty.length) void commit({ edits: dirty })
        else if (activeFile?.hasUnsavedChanges) void commit({ edits: [activeFile] })
      }
    }
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener("keydown", save, true)
    if (hasUnsavedChanges) window.addEventListener("beforeunload", warn)
    return () => {
      window.removeEventListener("keydown", save, true)
      window.removeEventListener("beforeunload", warn)
    }
  }, [activeFile, commit, dirty, hasUnsavedChanges])

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)] p-4">
        <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
        <h2 className="text-xl font-semibold text-red-600 mb-2">
          Something went wrong
        </h2>
        <p className="text-gray-600 mb-4">{error}</p>
        <Button onClick={() => window.location.reload()} variant="destructive">
          Try Again
        </Button>
      </div>
    );
  }

  if (!templateData || !playgroundData) return <div className="m-auto">Loading playground...</div>

  return (
    <TooltipProvider>
      <>
        <TemplateFileTree
          data={templateData!}
          onFileSelect={openFile}
          selectedFile={activeFile}
          title="File Explorer"
          onAddFile={(add, parent) => commit({ parent, add })}
          onAddFolder={(add, parent) => commit({ parent, add })}
          onDeleteFile={(remove, parent) => commit({ parent, remove })}
          onDeleteFolder={(remove, parent) => commit({ parent, remove })}
          onRenameFile={(remove, filename, fileExtension, parent) =>
            commit({ parent, remove, rename: { ...remove, filename, fileExtension } })}
          onRenameFolder={(remove, folderName, parent) =>
            commit({ parent, remove, rename: { ...remove, folderName } })}
        />
        <SidebarInset className="min-w-0">
          <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-14" />

            <div className="flex flex-1 items-center gap-2">
              <div className="flex flex-col flex-1">
                <h1 className="text-sm font-medium">
                  {playgroundData?.title || "Code Playground"}
                </h1>
                <p className="text-xs text-muted-foreground">
                  {openFiles.length} File(s) Open
                  {saving ? " - Saving..." : hasUnsavedChanges && " • Unsaved changes"}
                </p>
              </div>

              <div className="flex items-center gap-1">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {handleSave()}}
                      disabled={saving || !activeFile || !activeFile.hasUnsavedChanges}
                    >
                      <Save className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Save (Ctrl+S)</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleSaveAll}
                      disabled={saving || !hasUnsavedChanges}
                    >
                      <Save className="h-4 w-4" /> All
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Save All (Ctrl+Shift+S)</TooltipContent>
                </Tooltip>

                {/* <ToggleAI
                isEnabled={aiSuggestions.isEnabled}
                onToggle={aiSuggestions.toggleEnabled}
                suggestionLoading={aiSuggestions.isLoading}
               /> */}

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="sm" variant="outline">
                      <Settings className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={togglePreview}
                    >
                      {isPreviewVisible ? "Hide" : "Show"} Preview
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => closeAllFiles()}>
                      Close All Files
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </header>

          <div className="h-[calc(100vh-4rem)]">
            {openFiles.length > 0 ? (
              <div className="h-full flex flex-col">
                <div className="border-b bg-muted/30">
                  <Tabs
                    value={activeFileID || ""}
                    onValueChange={setActiveFileID}
                  >
                    <div className="flex items-center justify-between px-4 py-2">
                      <TabsList className="h-8 bg-transparent p-0">
                        {openFiles.map((file) => (
                          <TabsTrigger
                            key={file.id}
                            value={file.id} title={file.id}
                            className="relative h-8 px-3 data-[state=active]:bg-background data-[state=active]:shadow-sm group"
                          >
                            <div className="flex items-center gap-2">
                              <FileText className="h-3 w-3" />
                              <span>
                                {nameOf(file)}
                              </span>
                              {file.hasUnsavedChanges && (
                                <span className="h-2 w-2 rounded-full bg-orange-500" />
                              )}
                              <span
                                className="ml-2 h-4 w-4 hover:bg-destructive hover:text-destructive-foreground rounded-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  closeFile(file.id);
                                }}
                              >
                                <X className="h-3 w-3" />
                              </span>
                            </div>
                          </TabsTrigger>
                        ))}
                      </TabsList>

                      {openFiles.length > 1 && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={closeAllFiles}
                          className="h-6 px-2 text-xs"
                        >
                          Close All
                        </Button>
                      )}
                    </div>
                  </Tabs>
                </div>

                <div className="flex-1">
                  <ResizablePanelGroup
                    orientation="horizontal"
                    className="h-full"
                  >
                    <ResizablePanel defaultSize="50%" minSize="20%">
                      <PlaygroundEditor key={activeFileID}
                        activeFile={activeFile}
                        content={activeFile?.content || ""}
                        onContentChange={(value) => {
                          if(activeFileID){
                            updateFileContent(activeFileID,value)
                          }
                        }}
                      />
                    </ResizablePanel>

                    {previewStarted && (
                      <>
                        <ResizableHandle disabled={!isPreviewVisible} />
                        <ResizablePanel panelRef={preview} collapsible minSize="15%"
                          defaultSize="50%"
                          onResize={({ asPercentage }) => setIsPreviewVisible(asPercentage > 0)}>
                          <WebContainerPreview templateData={templateData} template={playgroundData.template} />
                        </ResizablePanel>
                      </>
                    )}
                  </ResizablePanelGroup>
                </div>
              </div>
            ) : (
              <div className="flex flex-col h-full items-center justify-center text-muted-foreground gap-4">
                <FileText className="h-16 w-16 text-gray-300" />
                <div className="text-center">
                  <p className="text-lg font-medium">No files open</p>
                  <p className="text-sm text-gray-500">
                    Select a file from the sidebar to start editing
                  </p>
                </div>
              </div>
            )}
          </div>
        </SidebarInset>
      </>
    </TooltipProvider>
  );
}


