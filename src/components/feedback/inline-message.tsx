import { Text } from "@byarcadia-app/aether";

type InlineMessageProps = {
  tone: "error" | "success" | "info";
  children: string;
  className?: string;
};

const toneColor: Record<InlineMessageProps["tone"], "danger" | "success" | "muted"> = {
  error: "danger",
  success: "success",
  info: "muted",
};

export function InlineMessage({ tone, children, className }: InlineMessageProps) {
  return (
    <Text variant="subhead" color={toneColor[tone]} className={className}>
      {children}
    </Text>
  );
}
