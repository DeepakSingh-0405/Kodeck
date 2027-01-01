import type { TemplateFolder } from "../../playground/lib/path-to-json"
import { nameOf } from "../../playground/lib"

function read(root: TemplateFolder, filename: string) {
  const file = root.items.find(item => nameOf(item) === filename)
  return file && "content" in file ? file.content : undefined
}

export function runtimePlan(root: TemplateFolder) {
  const manifest = read(root, "package.json")
  const lock = read(root, "package-lock.json")
  try {
    const pkg = JSON.parse(manifest ?? "")
    const pinned = lock && JSON.parse(lock).packages?.[""]
    const groups = ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"]
    const useCi = !!pinned && groups.every(key => {
      const deps = pkg[key] ?? {}
      const saved = pinned[key] ?? {}
      return Object.keys(deps).length === Object.keys(saved).length &&
        Object.keys(deps).every(name => deps[name] === saved[name])
    })
    return { useCi, key: JSON.stringify([pkg.scripts, pkg.overrides, ...groups.map(k => pkg[k]), lock]) }
  } catch {
    return { useCi: false, key: JSON.stringify([manifest, lock]) }
  }
}

// A listening port can precede the first successful compile by many seconds.
// Probe from inside the container so browser CORS rules don't mask the response.
export const probe = `
(async () => {
  for (;;) {
    try {
      const response = await fetch('http://localhost:' + process.argv[1] + '/', {
        redirect: 'manual', signal: AbortSignal.timeout(30000)
      })
      await response.arrayBuffer()
      if (response.status < 400) process.exit(0)
      console.log('Preview returned HTTP ' + response.status)
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 1000))
  }
})()`
