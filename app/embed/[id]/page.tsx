import { notFound } from "next/navigation";
import { supported } from "@/lib/embed";
import { Embed } from "@/components/Widgets";
export const metadata = {
  robots: { index: false, follow: false },
  title: "BASIS calculator widget",
};
export function generateStaticParams() {
  return supported.map((id) => ({ id }));
}
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!supported.includes(id)) notFound();
  return <Embed id={id} />;
}
