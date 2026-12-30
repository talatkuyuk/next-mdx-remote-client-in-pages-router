import type { NextApiHandler } from "next";
import {
  serialize,
  type SerializeOptions,
} from "next-mdx-remote-client/serialize";
import { readingTime } from "reading-time-estimator";

import type { Frontmatter, Scope } from "@/types";
import { getMarkdownExtension, omitErrorDetails } from "@/utils";
import { getSource } from "@/utils/file";
import { plugins } from "@/utils/mdx";

const handler: NextApiHandler = async (request, response) => {
  const file = "test-toc.mdx";
  const format = getMarkdownExtension(file);
  const source = await getSource(file);

  if (!source) {
    return response.status(404).json({
      error: { name: "Error", message: "The source could not found !" },
    });
  }

  const options: SerializeOptions<Scope> = {
    disableImports: true,
    parseFrontmatter: true,
    scope: { readingTime: readingTime(source, { wordsPerMinute: 100 }).text },
    vfileDataIntoScope: ["toc"], // the "rehype-flexible-toc" plugin produces vfile.data.toc
    mdxOptions: {
      format,
      ...plugins,
    },
  };

  const mdxSource = await serialize<Frontmatter, Scope>({
    source,
    options,
  });

  response.status(200).json(omitErrorDetails(mdxSource));
};

export default handler;
