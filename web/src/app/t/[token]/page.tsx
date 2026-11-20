import CustomerApp from './CustomerApp';

export const dynamic = 'force-dynamic';

export default async function TablePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <CustomerApp mode={{ kind: 'table', token }} />;
}
