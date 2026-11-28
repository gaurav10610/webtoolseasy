import { BlogNavigationConfig } from "@/types/blog-config";
import Link from "next/link";
import { SocialShareButtons } from "./socialShareButtons";
import { H1Heading } from "./baseComponents/headings";
import { PageMetadata } from "@/components/baseComponents/pageMetadata";

const BlogOverviewListItem = ({
  blogPost,
}: Readonly<{
  blogPost: BlogNavigationConfig;
}>) => {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-blue-500/60 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <Link
        href={`/blog/${blogPost.slug}`}
        className="flex flex-1 flex-col no-underline"
      >
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800 dark:bg-blue-950/70 dark:text-blue-300">
            {blogPost.category}
          </span>
          {blogPost.isFeatured && (
            <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-semibold text-purple-800 dark:bg-purple-950/70 dark:text-purple-300">
              Featured
            </span>
          )}
        </div>

        <h2 className="text-lg font-bold leading-snug text-slate-900 transition-colors hover:text-blue-600 dark:text-white dark:hover:text-blue-400">
          {blogPost.title}
        </h2>

        <p className="mt-2 line-clamp-3 flex-1 text-sm text-slate-600 dark:text-slate-300">
          {blogPost.excerpt}
        </p>

        <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-800">
          <PageMetadata
            updatedBy={blogPost.author}
            updatedAt={blogPost.updatedAt}
          />
          <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
            <svg
              className="h-3.5 w-3.5 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>{blogPost.readingTimeMinutes} min read</span>
          </div>
        </div>
      </Link>
    </article>
  );
};

export default async function BlogList({
  blogPosts,
}: Readonly<{ blogPosts: BlogNavigationConfig[] }>) {
  const featuredPosts = blogPosts.filter((post) => post.isFeatured);
  const regularPosts = blogPosts.filter((post) => !post.isFeatured);

  return (
    <div className="flex w-full flex-col gap-8">
      <div className="mx-auto max-w-3xl space-y-3 text-center">
        <H1Heading heading="WebToolsEasy Blog: Expert Guides for Online Web Tools & Technologies" />
        <p className="text-base font-medium text-slate-700 dark:text-slate-200">
          Master modern browser media processing, security practices, and developer productivity techniques
        </p>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Dive into practical guides covering client-side cryptography, JWT inspection, offline utilities, and zero-cloud privacy workflows.
        </p>
        <div className="pt-1 flex justify-center">
          <SocialShareButtons
            pageUrl={`${process.env.HOSTNAME}/blog`}
            heading="WebToolsEasy Blog"
          />
        </div>
      </div>

      {featuredPosts.length > 0 && (
        <section aria-labelledby="featured-blog-heading" className="space-y-4">
          <h2
            id="featured-blog-heading"
            className="text-2xl font-bold text-slate-900 dark:text-white"
          >
            Featured Articles
          </h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {featuredPosts.map((post) => (
              <BlogOverviewListItem key={post.slug} blogPost={post} />
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="all-blog-heading" className="space-y-4">
        <h2
          id="all-blog-heading"
          className="text-2xl font-bold text-slate-900 dark:text-white"
        >
          {featuredPosts.length > 0 ? "All Articles" : "Latest Articles"}
        </h2>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {(featuredPosts.length > 0 ? regularPosts : blogPosts).map((post) => (
            <BlogOverviewListItem key={post.slug} blogPost={post} />
          ))}
        </div>
      </section>

      {blogPosts.length === 0 && (
        <div className="py-12 text-center">
          <p className="text-base font-semibold text-slate-700 dark:text-slate-200">
            No articles found
          </p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Check back soon for new tutorials and technical guides.
          </p>
        </div>
      )}
    </div>
  );
}
