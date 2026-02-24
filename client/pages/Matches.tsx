import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getCurrentUser, getUserMatches, getUserById } from '@/lib/auth';
import { Home } from 'lucide-react';

export default function Matches() {
  const [user, setUser] = React.useState<any>(null);
  const [matches, setMatches] = React.useState<any[]>([]);

  React.useEffect(() => {
    const loadData = async () => {
      const u = await getCurrentUser();
      setUser(u);
      if (u) {
        const m = await getUserMatches(u.id);
        setMatches(m);
      } else {
        setMatches([]);
      }
    };
    loadData();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">Matches</h1>
        {(!user) && (
          <Card className="p-6 mb-4">
            <CardContent>
              <p className="text-gray-700">Você precisa entrar para ver seus matches.</p>
            </CardContent>
          </Card>
        )}

        {user && matches.length === 0 && (
          <Card className="p-6 mb-4">
            <CardContent>
              <div className="text-center">
                <Home className="mx-auto mb-4 text-gray-400" />
                <p className="text-gray-700">Nenhum match encontrado ainda.</p>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {matches.map((m, idx) => {
            const property = m.property || m;
            const otherUserId = m.withUserId;
            const [other, setOther] = React.useState<any>(null);

            React.useEffect(() => {
              const loadOther = async () => {
                if (otherUserId) {
                  const o = await getUserById(otherUserId);
                  setOther(o);
                }
              };
              loadOther();
            }, [otherUserId]);

            return (
              <Card key={`${property.id}-${idx}`} className="overflow-hidden">
                <div className="relative">
                  <img
                    src={property.imagem || 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=400&h=300&fit=crop'}
                    alt={property.nome}
                    className="w-full h-48 object-cover"
                  />
                </div>
                <CardContent className="p-6">
                  <h3 className="font-bold text-lg mb-2">{property.nome}</h3>
                  <p className="text-green-600 font-bold mb-2">{property.valor}</p>
                  <p className="text-sm text-gray-600 mb-2">{property.localizacao}</p>
                  <p className="text-sm text-gray-500 mb-4">Com: {other ? other.username : '—'}</p>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => { if (property.link) window.open(property.link, '_blank'); }}>Ver Detalhes</Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
