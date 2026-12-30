import { serialize } from "next-mdx-remote-client/serialize";
import { beforeEach, expect, test, vi } from "vitest";

import * as Article from "@/pages/articles/[slug]";
import * as Basic from "@/pages/test-pages/test-basic";
import * as BasicHydrate from "@/pages/test-pages/test-basic/hydrate";
import * as ErrorPage from "@/pages/test-pages/test-error";
import * as ErrorHydrate from "@/pages/test-pages/test-error/hydrate";
import * as Lazy from "@/pages/test-pages/test-lazy";
import * as LazyHydrate from "@/pages/test-pages/test-lazy/hydrate";
import * as Markdown from "@/pages/test-pages/test-markdown";
import * as MarkdownHydrate from "@/pages/test-pages/test-markdown/hydrate";
import * as Provider from "@/pages/test-pages/test-provider";
import * as ProviderHydrate from "@/pages/test-pages/test-provider/hydrate";
import * as Toc from "@/pages/test-pages/test-toc";
import * as TocHydrate from "@/pages/test-pages/test-toc/hydrate";

import { callApi } from "./helpers/callApi";
import { loadProps } from "./helpers/renderPage";

// most of the sources have no error, so the failure is simulated
vi.mock("next-mdx-remote-client/serialize", () => ({ serialize: vi.fn() }));

const STACK = "Error: compile error\n    at /server/path/file.js:1:1";

const consoleError = vi.spyOn(console, "error");

beforeEach(() => {
  consoleError.mockReset().mockImplementation(() => {});
  vi.mocked(serialize).mockResolvedValue({
    frontmatter: { title: "Title" },
    scope: {},
    error: {
      name: "Error",
      message: "compile error",
      stack: STACK,
      cause: { name: "Error", message: "cause", stack: STACK },
    },
  });
});

const params = { slug: "article-about-nextjs-mdx" };

const fromProps =
  (getStaticProps: () => Promise<{ props: object }>) => async () => {
    const props: { mdxSource?: unknown } = await loadProps(getStaticProps());

    return props.mdxSource;
  };

test.each<[string, () => Promise<unknown>]>([
  ["articles/[slug]", fromProps(() => Article.getStaticProps({ params }))],
  ["test-pages/test-basic", fromProps(Basic.getStaticProps)],
  ["test-pages/test-basic/hydrate", fromProps(BasicHydrate.getStaticProps)],
  ["test-pages/test-error", fromProps(ErrorPage.getStaticProps)],
  ["test-pages/test-error/hydrate", fromProps(ErrorHydrate.getStaticProps)],
  ["test-pages/test-lazy", fromProps(Lazy.getStaticProps)],
  ["test-pages/test-lazy/hydrate", fromProps(LazyHydrate.getStaticProps)],
  ["test-pages/test-markdown", fromProps(Markdown.getStaticProps)],
  [
    "test-pages/test-markdown/hydrate",
    fromProps(MarkdownHydrate.getStaticProps),
  ],
  ["test-pages/test-provider", fromProps(Provider.getStaticProps)],
  [
    "test-pages/test-provider/hydrate",
    fromProps(ProviderHydrate.getStaticProps),
  ],
  ["test-pages/test-toc", fromProps(Toc.getStaticProps)],
  ["test-pages/test-toc/hydrate", fromProps(TocHydrate.getStaticProps)],
  ["api/mdx-content", async () => (await callApi()).json()],
])(
  "/%s: only the name and the message of the error are sent to the browser",
  async (_, getMdxSource) => {
    expect(await getMdxSource()).toEqual({
      frontmatter: { title: "Title" },
      scope: {},
      error: { name: "Error", message: "compile error" },
    });

    // the stack is still available on the server
    expect(consoleError).toHaveBeenCalledExactlyOnceWith(STACK);
  },
);
