import { expect, test } from "vitest";

import { callApi } from "../helpers/callApi";

test("/api/mdx-content returns the serialized source", async () => {
  const response = await callApi();

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    compiledSource: expect.any(String),
    frontmatter: expect.objectContaining({
      title: "Test MDX with Table Of Contents",
      author: "toctoc",
    }),
    scope: { readingTime: "5 min read", toc: expect.any(Array) },
  });
});
