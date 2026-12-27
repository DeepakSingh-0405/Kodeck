import { googleEnabled, githubEnabled } from "@/auth.config"
import React from "react"
import Link from "next/link"
import { Globe2, GitFork } from "lucide-react"

import { signIn } from "@/auth"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import SignInForm from "@/modules/auth/componenets/SignInForm"

async function handleGoogleSignIn() {
  "use server"
  if (googleEnabled) await signIn("google", { redirectTo: "/dashboard" })
}

async function handleGitHubSignIn() {
  "use server"
  if (githubEnabled) await signIn("github", { redirectTo: "/dashboard" })
}

const SignInFormClient = () => {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6">
    <Card className="w-full max-w-md border-primary/15 shadow-sm bg-transparent">
      <CardHeader className="text-center">
        <div className="mx-auto mb-2 flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          CE
        </div>
        <CardTitle className="text-2xl text-primary">Welcome back</CardTitle>
        <CardDescription>Sign in to your account to continue</CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        <SignInForm />

        <div className="flex items-center gap-3">
          <Separator className="flex-1" />
          <span className="text-xs font-medium uppercase text-muted-foreground">
            Or continue with
          </span>
          <Separator className="flex-1" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <form action={handleGitHubSignIn}>
            <Button disabled={!githubEnabled}
              type="submit"
              variant="outline"
              className="w-full border-primary/20 hover:bg-primary/5 hover:text-primary"
            >
              <GitFork />
              GitHub
            </Button>
          </form>

          <form action={handleGoogleSignIn}>
            <Button disabled={!googleEnabled}
              type="submit"
              variant="outline"
              className="w-full border-primary/20 hover:bg-primary/5 hover:text-primary"
            >
              <Globe2 />
              Google
            </Button>
          </form>
        </div>
      </CardContent>

      <CardFooter className="justify-center">
        <p className="text-center text-sm text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link
            href="/auth/sign-up"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Create one
          </Link>
        </p>
      </CardFooter>
    </Card>
    </div>
  )
}

export default SignInFormClient
