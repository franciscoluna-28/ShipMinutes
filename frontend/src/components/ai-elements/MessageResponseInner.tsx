"use client";

import { memo, type ComponentProps } from "react";
import { Streamdown } from "streamdown";
import { cn } from "@/src/shared/lib/utils";

const safeComponents: NonNullable<
  ComponentProps<typeof Streamdown>["components"]
> = {
  img: () => null,
};

const MessageResponseInner = memo(
  ({ className, ...props }: ComponentProps<typeof Streamdown>) => (
    <Streamdown
      className={cn(
        "w-full [&>*:first-child]:mt-0 [&>*:last-child]:mb-0",
        className,
      )}
      {...props}
      components={safeComponents}
    />
  ),
  (prevProps, nextProps) =>
    prevProps.children === nextProps.children &&
    nextProps.isAnimating === prevProps.isAnimating,
);

MessageResponseInner.displayName = "MessageResponseInner";

export default MessageResponseInner;
