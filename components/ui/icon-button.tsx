import * as React from "react"

import { Button } from "./button"

type ButtonProps = React.ComponentProps<typeof Button>
type ButtonVariant = ButtonProps["variant"]

export type IconButtonSize = "sm" | "default" | "lg"

const SIZE_MAP: Record<IconButtonSize, NonNullable<ButtonProps["size"]>> = {
  sm: "icon-sm",
  default: "icon",
  lg: "icon-lg",
}

export interface IconButtonProps
  extends Omit<ButtonProps, "size" | "variant"> {
  "aria-label": string
  size?: IconButtonSize
  variant?: ButtonVariant
}

/**
 * `type="button"` unless a caller says otherwise: inside a form, a button
 * without a type submits it, and copying a command moved a wizard to its next
 * step (MIN-1343). With `asChild` the element is the caller's own.
 */
export function IconButton({
  size = "default",
  variant = "ghost",
  ...props
}: IconButtonProps) {
  return (
    <Button
      {...(props.asChild ? {} : { type: "button" as const })}
      size={SIZE_MAP[size]}
      variant={variant}
      {...props}
    />
  )
}
