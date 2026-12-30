import { act, render } from "@testing-library/react";
import type { ReactNode } from "react";

/** Passes the props through JSON, as Next.js does. */
export async function loadProps<T extends { props: object }>(
  result: T | Promise<T>,
): Promise<T["props"]> {
  return JSON.parse(JSON.stringify((await result).props));
}

/** Renders a page, and returns the container. */
export async function renderPage(page: ReactNode) {
  let container!: HTMLElement;

  // async act waits for the lazy loaded components (next/dynamic) as well
  await act(async () => {
    ({ container } = render(page));
  });

  return container;
}
