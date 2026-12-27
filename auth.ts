import { PrismaAdapter } from '@auth/prisma-adapter'
import { db } from '@/lib/db'
import NextAuth from "next-auth"
import authConfig from './auth.config'

export const { handlers, signIn, signOut, auth } = NextAuth({
    pages: { signIn: "/auth/sign-in" },
    adapter: PrismaAdapter(db as unknown as Parameters<typeof PrismaAdapter>[0]),
    session: { strategy: "jwt" },
    callbacks: {
        async session({ session, token }) {
            if (!token?.sub || !session.user) {
                return session
            }

            session.user.id = token.sub
            return session
        }
    },
    ...authConfig
})