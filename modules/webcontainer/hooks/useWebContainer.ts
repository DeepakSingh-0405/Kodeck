import { useEffect, useRef, useState } from "react"
import { WebContainer, type WebContainerProcess } from "@webcontainer/api"
import type { TemplateFolder } from "../../playground/lib/path-to-json"
import { syncFiles, transformToWebContainerFormat } from "./transformer"
import { templateScripts } from "@/lib/template-path"
import { probe, runtimePlan } from "./runtime"

export function useWebContainer(tree: TemplateFolder, template: keyof typeof templateScripts) {
  const [initial] = useState(tree)
  const [instance, setInstance] = useState<WebContainer>()
  const [stage, setStage] = useState("Initializing WebContainer")
  const [previewUrl, ready] = useState("")
  const [error, fail] = useState("")
  const [logs, setLogs] = useState("")
  const queue = useRef(Promise.resolve())
  const mounted = useRef(initial)

  useEffect(() => {
    let closed = false
    let stopped = false
    let runtime: WebContainer | undefined
    let unsubscribe: (() => void) | undefined
    let timer: ReturnType<typeof setTimeout>
    const jobs = new Set<WebContainerProcess>()
    const log = (chunk: string) => {
      if (!closed) setLogs(old => (old + chunk.replace(/\u001b\[[0-9;?]*[a-z]/gi, "")).slice(-128000))
    }
    function stop() {
      stopped = true
      clearTimeout(timer)
      unsubscribe?.()
      for (const job of jobs) job.kill()
      jobs.clear()
    }
    function report(reason: unknown) {
      if (stopped) return
      stop()
      const message = reason instanceof Error ? reason.message : "Preview failed"
      log("\n" + message + "\n")
      fail(message)
    }
    function phase(label: string, seconds: number) {
      clearTimeout(timer)
      setStage(label)
      log("\n" + label + "\n")
      timer = setTimeout(() => {
        const hint = runtime ? "" : " Save your edits and reload the page if retry stalls."
        report(Error(label + " timed out after " + seconds + " seconds." + hint))
      }, seconds * 1000)
    }
    async function run(cmd: string, args: string[]) {
      if (stopped) return
      const job = await runtime!.spawn(cmd, args, { env: { npm_config_progress: "false", NO_COLOR: "1", TERM: "dumb" } })
      if (stopped) { job.kill(); return job.exit }
      jobs.add(job)
      const [exit] = await Promise.all([job.exit, job.output.pipeTo(new WritableStream({ write: log }))])
      jobs.delete(job)
      return exit
    }
    async function start(container: WebContainer) {
      phase("Mounting files", 45)
      await container.mount(transformToWebContainerFormat(initial))
      if (stopped) return
      setInstance(container)
      const install = runtimePlan(initial).useCi ? "ci" : "install"
      phase("Installing dependencies (npm " + install + ")", 360)
      const code = await run("npm", [install, "--no-audit", "--no-fund", "--no-progress"])
      if (stopped) return
      if (code !== 0) throw Error("Dependency installation failed with code " + code)
      phase("Starting development server", 180)
      unsubscribe = container.on("server-ready", (port, url) => {
        if (stopped) return
        unsubscribe?.()
        phase("Waiting for the first page", 180)
        run("node", ["-e", probe, String(port)]).then(exit => {
          if (stopped) return
          if (exit !== 0) return report(Error("Preview readiness check failed"))
          clearTimeout(timer)
          ready(url)
        }).catch(report)
      })
      const exit = await run("npm", ["run", templateScripts[template]])
      if (!stopped) report(Error("Development server exited with code " + exit))
    }

    async function boot() {
      if (stopped) return
      phase("Initializing WebContainer", 60)
      if (!window.crossOriginIsolated) throw Error("Preview requires cross-origin isolation on HTTPS or localhost.")
      runtime = await WebContainer.boot()
      if (stopped) runtime.teardown()
      else void start(runtime).catch(report)
    }
    void boot().catch(report)
    return () => {
      closed = true
      stop()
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

  return { instance, stage, previewUrl, error, logs }
}
