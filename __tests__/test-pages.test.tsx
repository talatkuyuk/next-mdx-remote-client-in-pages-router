import { render, screen } from "@testing-library/react";
import type { ComponentType } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import TestPages from "@/pages/test-pages";
import * as Basic from "@/pages/test-pages/test-basic";
import * as BasicHydrate from "@/pages/test-pages/test-basic/hydrate";
import Dynamic from "@/pages/test-pages/test-dynamic";
import DynamicHydrate from "@/pages/test-pages/test-dynamic/hydrate";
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
import { expectIntro, expectRedError } from "./helpers/expectContent";
import {
  expectActiveExports,
  expectComponents,
  expectContext,
  expectDocument,
  expectHello,
  expectMarkdown,
  expectNoBar,
  expectTestToc,
  SYNTAX_ERROR,
} from "./helpers/expectTestPage";
import { mockIdle } from "./helpers/mockIdle";
import { loadProps, renderPage } from "./helpers/renderPage";

type PageModule = {
  default: ComponentType<object>;
  getStaticProps: () => Promise<{ props: object }>;
};

/** the page with "MDXClient", and its equivalent with "hydrate" */
const both = (
  MDXClient: PageModule,
  hydrate: PageModule,
): [name: string, page: PageModule][] => [
  ["MDXClient", MDXClient],
  ["hydrate", hydrate],
];

async function renderTestPage({ default: Page, getStaticProps }: PageModule) {
  return renderPage(<Page {...await loadProps(getStaticProps())} />);
}

test("/test-pages lists the pages", () => {
  render(<TestPages />);

  expect(screen.getByText("Welcome to test pages")).toBeInTheDocument();
  expect(
    Array.from(
      document.querySelectorAll("ul.test-pages a"),
      (link) => `${link.textContent}: ${link.getAttribute("href")}`,
    ),
  ).toEqual([
    "MDXClient: /test-pages/test-basic",
    "hydrate: /test-pages/test-basic/hydrate",
    "MDXClient: /test-pages/test-provider",
    "hydrate: /test-pages/test-provider/hydrate",
    "MDXClient: /test-pages/test-error",
    "hydrate: /test-pages/test-error/hydrate",
    "MDXClient: /test-pages/test-toc",
    "hydrate: /test-pages/test-toc/hydrate",
    "MDXClient: /test-pages/test-markdown",
    "hydrate: /test-pages/test-markdown/hydrate",
    "MDXClient: /test-pages/test-dynamic",
    "hydrate: /test-pages/test-dynamic/hydrate",
    "MDXClientLazy: /test-pages/test-lazy",
    "hydrateLazy: /test-pages/test-lazy/hydrate",
  ]);
});

describe.each(both(Basic, BasicHydrate))("test-basic, %s", (_, page) => {
  test("the content is rendered without the imported component", async () => {
    const container = await renderTestPage(page);

    expectDocument(container);
    expectIntro(container, {
      title: "Test MDX with Disabling Imports/Exports",
      id: "test-mdx-with-disabling-importsexports",
      author: "foofoo",
      readingTime: "4 min read",
    });
    expectHello(container);
    expectNoBar(container);
    await expectComponents(container);
  });
});

describe.each(both(Provider, ProviderHydrate))(
  "test-provider, %s",
  (_, page) => {
    test("the context is consumed, and MDXProvider provides components", async () => {
      const container = await renderTestPage(page);

      expectDocument(container);
      expectIntro(container, {
        title: "Test MDX with Context Consumer",
        id: "test-mdx-with-context-consumer",
        author: "barbar",
        readingTime: "5 min read",
      });
      expectContext(container);
      expectActiveExports(container);
      expect(container.querySelector(".outer-content")).toHaveTextContent(
        "I am a component coming from outer MDXProvider",
      );
      await expectComponents(container);
    });
  },
);

describe.each(both(ErrorPage, ErrorHydrate))("test-error, %s", (_, page) => {
  test("the error is displayed in red", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    const props = await loadProps(page.getStaticProps());

    // the details are logged on the server, and the file paths are not sent to the browser
    expect(consoleError).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining("error compiling MDX"),
    );
    consoleError.mockRestore();
    expect(JSON.stringify(props)).not.toContain(process.cwd());

    expectRedError(await renderPage(<page.default {...props} />), SYNTAX_ERROR);
  });
});

describe.each(both(Toc, TocHydrate))("test-toc, %s", (_, page) => {
  test("the table of contents is rendered", async () => {
    const container = await renderTestPage(page);

    expectDocument(container);
    expectTestToc(container);
    expectActiveExports(container);
    await expectComponents(container);
  });
});

describe.each(both(Markdown, MarkdownHydrate))(
  "test-markdown, %s",
  (_, page) => {
    test("the content is treated as markdown", async () => {
      const container = await renderTestPage(page);

      expectDocument(container);
      expectMarkdown(container);
    });
  },
);

describe.each([
  ["MDXClient", Dynamic],
  ["hydrate", DynamicHydrate],
])("test-dynamic, %s", (_, Page) => {
  const fetchMock = vi.fn(callApi);

  beforeEach(() => {
    fetchMock.mockClear();
    vi.stubGlobal("fetch", fetchMock); // calls the API route directly
  });

  test("the content coming from the API is rendered after loading", async () => {
    render(<Page />);

    expect(screen.getByText("Loading the article...")).toBeInTheDocument();

    await screen.findByText("TABLE OF CONTENTS");
    await screen.findByText("I am a dynamic component");

    expect(fetchMock).toHaveBeenCalledExactlyOnceWith("/api/mdx-content");
    expect(screen.queryByText("Loading the article...")).toBeNull();

    expectDocument(document.body);
    expectIntro(document.body, {
      title: "Test MDX with Table Of Contents",
      id: "test-mdx-with-table-of-contents",
      author: "toctoc",
      readingTime: "5 min read",
    });
    expectTestToc(document.body);
  });
});

describe.each([
  ["MDXClientLazy", Lazy],
  ["hydrateLazy", LazyHydrate],
] as [string, PageModule][])("test-lazy, %s", (_, page) => {
  test("the content is rendered when the browser is idle", async () => {
    const idle = mockIdle();
    const container = await renderTestPage(page);

    expect(container.querySelector("#mdx-layout")).toBeNull();

    await idle.becomeIdle();

    expectDocument(container);
    expectHello(container);
    expectNoBar(container);
    await expectComponents(container);
  });
});
