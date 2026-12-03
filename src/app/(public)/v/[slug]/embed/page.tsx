import PublishedViewPage from "@/src/components/viewer/published-view-page";
import {
  parseViewPresentation,
  type ViewPresentationQuery,
} from "@/src/lib/view-presentation";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<ViewPresentationQuery>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const presentation = parseViewPresentation(query ?? {});
  return (
    <PublishedViewPage
      key={`${slug}:${JSON.stringify(query)}`}
      slug={slug}
      embed
      autoSize={query?.sizing === "auto"}
      presentation={{ ...presentation, hideBar: query?.bar !== "full" }}
    />
  );
}
