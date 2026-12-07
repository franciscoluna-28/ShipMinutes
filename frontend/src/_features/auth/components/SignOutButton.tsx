"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { signOut } from "@/src/shared/services/auth";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      title="Sign out"
      aria-label="Sign out"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        try {
          await signOut();
        } finally {
          router.replace("/login");
          router.refresh();
        }
      }}
    >
      <LogOut className="size-4" />
    </Button>
  );
}
