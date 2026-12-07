"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Spinner } from "@/src/components/ui/spinner";
import { getAuthSession } from "@/src/shared/services/auth";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getAuthSession()
      .then((session) => {
        if (cancelled) return;
        if (!session.enabled || session.authenticated) {
          setAllowed(true);
          return;
        }
        const next = encodeURIComponent(pathname || "/");
        router.replace(`/login?next=${next}`);
      })
      .catch(() => {
        if (!cancelled) setAllowed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [pathname, router]);

  if (!allowed) {
    return (
      <div className="flex h-svh items-center justify-center">
        <Spinner className="size-6" />
      </div>
    );
  }

  return <>{children}</>;
}
