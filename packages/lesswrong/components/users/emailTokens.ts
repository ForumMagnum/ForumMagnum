import { EmailTokenResult } from "./EmailTokenResult";
import { EmailVerified } from "../osai/EmailVerified";
import type { EmailTokenResultComponentName } from "@/server/emails/emailTokens";

export const emailTokenResultComponents = {
  EmailTokenResult,
  EmailVerified,
} satisfies Record<EmailTokenResultComponentName, React.ComponentType<any>>;
