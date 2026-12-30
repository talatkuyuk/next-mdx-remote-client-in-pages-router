import type { NextApiRequest, NextApiResponse } from "next";

import handler from "@/pages/api/mdx-content";

/** Calls the API route directly, without a server. */
export async function callApi() {
  let status = 0;
  let body: unknown;

  const response = {
    status(code: number) {
      status = code;
      return response;
    },
    json(data: unknown) {
      body = data;
    },
  };

  await handler(
    {} as NextApiRequest,
    response as unknown as NextApiResponse,
  );

  if (!status) throw new Error("The API route sent no response");

  return Response.json(body, { status });
}
