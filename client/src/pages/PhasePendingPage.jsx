import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Wrench } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { AppShell } from "../components/layout/index.js";
import { Badge, Button, Card } from "../components/ui/index.js";

export function PhasePendingPage({ title, phase, description }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const selectedType = params.get("type");

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <AppShell
      title={title}
      subtitle={`Scheduled for ${phase}`}
      user={user}
      onLogout={handleLogout}
    >
      <Card padding="lg" className="max-w-2xl space-y-4">
        <div className="flex items-center gap-2">
          <Badge variant="outline" mono size="xs" icon={<Wrench className="h-3 w-3" />}>
            {phase}
          </Badge>
          {selectedType && (
            <Badge variant="brand" mono size="xs">
              type: {selectedType}
            </Badge>
          )}
        </div>
        <h2 className="font-display text-3xl tracking-tight text-ink">{title}</h2>
        <p className="text-sm text-ink-secondary leading-relaxed">{description}</p>
        <div className="pt-2">
          <Link to="/dashboard">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
            >
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </Card>
    </AppShell>
  );
}
