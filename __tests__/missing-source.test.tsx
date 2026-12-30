import { screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

import Dynamic from "@/pages/test-pages/test-dynamic";
import DynamicHydrate from "@/pages/test-pages/test-dynamic/hydrate";
import { getSource } from "@/utils/file";

import { callApi } from "./helpers/callApi";
import { expectRedError } from "./helpers/expectContent";
import { renderPage } from "./helpers/renderPage";

vi.mock("@/utils/file", () => ({ getSource: vi.fn() }));

const MESSAGE = "The source could not found !";

beforeEach(() => {
  vi.mocked(getSource).mockResolvedValue(undefined);
});

test("/api/mdx-content responds with 404", async () => {
  const response = await callApi();

  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({
    error: { name: "Error", message: MESSAGE },
  });
});

test.each([
  ["MDXClient", Dynamic],
  ["hydrate", DynamicHydrate],
])("test-dynamic, %s: the error is displayed in red", async (_, Page) => {
  vi.stubGlobal("fetch", callApi);

  const container = await renderPage(<Page />);

  await waitFor(() => expectRedError(container, MESSAGE));
  expect(screen.queryByText("Loading the article...")).toBeNull();
});
