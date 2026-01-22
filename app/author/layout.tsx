import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Scenario Authoring | Med Dojo',
  description: 'Create and manage training scenarios',
};

export default function AuthorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="min-h-screen bg-background p-4 md:p-8">{children}</div>;
}
