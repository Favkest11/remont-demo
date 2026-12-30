import '@fontsource-variable/archivo/wdth.css';
import './globals.css';
import { site } from '../config/site';

export default function RootLayout({ children }) {
  const { ink, brand, pale, accent } = site.colors;
  return (
    <html lang="pl" style={{ '--ink': ink, '--brand': brand, '--pale': pale, '--accent': accent }}>
      <body>{children}</body>
    </html>
  );
}
