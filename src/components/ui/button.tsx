import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-all duration-300 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.97] [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "bg-lux-gradient bg-[length:200%_auto] text-white shadow-glow hover:bg-[position:100%_0] hover:shadow-[0_0_0_1px_rgba(142,245,212,0.8),0_16px_44px_-10px_rgba(20,184,143,0.7)]",
        ink: "bg-ink text-white shadow-lift hover:bg-ink-soft",
        glass: "glass text-ink hover:bg-white/90",
        outline: "border border-ink/10 bg-white/60 text-ink backdrop-blur hover:border-emerald/50 hover:bg-white",
        ghost: "text-ink-soft hover:bg-white/70 hover:text-ink",
        danger: "bg-[#B42335] text-white hover:bg-[#9A1C2C]",
        link: "rounded-none px-0 text-emerald-deep underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-9 px-4 text-xs",
        md: "h-11 px-5",
        lg: "h-13 px-7 py-3.5 text-[0.95rem]",
        icon: "size-11",
        "icon-sm": "size-9",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild, loading, children, disabled, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp ref={ref} className={cn(buttonVariants({ variant, size }), className)} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
        {asChild ? (
          children
        ) : (
          <>
            {loading && <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />}
            {children}
          </>
        )}
      </Comp>
    );
  },
);
Button.displayName = "Button";

export { buttonVariants };
