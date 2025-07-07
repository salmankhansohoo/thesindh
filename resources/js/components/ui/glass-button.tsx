import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const glassButtonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all duration-300 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 relative overflow-hidden group",
  {
    variants: {
      variant: {
        default:
          "bg-primary/90 text-primary-foreground backdrop-blur-md border-2 border-white/20 shadow-lg hover:bg-primary hover:scale-105 hover:shadow-xl",
        destructive:
          "bg-destructive/90 text-white backdrop-blur-md border-2 border-white/20 shadow-lg hover:bg-destructive hover:scale-105 hover:shadow-xl",
        outline:
          "bg-background/80 text-foreground backdrop-blur-md border-2 border-white/30 shadow-lg hover:bg-accent/80 hover:scale-105 hover:shadow-xl",
        secondary:
          "bg-secondary/90 text-secondary-foreground backdrop-blur-md border-2 border-white/20 shadow-lg hover:bg-secondary hover:scale-105 hover:shadow-xl",
        ghost:
          "bg-transparent text-foreground backdrop-blur-md border-2 border-white/10 shadow-sm hover:bg-accent/50 hover:scale-105 hover:shadow-lg",
        glass:
          "bg-white/10 text-white backdrop-blur-md border-2 border-white/20 shadow-lg hover:bg-white/20 hover:scale-105 hover:shadow-xl",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        sm: "h-8 rounded-md px-3 has-[>svg]:px-2.5",
        lg: "h-10 rounded-md px-6 has-[>svg]:px-4",
        xl: "h-12 rounded-lg px-8 has-[>svg]:px-6 text-base",
        icon: "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

interface GlassButtonProps extends React.ComponentProps<"button"> &
  VariantProps<typeof glassButtonVariants> & {
    asChild?: boolean
  }

const GlassButton = React.forwardRef<HTMLButtonElement, GlassButtonProps>(
  ({ className, variant, size, asChild = false, children, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"

    return (
      <Comp
        className={cn(glassButtonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      >
        {/* Animated glass dots */}
        <span className="glass-dot glass-dot-1"></span>
        <span className="glass-dot glass-dot-2"></span>
        <span className="glass-dot glass-dot-3"></span>
        <span className="glass-dot glass-dot-4"></span>
        <span className="glass-dot glass-dot-5"></span>
        <span className="glass-dot glass-dot-6"></span>
        <span className="glass-dot glass-dot-7"></span>
        <span className="glass-dot glass-dot-8"></span>
        
        {/* Glow effect */}
        <div className="absolute inset-0 rounded-md bg-gradient-to-r from-transparent via-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
        
        {/* Button content */}
        <span className="relative z-10">{children}</span>
      </Comp>
    )
  }
)

GlassButton.displayName = "GlassButton"

export { GlassButton, glassButtonVariants } 