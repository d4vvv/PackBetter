import { Card, CardBody, Text } from "@byarcadia-app/aether";

type EmptyStateProps = {
  title: string;
  description?: string;
};

export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <Card isBordered className="mt-3">
      <CardBody>
        <Text weight="semibold">{title}</Text>
        {description ? (
          <Text variant="subhead" color="muted">
            {description}
          </Text>
        ) : null}
      </CardBody>
    </Card>
  );
}
