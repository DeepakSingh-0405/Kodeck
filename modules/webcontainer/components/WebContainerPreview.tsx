import { Progress } from "@/components/ui/progress"
import type { TemplateFolder } from "@/modules/playground/lib/path-to-json"
import type { templateScripts } from "@/lib/template-path"
import { CheckCircle, Loader2, XCircle } from "lucide-react"
import { useMemo, useState } from "react"
import { runtimePlan } from "../hooks/runtime"
import { useWebContainer } from "../hooks/useWebContainer"
import TerminalComponent from "./terminal"

interface Props {
  templateData: TemplateFolder
  template: keyof typeof templateScripts
}

export default function WebContainerPreview(props: Props) {
  const [attempt, retry] = useState(0)
  const key = useMemo(() => runtimePlan(props.templateData).key, [props.templateData])
  return <Preview key={attempt + key} {...props} restart={() => retry(n => n + 1)} />
}

const steps = ["Initializing WebContainer", "Mounting files", "Installing dependencies", "Starting development server"]

function Preview({ templateData, template, restart }: Props & { restart: () => void }) {
  const { instance, stage, previewUrl, error, logs } = useWebContainer(templateData, template)
  const index = stage.startsWith("Waiting") ? 3 : steps.findIndex(label => stage.startsWith(label))
  return (
    <div className="h-full w-full flex flex-col">
      {error ? (
        <div role="alert" className="m-4 p-4 rounded-lg bg-red-900/20 text-red-400">
          <p className="flex gap-2"><XCircle size={18} />{error}</p>
          <button className="underline mt-2" onClick={restart}>Retry preview</button>
        </div>
      ) : previewUrl ? (
        <iframe src={previewUrl} className="w-full flex-1 min-h-0 border-none" title="WebContainer Preview" />
      ) : (
        <div className="w-full max-w-md p-6 my-5 rounded-lg bg-white dark:bg-zinc-800 shadow-sm mx-auto">
          <Progress value={(index + 1) * 25} className="h-2 mb-6" />
          <div className="space-y-4" role="status">
            {steps.map((label, i) => (
              <div key={label} className="flex items-center gap-3 text-sm">
                {i < index ? <CheckCircle className="size-5 text-green-500" /> :
                  i === index ? <Loader2 className="size-5 animate-spin text-blue-500" /> :
                  <div className="size-5 rounded-full border-2 border-gray-300" />}
                <span className={i === index ? "text-blue-600" : ""}>{i === index ? stage : label}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {instance && (
        <div className={previewUrl && !error ? "h-64 border-t" : "flex-1 min-h-0 p-4"}>
          <TerminalComponent webContainerInstance={instance} logs={logs} failed={!!error} />
        </div>
      )}
    </div>
  )
}
