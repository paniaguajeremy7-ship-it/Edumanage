from datetime import datetime, timezone
from urllib.parse import quote
from urllib.request import Request, urlopen
from urllib.error import HTTPError
import json


class SupabaseRestClient:
    """Cliente mínimo para PostgREST usando la service role key del backend."""

    def __init__(self, config):
        self.config = config

    @property
    def is_configured(self):
        return self.config.supabase_configured

    def request(self, path, method="GET", payload=None):
        if not self.is_configured:
            raise RuntimeError("Faltan SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en apps/api/.env")

        body = None if payload is None else json.dumps(payload).encode("utf-8")
        request = Request(
            f"{self.config.supabase_url.rstrip('/')}/rest/v1/{path}",
            data=body,
            method=method,
            headers={
                "apikey": self.config.supabase_service_role_key,
                "Authorization": f"Bearer {self.config.supabase_service_role_key}",
                "Content-Type": "application/json",
                "Prefer": "return=representation",
            },
        )

        try:
            with urlopen(request, timeout=20) as response:
                text = response.read().decode("utf-8")
        except HTTPError as error:
            text = error.read().decode("utf-8")
            try:
                details = json.loads(text)
            except json.JSONDecodeError:
                details = {}
            message = details.get("message") or details.get("hint") or f"Supabase REST error {error.code}"
            raise RuntimeError(message) from error

        return json.loads(text) if text else None

    def update_transaction_by_enrollment(self, inscripcion_id, payload):
        path = f"transacciones?inscripcion_id=eq.{quote(str(inscripcion_id), safe='')}"
        records = self.request(path, method="PATCH", payload=payload)
        return records[0] if records else None

    def log_payment_event(self, payload):
        records = self.request(
            "notificacion_logs",
            method="POST",
            payload={
                "tipo": "STRIPE_EVENT",
                "destinatario": payload.get("customer_email") or "sistema",
                "concepto": payload.get("type"),
                "estado": "enviado",
                "provider_message_id": payload.get("id"),
                "metadata": payload,
            },
        )
        return records[0] if records else None

    @staticmethod
    def now_iso():
        return datetime.now(timezone.utc).isoformat()
