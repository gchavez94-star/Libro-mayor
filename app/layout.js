import './globals.css';

export const metadata = {
  title: 'Libro Mayor',
  description: 'Finanzas personales — presupuesto y metas de ahorro',
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
