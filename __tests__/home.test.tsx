import { screen } from "@testing-library/react";
import { expect, test } from "vitest";

import Home from "@/pages/index";

import { expectLink } from "./helpers/expectContent";
import { renderPage } from "./helpers/renderPage";

test("/ page renders", async () => {
  const container = await renderPage(<Home />);

  expect(screen.getByRole("main")).toHaveTextContent(
    "This is a blog application using next-mdx-remote-client in Next.js pages router.",
  );
  expectLink(
    container,
    "npm",
    "https://www.npmjs.com/package/next-mdx-remote-client",
  );
  expectLink(
    container,
    "github",
    "https://github.com/ipikuka/next-mdx-remote-client",
  );
  expectLink(
    container,
    "source code",
    "https://github.com/talatkuyuk/next-mdx-remote-client-in-pages-router",
  );
});
