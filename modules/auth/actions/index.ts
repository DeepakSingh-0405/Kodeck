"use server"
import { auth,signIn } from "@/auth";
import { db } from "@/lib/db";
import { executeAction } from "@/lib/executeAction";
import bcrypt from "bcrypt"


export const currentUser = async()=>{
    const user = await auth();
    return user?.user
}

export async function loginWithCreds(formData: FormData) {
  const res = await executeAction({
    actionFn: async () => {
      await signIn("credentials", {
        email: formData.get("email"),
        password: formData.get("password"),
        redirect: false,
      });
    },
  });

  return res;
}

export async function signUpWithCreds(formData: FormData) {
    const email = String(formData.get("email") ?? "").trim()
    const password = formData.get("password")
    const name = String(formData.get("name") ?? "").trim() || email
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof password !== "string" ||
        password.length < 8 || Buffer.byteLength(password) > 72) {
        return { success: false, message: "Enter a valid email and a password of 8 characters to 72 bytes." }
    }
    return executeAction({
        actionFn: async () => {
            const hashedPassword = await bcrypt.hash(password, 10)
            await db.user.create({ data: { email, name, hashedPassword }, select: { id: true } })
        }
    })
}
