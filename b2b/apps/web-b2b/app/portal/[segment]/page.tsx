import { SegmentPortal } from "./SegmentPortal";

export default async function SegmentPage({ params }: { params: Promise<{ segment: string }> }) {
  const { segment } = await params;
  return <SegmentPortal code={segment} />;
}
