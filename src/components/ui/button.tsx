// shadcn/ui pattern: https://ui.shadcn.com/docs/components/button (MIT).
import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";
const variants = cva("button", {
  variants: {
    variant: {
      primary: "primary",
      secondary: "secondary",
      ghost: "text-button",
    },
    size: { default: "", small: "small-button" },
  },
  defaultVariants: { variant: "secondary", size: "default" },
});
export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof variants> {
  asChild?: boolean;
}
export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      type={asChild ? undefined : "button"}
      className={cn(variants({ variant, size }), className)}
      {...props}
    />
  );
}
