from pathlib import Path
import os


class AppConfig:
    """Loads backend settings from env files and process environment."""

    def __init__(self):
        self.base_dir = Path(__file__).resolve().parent
        self.project_dir = self.base_dir.parent

        self._load_env_file(self.project_dir / "apps" / "api" / ".env")
        self._load_env_file(self.base_dir / ".env")
        self._load_env_file(self.project_dir / ".env")

        self.port = int(os.getenv("PORT", "3001"))
        self.cors_origin = os.getenv("CORS_ORIGIN", "http://localhost:3000")
        self.stripe_secret_key = os.getenv("STRIPE_SECRET_KEY", "")
        self.stripe_webhook_secret = os.getenv("STRIPE_WEBHOOK_SECRET", "")
        self.supabase_url = os.getenv("SUPABASE_URL", "")
        self.supabase_service_role_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
        self.admin_setup_code = os.getenv("ADMIN_SETUP_CODE", "")

    @property
    def stripe_configured(self):
        return bool(self.stripe_secret_key)

    @property
    def supabase_configured(self):
        return bool(self.supabase_url and self.supabase_service_role_key)

    def _load_env_file(self, env_path):
        if not env_path.exists():
            return

        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue

            key, value = line.split("=", 1)
            key = key.strip()
            value = value.strip().strip('"').strip("'")
            os.environ.setdefault(key, value)
