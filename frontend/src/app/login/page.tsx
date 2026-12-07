import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import LogoImage from "@/public/logo.png";
import { LoginForm } from "@/src/_features/auth/components/LoginForm";
import { Spinner } from "@/src/components/ui/spinner";
import { BRAND } from "@/src/shared/constants";

export default function LoginPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Link
          href="/"
          className="flex items-center gap-2 self-center font-medium"
        >
          <Image src={LogoImage} alt={BRAND.logoAlt} width={24} height={24} />
          {BRAND.name}
        </Link>
        <Suspense
          fallback={
            <div className="flex justify-center py-8">
              <Spinner className="size-5" />
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
