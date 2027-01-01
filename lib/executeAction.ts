import { AuthError } from "next-auth";
import { Prisma } from "@/generated/prisma/client";
import { isRedirectError } from "next/dist/client/components/redirect-error";

type Options<T> = {
  actionFn: () => Promise<T>;
  successMessage?: string;
};
const executeAction = async <T>({
  actionFn,
  successMessage = "Success",
}: Options<T>): Promise<{ success: boolean; message: string }> => {
  try {
    await actionFn();
    return {
      success: true,
      message: successMessage,
    };
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }
    if (error instanceof AuthError && error.type === "CredentialsSignin") {
      return { success: false, message: "Incorrect email or password." };
    }
    const cause = error instanceof AuthError ? error.cause?.err : error;
    if (cause instanceof Prisma.PrismaClientInitializationError ||
        (cause instanceof Prisma.PrismaClientKnownRequestError &&
          ["P1001", "P1002", "P1017", "P2024"].includes(cause.code))) {
      return { success: false, message: "The account database is unavailable. Please try again later." };
    }
    return {
      success: false,
      message: "Unable to complete this request. Check your details or try again.",
    };
  }
};
export { executeAction };