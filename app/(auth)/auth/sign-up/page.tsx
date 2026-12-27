"use client"

import React from "react"
import Link from "next/link"
import { redirect } from "next/navigation"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { loginWithCreds, signUpWithCreds } from "@/modules/auth/actions"

function page() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6">

    
    <Card className="w-full max-w-md border-primary/15 shadow-sm backdrop-blur-5xl bg-transparent">
      <CardHeader className="text-center">
        <div className="mx-auto mb-2 flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          CE
        </div>
        <CardTitle className="text-2xl text-primary">Create account</CardTitle>
        <CardDescription>Enter your details to get started</CardDescription>
      </CardHeader>

      <CardContent>
        <form
          action={async (formData) => {
            const res = await signUpWithCreds(formData)
            if (!res.success) {
              alert(res.message)
            } else {
              const res = await loginWithCreds(formData)
              if (!res.success) {
                alert("Invalid Credentials")
              } else {
                redirect("/dashboard")
              }
            }
          }}
          className="space-y-4"
        >
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" type="text" placeholder="John Doe" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="john@example.com"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              placeholder="********"
            />
          </div>

          <Button type="submit" className="w-full" size="lg">
            Create Account
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-center">
        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link
            href="/auth/sign-in"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </CardFooter>
    </Card>
    </div>
  )
}

export default page
