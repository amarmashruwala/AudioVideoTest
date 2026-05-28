import './globals.css';
import { AuthProvider } from '../hooks/useAuth';

export const metadata = {
  title: 'MediaStream SaaS Control Console',
  description: 'Branded multi-tenant dashboard proxying AzuraCast radio & Owncast video services.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          {/* Glowing blur background effects */}
          <div className="background-glow glow-top-right"></div>
          <div className="background-glow glow-bottom-left"></div>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
