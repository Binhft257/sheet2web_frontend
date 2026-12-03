import PublishedViewPage from "@/src/components/viewer/published-view-page";
import {
  parseViewPresentation,
  type ViewPresentationQuery,
} from "@/src/lib/view-presentation";

type PageProps = {
  params: Promise<{
    slug: string;
  }>;
  searchParams?: Promise<ViewPresentationQuery>;
};

export default async function Page({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const query = await searchParams;

  return (
    <PublishedViewPage
      key={`${slug}:${query?.shareToken ?? ""}:${JSON.stringify(query)}`}
      shareToken={query?.shareToken}
      slug={slug}
      presentation={parseViewPresentation(query ?? {})}
    />
  );
}
