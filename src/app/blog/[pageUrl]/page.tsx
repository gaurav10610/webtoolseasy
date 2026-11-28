import "./blog.css";
import Link from "next/link";
import fs from "fs";
import path from "path";
import { SocialShareButtons } from "@/components/socialShareButtons";
import { H1Heading } from "@/components/baseComponents/headings";
import { PageMetadata } from "@/components/baseComponents/pageMetadata";
import {
  StructuredData,
  generateArticleSchema,
  generateBreadcrumbSchema,
  generateOrganizationSchema,
} from "@/components/structuredData";
import { ServerMarkdownRenderer } from "@/components/ServerMarkdownRenderer";
import { BlogIds } from "@/types/blog-config";

// Import all blog configs
import { blogConfig as decodingJwtGuide } from "@/data/blog/config/decoding-jwt-comprehensive-guide";
import { blogConfig as pdfToWordGuide } from "@/data/blog/config/pdf-to-word-privacy-guide";
import { blogConfig as restApiJwtGuide } from "@/data/blog/config/rest-api-jwt-authentication-guide";
import { blogConfig as privateImageCompressionGuide } from "@/data/blog/config/private-image-compression-guide";
import { blogConfig as clientSideJsonFormattingGuide } from "@/data/blog/config/client-side-json-formatting-guide";
import { blogConfig as securePasswordGenerationGuide } from "@/data/blog/config/secure-password-generation-guide";
import { blogConfig as privacyFirstPdfToolsGuide } from "@/data/blog/config/privacy-first-pdf-tools-guide";
import { blogConfig as offlineWebToolsGuide } from "@/data/blog/config/offline-web-tools-guide";
import { blogConfig as freeDeveloperToolsGuide } from "@/data/blog/config/free-developer-tools-guide";
import { blogConfig as freeImageEditingToolsGuide } from "@/data/blog/config/free-image-editing-tools-guide";
import { blogConfig as textWritingToolsGuide } from "@/data/blog/config/text-writing-tools-guide";
import { blogConfig as freeCalculatorToolsGuide } from "@/data/blog/config/free-calculator-tools-guide";

const blogConfigs = {
  [BlogIds.DECODING_JWT_COMPREHENSIVE_GUIDE]: decodingJwtGuide,
  [BlogIds.PDF_TO_WORD_PRIVACY_GUIDE]: pdfToWordGuide,
  [BlogIds.REST_API_JWT_AUTHENTICATION_GUIDE]: restApiJwtGuide,
  [BlogIds.PRIVATE_IMAGE_COMPRESSION_GUIDE]: privateImageCompressionGuide,
  [BlogIds.CLIENT_SIDE_JSON_FORMATTING_GUIDE]: clientSideJsonFormattingGuide,
  [BlogIds.SECURE_PASSWORD_GENERATION_GUIDE]: securePasswordGenerationGuide,
  [BlogIds.PRIVACY_FIRST_PDF_TOOLS_GUIDE]: privacyFirstPdfToolsGuide,
  [BlogIds.OFFLINE_WEB_TOOLS_GUIDE]: offlineWebToolsGuide,
  [BlogIds.FREE_DEVELOPER_TOOLS_GUIDE]: freeDeveloperToolsGuide,
  [BlogIds.FREE_IMAGE_EDITING_TOOLS_GUIDE]: freeImageEditingToolsGuide,
  [BlogIds.TEXT_WRITING_TOOLS_GUIDE]: textWritingToolsGuide,
  [BlogIds.FREE_CALCULATOR_TOOLS_GUIDE]: freeCalculatorToolsGuide,
};

export async function generateMetadata(
  props: Readonly<{
    params: Promise<{ [key: string]: string }>;
  }>
) {
  const { pageUrl } = await props.params;
  const blogConfig = Object.values(blogConfigs).find(
    (config) => config.slug === pageUrl
  );

  if (!blogConfig) {
    return {
      title: "Blog Post Not Found",
      description: "The requested blog post could not be found.",
    };
  }

  return blogConfig.metadata;
}

export async function generateStaticParams() {
  return Object.values(blogConfigs).map((config) => ({
    pageUrl: config.slug,
  }));
}

export default async function BlogPage(
  props: Readonly<{
    params: Promise<{ [key: string]: string }>;
  }>
) {
  const { pageUrl } = await props.params;
  const blogConfig = Object.values(blogConfigs).find(
    (config) => config.slug === pageUrl
  );

  if (!blogConfig) {
    return (
      <div className="flex w-full flex-col items-center gap-3 py-12 text-center">
        <h1 className="text-2xl font-bold text-red-600 dark:text-red-400">
          Blog Post Not Found
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          The requested blog post could not be found.
        </p>
        <Link
          href="/blog"
          className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
        >
          Back to Blog
        </Link>
      </div>
    );
  }

  // Read markdown content
  const contentPath = path.join(
    process.cwd(),
    "src/data/blog/content",
    blogConfig.contentFile
  );
  const markdownContent = fs.readFileSync(contentPath, "utf-8");

  // Generate structured data for blog post
  const articleSchema = generateArticleSchema({
    headline: blogConfig.title,
    description: blogConfig.excerpt,
    url: `${process.env.HOSTNAME}/blog/${blogConfig.slug}`,
    image: `${process.env.SCREENSHOTS_BASE_URL}/blog/${blogConfig.slug}.png`,
    datePublished: blogConfig.publishedAt,
    dateModified: blogConfig.updatedAt,
    keywords: blogConfig.tags,
  });

  const breadcrumbSchema = generateBreadcrumbSchema({
    items: [
      { name: "Home", url: process.env.HOSTNAME! },
      { name: "Blog", url: `${process.env.HOSTNAME}/blog` },
      {
        name: blogConfig.title,
        url: `${process.env.HOSTNAME}/blog/${blogConfig.slug}`,
      },
    ],
  });

  const organizationSchema = generateOrganizationSchema();

  return (
    <>
      {/* Structured Data */}
      <StructuredData data={articleSchema} />
      <StructuredData data={breadcrumbSchema} />
      <StructuredData data={organizationSchema} />

      <div className="w-full flex flex-col gap-3 blog-div">
        {/* Blog Header */}
        <H1Heading heading={blogConfig.title} />

        {/* Category and Reading Time */}
        <div className="mb-2 flex flex-wrap items-center gap-3">
          <span className="rounded-full bg-blue-100 px-3 py-0.5 text-xs font-semibold text-blue-800 dark:bg-blue-950/70 dark:text-blue-300">
            {blogConfig.category}
          </span>
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {blogConfig.readingTimeMinutes} min read
          </span>
        </div>

        {/* Author and Date */}
        <PageMetadata
          updatedBy={blogConfig.author}
          updatedAt={blogConfig.updatedAt}
        />

        {/* Social Share */}
        <SocialShareButtons
          pageUrl={`${process.env.HOSTNAME}/blog/${blogConfig.slug}`}
          heading={blogConfig.title}
        />

        {/* Tags */}
        <div className="mb-4 flex flex-wrap gap-2">
          {blogConfig.tags.slice(0, 10).map((tag, index) => (
            <span
              key={`tag-${index}`}
              className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            >
              {tag}
            </span>
          ))}
        </div>

        {/* Markdown Content */}
        <ServerMarkdownRenderer content={markdownContent} />

        {/* Bottom Social Share */}
        <div className="mt-6 border-t border-slate-200 pt-6 dark:border-slate-800">
          <h2 className="mb-2 text-lg font-bold text-slate-900 dark:text-white">
            Share this article
          </h2>
          <SocialShareButtons
            pageUrl={`${process.env.HOSTNAME}/blog/${blogConfig.slug}`}
            heading={blogConfig.title}
          />
        </div>
      </div>
    </>
  );
}
