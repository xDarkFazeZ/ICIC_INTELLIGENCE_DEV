import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "ui-button inline-flex shrink-0 items-center justify-center gap-2 text-sm font-medium transition-colors disabled:pointer-events-none [&_svg]:size-4",
  {
    variants: {
      variant: {
        default: "ui-button-primary",
        outline: "ui-button-secondary",
        ghost: "ui-button-ghost",
        destructive: "ui-button-destructive",
      },
      size: {
        default: "ui-button-default px-3.5 py-2",
        sm: "ui-button-small px-3 py-1.5",
        icon: "ui-button-icon",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}
