import Head from "next/head";
import {
  serialize,
  type SerializeOptions,
  type SerializeResult,
} from "next-mdx-remote-client/serialize";
import { hydrate, MDXProvider } from "next-mdx-remote-client";
import { readingTime } from "reading-time-estimator";

import type { Frontmatter, Scope } from "@/types";
import { getMarkdownExtension, omitErrorDetails } from "@/utils";
import { plugins } from "@/utils/mdx";
import { expect } from "@/utils/expect";
import { getSource } from "@/utils/file";
import { components } from "@/mdxComponents";
import ErrorComponent from "@/components/ErrorComponent";
import DemoStateProvider from "@/contexts/DemoStateProvider";

type Props = {
  mdxSource?: SerializeResult<Frontmatter, Scope>;
};

/**
 * implements MDXProvider and a Context Provider usage
 */
export default function TestPage({ mdxSource }: Props) {
  if (!mdxSource) {
    return <ErrorComponent error="The source could not found !" />;
  }

  if ("error" in mdxSource) {
    return <ErrorComponent error={mdxSource.error} />;
  }

  const { content, mod, error } = hydrate({
    ...mdxSource,
    components,
  });

  // just for testing exports from MDX source, "mod" object refers to the exports from MDX
  // eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
  expect((mod.factorial as Function)?.(mod.num)).toEqual(720);

  return (
    <>
      <Head>
        <title>{mdxSource.frontmatter.title}</title>
      </Head>
      <MDXProvider
        components={{
          ComponentFromOuterProvider: () => {
            return (
              <div className="outer-content">
                <p style={{ color: "darkorange" }}>
                  I am a component coming from outer MDXProvider
                </p>
              </div>
            );
          },
        }}
      >
        <MDXProvider components={components}>
          <DemoStateProvider>
            {error ? <ErrorComponent error={error} /> : content}
          </DemoStateProvider>
        </MDXProvider>
      </MDXProvider>
    </>
  );
}

export async function getStaticProps() {
  const file = "test-context.mdx";
  const format = getMarkdownExtension(file);
  const source = await getSource(file);

  if (!source) return { props: {} };

  const options: SerializeOptions<Scope> = {
    disableImports: true,
    parseFrontmatter: true,
    scope: {
      readingTime: readingTime(source, { wordsPerMinute: 100 }).text,
      props: { foo: "props in scope is working" },
    },
    mdxOptions: {
      format,
      ...plugins,
    },
  };

  const mdxSource = await serialize<Frontmatter, Scope>({
    source,
    options,
  });

  return { props: { mdxSource: omitErrorDetails(mdxSource) } };
}
