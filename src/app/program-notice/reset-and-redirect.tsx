"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { resetUnpluggedAcknowledgement } from "../program/unplugged-notice";

export function ResetAndRedirect() {
  const router = useRouter();

  useEffect(() => {
    resetUnpluggedAcknowledgement();
    // Replace, so Back from /program doesn't land here and reset it again.
    router.replace("/program");
  }, [router]);

  return null;
}
