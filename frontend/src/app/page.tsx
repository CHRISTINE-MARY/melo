"use client";

import { AuthRedirect } from "@/components/layout/AuthRedirect";

/** Entry point: sends the user to login, profile setup or home depending on auth state. */
export default function IndexPage() {
  return <AuthRedirect allow={[]}>{null}</AuthRedirect>;
}
