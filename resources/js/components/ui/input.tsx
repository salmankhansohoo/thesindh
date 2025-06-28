import * as React from "react"
import { useState } from "react"
import { Eye, EyeOff } from 'lucide-react'; 

import { cn } from "@/lib/utils"

function Input({ className, type: originalType, onChange: onChangeProp, ...props }: React.ComponentProps<"input">) {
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

  return (
    <div className="relative w-full">
      <input
        type={actualInputType}
        data-slot="input"
        className={cn(
          "border-input text-foreground file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground flex h-9 w-full min-w-0 rounded-md border bg-background px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:border-neutral-600 dark:bg-[#23272f]",
          "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[1px]",
          "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
          isPasswordType ? "pr-10" : "", 
          className
        )}
        onChange={handleInputChange}
        inputMode={isNumberType ? "numeric" : undefined}
        {...props}
      />
      {isPasswordType && (
        <button
          type="button"
          onClick={togglePasswordVisibility}
          className="absolute inset-y-0 right-0 flex items-center pr-3 text-sm leading-5 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          aria-label={showPassword ? "Hide password" : "Show password"}
        >
          {showPassword ? (
            <EyeOff className="h-5 w-5" />
          ) : (
            <Eye className="h-5 w-5" />
          )}
        </button>
      )}
    </div>
  )
}

export { Input }
