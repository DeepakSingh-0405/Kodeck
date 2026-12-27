import { useEffect, useRef, useState } from "react"
import { WebContainer } from "@webcontainer/api"
import type { TemplateFolder } from "../../playground/lib/path-to-json"
import { syncFiles, transformToWebContainerFormat } from "./transformer"
import { templateScripts } from "@/lib/template-path"
import type { TerminalRef } from "../components/terminal"

// A previous preview may still be booting when its panel closes.
let bootQueue = Promise.resolve()

export function useWebContainer(tree: TemplateFolder, template: keyof typeof templateScripts) {
  const [initial] = useState(tree)
  const [instance, setInstance] = useState<WebContainer>()
  const [currentStep, step] = useState(1)
  const [previewUrl, ready] = useState("")
  const [error, fail] = useState("")
  const terminalRef = useRef<TerminalRef>(null)
  const queue = useRef(Promise.resolve())
  const mounted = useRef(initial)

  useEffect(() => {
    let closed = false
    let runtime: WebContainer | undefined
    let unsubscribe: (() => void) | undefined
    const timeout = setTimeout(() => fail("Preview timed out. Check dependencies and retry."), 180000)
    const report = (reason: unknown) => {
      clearTimeout(timeout)
      if (!closed) fail(reason instanceof Error ? reason.message : "Preview failed")
    }
    async function run(container: WebContainer, args: string[]) {
      const process = await container.spawn("npm", args)
      process.output.pipeTo(new WritableStream({
        write: data => terminalRef.current?.writeToTerminal(data),
      })).catch(report)
      return process.exit
    }
    async function start(container: WebContainer) {
      step(2)
      await container.mount(transformToWebContainerFormat(initial))
      if (closed) return
      setInstance(container)
      step(3)
      if (await run(container, ["install"]) !== 0) throw Error("Dependency installation failed")
      if (closed) return
      step(4)
      unsubscribe = container.on("server-ready", (_, url) => {
        clearTimeout(timeout)
        if (!closed) ready(url)
      })
      const exit = await run(container, ["run", templateScripts[template]])
      if (!closed) throw Error("Development server exited with code " + exit)
    }
    bootQueue = bootQueue.then(async () => {
      if (closed) return
      if (!window.crossOriginIsolated) throw Error("Preview requires cross-origin isolation on HTTPS or localhost.")
      runtime = await WebContainer.boot()
      if (closed) runtime.teardown()
      else void start(runtime).catch(report)
    }).catch(report)
    return () => {
      closed = true
      clearTimeout(timeout)
      unsubscribe?.()
      runtime?.teardown()
    }
  }, [initial, template])

  useEffect(() => {
    if (!instance) return
    queue.current = queue.current.then(async () => {
      if (mounted.current !== tree) await syncFiles(instance.fs, mounted.current, tree)
      mounted.current = tree
    }).catch(() => fail("Preview sync failed. Restart preview to reload saved files."))
  }, [instance, tree])

  return { instance, currentStep, previewUrl, error, terminalRef }
}
