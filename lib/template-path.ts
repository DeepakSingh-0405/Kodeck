export const templatePaths = {
    REACT : 'react',
    NEXTJS : 'nextjs',
    ANGULAR : 'angular',
    VUE : 'vue',
    HONO : 'hono-nodejs-starter',
    EXPRESS : 'express-simple'
} as const

export const templateScripts = {
  REACT: "start", NEXTJS: "dev", ANGULAR: "start", VUE: "serve", HONO: "dev", EXPRESS: "start",
} satisfies Record<keyof typeof templatePaths, string>
