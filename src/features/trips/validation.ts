export function validateIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function validateTripInput(args: {
  destination: string;
  startDate: string;
  endDate: string;
}) {
  const destination = args.destination.trim();

  if (destination.length < 2) {
    return "Destination must be at least 2 characters.";
  }

  if (!validateIsoDate(args.startDate) || !validateIsoDate(args.endDate)) {
    return "Dates must be in YYYY-MM-DD format.";
  }

  const start = new Date(`${args.startDate}T00:00:00Z`);
  const end = new Date(`${args.endDate}T00:00:00Z`);

  if (end < start) {
    return "End date must be on or after start date.";
  }

  return null;
}
