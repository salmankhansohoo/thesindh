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

  const isPasswordType = originalType === "password"
  const isNumberType = originalType === "number"

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword)
  }

  let actualInputType = originalType
  if (isPasswordType) {
    actualInputType = showPassword ? "text" : "password"
  } else if (isNumberType) {
    actualInputType = "text"
  }

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    let valueToProcess = event.target.value;

    if (isNumberType) {
      valueToProcess = valueToProcess.replace(/[^0-9]/g, "");
    }

    if (onChangeProp) {
      const modifiedEvent = Object.assign({}, event, {
        target: Object.assign({}, event.target, { value: valueToProcess }),
        currentTarget: Object.assign({}, event.currentTarget, { value: valueToProcess }),
      });
      onChangeProp(modifiedEvent);
    }
  };

  const startIconNode = leftIcon ?? null;
  let endIconNode = rightIcon ?? null;

  if (isPasswordType) {
    endIconNode = null;
  }

  const hasStartIcon = Boolean(startIconNode);
  const hasEndIcon = Boolean(endIconNode) || isPasswordType;

  return (
    <div className="relative w-full">
      {hasStartIcon && (
        <div className="pointer-events-none absolute inset-y-0 start-0 z-10 flex items-center ps-3">
          <div className="text-muted-foreground">
            {startIconNode}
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
          hasStartIcon && "ps-10",
          hasEndIcon && "pe-10",
          className
        )}
        onChange={handleInputChange}
        inputMode={isNumberType ? "numeric" : undefined}
        {...props}
      />

      {hasEndIcon && (
        <div className="absolute inset-y-0 end-0 flex items-center pe-3">
          {isPasswordType ? (
            <button
              type="button"
              onClick={togglePasswordVisibility}
              className="text-muted-foreground hover:text-foreground transition-colors duration-200"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          ) : (
            <div className="pointer-events-none text-muted-foreground">
              {endIconNode}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export { Input }
