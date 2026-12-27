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
    return {
      success: false,
      message: "Unable to complete this request. Check your details or try again.",
    };
  }
};
export { executeAction };