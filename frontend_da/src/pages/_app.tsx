import type { AppProps } from 'next/app';
import { I18nextProvider } from 'react-i18next';
import { Libre_Franklin } from 'next/font/google';
import i18n from '~/i18n';
import Layout from '~/components/common/Layout';
import { NotificationProvider } from '~/contexts/NotificationContext';
import { AuthProvider } from '~/contexts/AuthContext';
import { SessionProvider } from '~/contexts/SessionContext';
import { ThemeChoiceProvider } from '~/contexts/ThemeChoiceContext';
import AuthGuard from '~/components/common/AuthGuard';

const libreFranklin = Libre_Franklin({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
});

function App({ Component, pageProps }: AppProps) {
  return (
    <I18nextProvider i18n={i18n}>
      <ThemeChoiceProvider>
        <main className={libreFranklin.className}>
          <NotificationProvider>
            <AuthProvider>
              <SessionProvider>
                <Layout>
                  <AuthGuard>
                    <Component {...pageProps} />
                  </AuthGuard>
                </Layout>
              </SessionProvider>
            </AuthProvider>
          </NotificationProvider>
        </main>
      </ThemeChoiceProvider>
    </I18nextProvider>
  );
}

export default App;
