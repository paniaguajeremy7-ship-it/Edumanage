from datetime import datetime, timezone
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import Request, urlopen
import json


class SupabaseRestClient:
    """Small PostgREST client using the backend service role key."""

    def __init__(self, config):
        self.config = config

    @property
    def is_configured(self):
        return self.config.supabase_configured

    def request(self, path, method="GET", payload=None):
        if not self.is_configured:
            raise RuntimeError("Faltan SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en backend/.env")

        body = None if payload is None else json.dumps(payload).encode("utf-8")
        request = Request(
            f"{self.config.supabase_url.rstrip('/')}/rest/v1/{path}",
            data=body,
            method=method,
            headers={
                "apikey": self.config.supabase_service_role_key,
                "Authorization": f"Bearer {self.config.supabase_service_role_key}",
                "Content-Type": "application/json",
                "Prefer": "return=representation,resolution=merge-duplicates",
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

    def auth_request(self, path, method="GET", payload=None, bearer_token=None):
        if not self.is_configured:
            raise RuntimeError("Faltan SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en backend/.env")

        body = None if payload is None else json.dumps(payload).encode("utf-8")
        authorization = f"Bearer {bearer_token}" if bearer_token else f"Bearer {self.config.supabase_service_role_key}"
        request = Request(
            f"{self.config.supabase_url.rstrip('/')}/auth/v1/{path}",
            data=body,
            method=method,
            headers={
                "apikey": self.config.supabase_service_role_key,
                "Authorization": authorization,
                "Content-Type": "application/json",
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
            message = details.get("msg") or details.get("message") or f"Supabase Auth error {error.code}"
            raise RuntimeError(message) from error

        return json.loads(text) if text else None

    def get_user_from_token(self, token):
        if not token:
            raise PermissionError("Falta token de autenticacion")
        return self.auth_request("user", bearer_token=token)

    def get_profile(self, user_id):
        records = self.request(f"profiles?id=eq.{quote(str(user_id), safe='')}&select=*", method="GET")
        return records[0] if records else None

    def has_admin_profiles(self):
        records = self.request("profiles?role_id=in.(admin,director)&select=id&limit=1", method="GET")
        return bool(records)

    def get_branch_by_code(self, code):
        branch_code = quote(str(code).strip(), safe="")
        select = "id,nombre,codigo,organizacion_id,estado"
        records = self.request(
            f"sucursales?codigo=eq.{branch_code}&estado=eq.activa&select={quote(select, safe='(),:*')}&limit=1",
            method="GET",
        )
        return records[0] if records else None

    def require_admin_profile(self, token):
        auth_user = self.get_user_from_token(token)
        profile = self.get_profile(auth_user.get("id"))
        if not profile or profile.get("role_id") not in ("admin", "director"):
            raise PermissionError("No tienes permisos para administrar este tenant")
        return auth_user, profile

    def create_auth_user(self, email, password, metadata):
        return self.auth_request(
            "admin/users",
            method="POST",
            payload={
                "email": email,
                "password": password,
                "email_confirm": True,
                "user_metadata": metadata,
            },
        )

    def upsert_profile(self, payload):
        records = self.request("profiles?on_conflict=id", method="POST", payload=payload)
        return records[0] if records else None

    def upsert_user_role(self, payload):
        records = self.request("usuario_roles?on_conflict=usuario_id,role_id,sucursal_id", method="POST", payload=payload)
        return records[0] if records else None

    def create_invitation(self, payload):
        records = self.request("tenant_invitations", method="POST", payload=payload)
        return records[0] if records else None

    def list_tenant_users(self, organizacion_id):
        select = "id,email,nombre,role_id,organizacion_id,sucursal_id,estado,created_at,sucursales:sucursal_id(id,nombre,codigo)"
        path = f"profiles?organizacion_id=eq.{quote(str(organizacion_id), safe='')}&select={quote(select, safe='(),:*')}&order=created_at.desc"
        return self.request(path, method="GET") or []

    def list_tenant_invitations(self, organizacion_id):
        select = "id,email,nombre,role_id,organizacion_id,sucursal_id,estado,fecha_creacion,sucursales:sucursal_id(id,nombre,codigo)"
        path = f"tenant_invitations?organizacion_id=eq.{quote(str(organizacion_id), safe='')}&select={quote(select, safe='(),:*')}&order=fecha_creacion.desc"
        return self.request(path, method="GET") or []

    def log_audit(self, payload):
        records = self.request("auditoria_logs", method="POST", payload=payload)
        return records[0] if records else None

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
