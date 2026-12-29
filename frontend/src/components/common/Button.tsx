import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "../../utils/cn";
import { actionAccent, buttonBaseClasses } from "../../utils/actionStyles";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  block?: boolean;
}

const variants: Record<Variant, string> = {
  primary:
    "bg-cyan text-[#062026] border border-cyan/40 hover:bg-cyan-soft shadow-[0_0_0_1px_rgba(6,182,212,0.35),0_8px_20px_rgba(6,182,212,0.18)]",
  secondary: actionAccent,
  ghost: actionAccent,
  danger:
    "bg-danger/15 text-[#FCA5A5] border border-danger/30 hover:bg-danger/20",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3 text-sm rounded-lg",
  md: "h-10 px-4 text-sm rounded-xl",
  lg: "h-11 px-5 text-sm rounded-xl",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", block, type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          buttonBaseClasses,
          variants[variant],
          sizes[size],
          block && "w-full",
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";
