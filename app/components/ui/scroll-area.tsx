"use client"

import * as React from "react"
import { cn } from "@/app/lib/utils"

const ScrollArea = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { orientation?: "vertical" | "horizontal" | "both" }
>(({ className, children, orientation = "vertical", ...props }, ref) => {
  const scrollClasses = {
    vertical: "overflow-y-auto overflow-x-hidden",
    horizontal: "overflow-x-auto overflow-y-hidden",
    both: "overflow-auto"
  }

  return (
    <div
      ref={ref}
      className={cn("relative", scrollClasses[orientation], className)}
      {...props}
    >
      {children}
    </div>
  )
})
ScrollArea.displayName = "ScrollArea"

export { ScrollArea }
