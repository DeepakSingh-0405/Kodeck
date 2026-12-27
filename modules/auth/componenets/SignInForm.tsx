"use client"

import React from "react"
import { redirect } from "next/navigation"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { loginWithCreds } from "../actions"

const SignInForm = () => {
  return (
    <form
      action={async (formData) => {
        const res = await loginWithCreds(formData)
        if (!res.success) {
          alert("Sign in failed. Check your credentials.")
        } else {
          redirect("/dashboard")
        }
      }}
      className="space-y-4"
    >
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="john@example.com"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          placeholder="********"
          required
        />
      </div>

      <Button type="submit" className="w-full" size="lg">
        Sign In
      </Button>
    </form>
  )
}

export default SignInForm
