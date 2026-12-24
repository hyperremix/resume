import { createFileRoute } from '@tanstack/react-router';

// The way in: he waits by the road until the visitor has picked a version
export const Route = createFileRoute('/$locale/_stage/')({ component: () => null });
