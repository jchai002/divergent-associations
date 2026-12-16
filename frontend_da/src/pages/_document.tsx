// src/pages/_document.tsx
import Document, {
  DocumentContext,
  Html,
  Head,
  Main,
  NextScript,
} from 'next/document';
import { ServerStyleSheet } from 'styled-components';

export default class MyDocument extends Document {
  static async getInitialProps(ctx: DocumentContext) {
    const sheet = new ServerStyleSheet();
    const originalRenderPage = ctx.renderPage;

    try {
      ctx.renderPage = () =>
        originalRenderPage({
          enhanceApp: (App) => (props) =>
            sheet.collectStyles(<App {...props} />),
        });

      const initialProps = await Document.getInitialProps(ctx);
      return {
        ...initialProps,
        styles: (
          <>
            {initialProps.styles}
            {sheet.getStyleElement()}
          </>
        ),
      };
    } finally {
      sheet.seal();
    }
  }

  render() {
    return (
      <Html lang='en'>
        <Head>
          <meta name='description' content='Divergent Associations - An interactive platform that explores, compares, and builds your creativity with large language models (LLMs). Test your creative potential against AI.' />
          <meta name='keywords' content='AI, creativity, LLM, large language models, human-AI collaboration, Divergent Associations, education, interactive exercise' />
          <meta property='og:title' content='Divergent Associations' />
          <meta property='og:description' content='An interactive platform that explores, compares, and builds your creativity with large language models.' />
          <meta property='og:type' content='website' />
          <meta property='og:url' content={process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3001'} />
          <meta name='twitter:card' content='summary' />
          <meta name='twitter:title' content='Divergent Associations' />
          <meta name='twitter:description' content='An interactive platform that explores, compares, and builds your creativity with large language models.' />
        </Head>
        <body>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}
