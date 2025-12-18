import * as React from "react"
import { useState } from "react"
import { Eye, EyeOff } from 'lucide-react'; 

import { cn } from "@/lib/utils"

export interface InputProps extends React.ComponentProps<"input"> {
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

function Input({ className, type: originalType, onChange: onChangeProp, leftIcon, rightIcon, ...props }: InputProps) {
  const [showPassword, setShowPassword] = useState(false)
  const [isRtl, setIsRtl] = useState(false)

  const isPasswordType = originalType === "password"
  const isNumberType = originalType === "number"

  // Detect document direction on mount so we can mirror icon placement for RTL
  React.useEffect(() => {
    if (typeof document !== 'undefined') {
      setIsRtl(document.documentElement?.getAttribute('dir') === 'rtl')
    }
  }, [])

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword)
  }

  let actualInputType = originalType
  if (isPasswordType) {
    actualInputType = showPassword ? "text" : "password"
  } else if (isNumberType) {
    actualInputType = "text" // Use text input for custom number handling
  }

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    let valueToProcess = event.target.value;

    if (isNumberType) {
      valueToProcess = valueToProcess.replace(/[^0-9]/g, "");
    }

    if (onChangeProp) {
      // Create a new event object with the potentially modified value
      // This is important for controlled components and form libraries
      const modifiedEvent = Object.assign({}, event, {
        target: Object.assign({}, event.target, { value: valueToProcess }),
        currentTarget: Object.assign({}, event.currentTarget, { value: valueToProcess }),
      });
      onChangeProp(modifiedEvent);
    }
  };

  const hasLeftIcon = Boolean(leftIcon);
  const hasRightIcon = Boolean(rightIcon) || isPasswordType;

  // Automatic logical placement: treat `leftIcon` as the logical "start" icon
  // and `rightIcon` as the logical "end" icon. In RTL start/end are mirrored
  // to physical right/left automatically.
  let startIconNode = leftIcon ?? null;
  let endIconNode = rightIcon ?? null;

  // Password toggle occupies the logical end side; clear decorative icon there
  // to avoid overlap.
  if (isPasswordType) {
    endIconNode = null;
  }

  const hasStartIcon = Boolean(startIconNode);
  const hasEndIcon = Boolean(endIconNode) || isPasswordType;

  return (
    <div className="relative w-full">
      {/* Left Icon */}
      {hasStartIcon && (
        <div className={cn(
          "absolute inset-y-0 flex items-center z-10",
          isRtl ? 'right-0 pr-3' : 'left-0 pl-3',
          // Decorative icons should not receive pointer events
          // Password toggle (if placed here) will be a button and will override this
          (!isPasswordType || (isPasswordType && !isRtl)) ? 'pointer-events-none' : ''
        )}>
          <div className="text-primary">
            {/* Start-side icon (mirrored for RTL) */}
            {isPasswordType && isRtl ? (
              // Password toggle placed on start side in RTL
              <button
                type="button"
                onClick={togglePasswordVisibility}
                className="text-sm leading-5 text-primary hover:text-primary/80 transition-colors duration-200"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            ) : (
              startIconNode
            )}
          </div>
        </div>
      )}
      
      <input
        type={actualInputType}
        data-slot="input"
        className={cn(
          "border-input text-foreground file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground flex h-9 w-full min-w-0 rounded-md border bg-background px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:border-neutral-600 dark:bg-[#23272f]",
          "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[1px]",
          "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
          // Use start/end padding so icons are mirrored correctly in RTL
          hasStartIcon ? (isRtl ? "pr-10" : "pl-10") : "",
          hasEndIcon ? (isRtl ? "pl-10" : "pr-10") : "",
          className
        )}
        onChange={handleInputChange}
        inputMode={isNumberType ? "numeric" : undefined}
        {...props}
      />
      
      {/* Right Icon or Password Toggle */}
      {hasEndIcon && (
        <div className={cn(
          "absolute inset-y-0 flex items-center",
          isRtl ? 'left-0 pl-3' : 'right-0 pr-3'
        )}>
          {isPasswordType && !isRtl ? (
            <button
              type="button"
              onClick={togglePasswordVisibility}
              className="text-sm leading-5 text-primary hover:text-primary/80 transition-colors duration-200"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          ) : (
            <div className="text-primary pointer-events-none">
              {endIconNode}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export { Input }
