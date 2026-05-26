import secrets
import string


class AdminService:
    """Tenant administration operations protected by Supabase Auth."""

    ALLOWED_STAFF_ROLES = {"director", "encargado", "estudiante", "profesor"}

    def __init__(self, supabase_client):
        self.supabase = supabase_client

    def list_users(self, token):
        _auth_user, profile = self.supabase.require_admin_profile(token)
        organizacion_id = profile.get("organizacion_id")
        if not organizacion_id:
            return {"users": [], "invitations": []}

        return {
            "users": self.supabase.list_tenant_users(organizacion_id),
            "invitations": self.supabase.list_tenant_invitations(organizacion_id),
        }

    def register_staff_user(self, payload):
        role_id = self._canonical_role(payload.get("role_id"))
        email = (payload.get("email") or "").strip().lower()
        nombre = (payload.get("nombre") or "").strip()
        branch_code = (payload.get("codigo_sucursal") or payload.get("codigoSucursal") or "").strip()
        password = payload.get("password") or ""
        password_confirm = payload.get("password_confirm") or payload.get("passwordConfirm") or ""
        setup_code = payload.get("setup_code") or payload.get("setupCode") or ""

        if role_id not in self.ALLOWED_STAFF_ROLES:
            raise ValueError("Este registro es solo para administracion y personal interno")
        if not email:
            raise ValueError("El correo es obligatorio")
        if len(password) < 8:
            raise ValueError("La contrasena debe tener al menos 8 caracteres")
        if password != password_confirm:
            raise ValueError("Las contrasenas no coinciden")
        if not branch_code:
            raise ValueError("El codigo de sucursal es obligatorio")

        has_admins = self.supabase.has_admin_profiles()
        configured_code = self.supabase.config.admin_setup_code
        if has_admins or configured_code:
            if not configured_code or setup_code != configured_code:
                raise PermissionError("Codigo administrativo incorrecto")
        elif role_id != "director":
            raise PermissionError("Primero crea una cuenta director")

        branch = self.supabase.get_branch_by_code(branch_code)
        if not branch:
            raise ValueError("La sucursal indicada no existe o no esta activa")

        organizacion_id = branch.get("organizacion_id")
        sucursal_id = branch.get("id")
        created_user = self.supabase.create_auth_user(
            email,
            password,
            {
                "name": nombre or email,
                "role": role_id,
                "organizacion_id": organizacion_id,
                "sucursal_id": sucursal_id,
            },
        )
        user_id = created_user.get("id")
        profile_record = self.supabase.upsert_profile(
            {
                "id": user_id,
                "email": email,
                "nombre": nombre or email,
                "role_id": role_id,
                "organizacion_id": organizacion_id,
                "sucursal_id": sucursal_id,
                "estado": "activo",
            }
        )
        self.supabase.upsert_user_role(
            {
                "usuario_id": user_id,
                "role_id": role_id,
                "organizacion_id": organizacion_id,
                "sucursal_id": sucursal_id,
                "vigente": True,
            }
        )
        invitation = self.supabase.create_invitation(
            {
                "email": email,
                "nombre": nombre or email,
                "role_id": role_id,
                "organizacion_id": organizacion_id,
                "sucursal_id": sucursal_id,
                "estado": "aceptada",
                "auth_user_id": user_id,
                "fecha_aceptacion": self.supabase.now_iso(),
            }
        )
        self.supabase.log_audit(
            {
                "usuario_id": user_id,
                "organizacion_id": organizacion_id,
                "sucursal_id": sucursal_id,
                "accion": "register_staff_user",
                "entidad": "profiles",
                "entidad_id": user_id,
                "detalle": {"email": email, "role_id": role_id, "branch_code": branch_code},
            }
        )

        return {
            "user": profile_record,
            "invitation": invitation,
            "branch": branch,
        }

    def invite_user(self, token, payload):
        auth_user, profile = self.supabase.require_admin_profile(token)

        role_id = self._canonical_role(payload.get("role_id"))
        email = (payload.get("email") or "").strip().lower()
        nombre = (payload.get("nombre") or "").strip()
        sucursal_id = payload.get("sucursal_id") or profile.get("sucursal_id")
        organizacion_id = profile.get("organizacion_id")
        password = payload.get("password") or self._temporary_password()

        if not organizacion_id:
            raise ValueError("Tu perfil no tiene organizacion asignada")
        if role_id not in self.ALLOWED_STAFF_ROLES:
            raise ValueError("Rol no permitido para invitacion administrativa")
        if not email:
            raise ValueError("El correo es obligatorio")
        if len(password) < 8:
            raise ValueError("La contrasena temporal debe tener al menos 8 caracteres")

        created_user = self.supabase.create_auth_user(
            email,
            password,
            {
                "name": nombre or email,
                "role": role_id,
                "organizacion_id": organizacion_id,
                "sucursal_id": sucursal_id,
            },
        )
        user_id = created_user.get("id")

        profile_record = self.supabase.upsert_profile(
            {
                "id": user_id,
                "email": email,
                "nombre": nombre or email,
                "role_id": role_id,
                "organizacion_id": organizacion_id,
                "sucursal_id": sucursal_id,
                "estado": "activo",
            }
        )
        self.supabase.upsert_user_role(
            {
                "usuario_id": user_id,
                "role_id": role_id,
                "organizacion_id": organizacion_id,
                "sucursal_id": sucursal_id,
                "vigente": True,
            }
        )
        invitation = self.supabase.create_invitation(
            {
                "email": email,
                "nombre": nombre or email,
                "role_id": role_id,
                "organizacion_id": organizacion_id,
                "sucursal_id": sucursal_id,
                "estado": "aceptada",
                "invitado_por": auth_user.get("id"),
                "auth_user_id": user_id,
                "fecha_aceptacion": self.supabase.now_iso(),
            }
        )
        self.supabase.log_audit(
            {
                "usuario_id": auth_user.get("id"),
                "organizacion_id": organizacion_id,
                "sucursal_id": sucursal_id,
                "accion": "invite_user",
                "entidad": "profiles",
                "entidad_id": user_id,
                "detalle": {"email": email, "role_id": role_id},
            }
        )

        return {
            "user": profile_record,
            "invitation": invitation,
            "temporaryPassword": password,
        }

    def update_user_role(self, token, user_id, payload):
        auth_user, profile = self.supabase.require_admin_profile(token)
        role_id = self._canonical_role(payload.get("role_id"))
        sucursal_id = payload.get("sucursal_id") or profile.get("sucursal_id")
        organizacion_id = profile.get("organizacion_id")

        if role_id not in self.ALLOWED_STAFF_ROLES:
            raise ValueError("Rol no permitido")

        existing = self.supabase.get_profile(user_id)
        if not existing:
            raise ValueError("Usuario no encontrado")

        updated = self.supabase.upsert_profile(
            {
                "id": user_id,
                "email": payload.get("email") or existing.get("email"),
                "nombre": payload.get("nombre") or existing.get("nombre"),
                "role_id": role_id,
                "organizacion_id": organizacion_id,
                "sucursal_id": sucursal_id,
                "estado": payload.get("estado") or "activo",
            }
        )
        self.supabase.upsert_user_role(
            {
                "usuario_id": user_id,
                "role_id": role_id,
                "organizacion_id": organizacion_id,
                "sucursal_id": sucursal_id,
                "vigente": True,
            }
        )
        self.supabase.log_audit(
            {
                "usuario_id": auth_user.get("id"),
                "organizacion_id": organizacion_id,
                "sucursal_id": sucursal_id,
                "accion": "update_user_role",
                "entidad": "profiles",
                "entidad_id": user_id,
                "detalle": {"role_id": role_id},
            }
        )
        return updated

    def _temporary_password(self):
        alphabet = string.ascii_letters + string.digits
        return "Edu-" + "".join(secrets.choice(alphabet) for _ in range(12))

    @staticmethod
    def _canonical_role(role_id):
        if role_id == "admin":
            return "director"
        if role_id in {"padres", "padre", "staff", "coordinador", "contable"}:
            return "encargado"
        return role_id
