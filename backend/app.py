from flask import Flask, jsonify, make_response, request
import logging

from backend.config import AppConfig
from backend.routes.admin_routes import AdminRoutes
from backend.routes.stripe_routes import StripeRoutes
from backend.services.admin_service import AdminService
from backend.services.stripe_service import StripeService
from backend.services.supabase_rest import SupabaseRestClient


class EduManageBackend:
    """Main Flask backend application."""

    def __init__(self, config=None):
        self.config = config or AppConfig()
        self.supabase = SupabaseRestClient(self.config)
        self.stripe = StripeService(self.config, self.supabase)
        self.admin = AdminService(self.supabase)
        self.app = Flask(__name__)
        self._configure()
        self._register_routes()

    def _configure(self):
        logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")

        @self.app.before_request
        def handle_preflight():
            if request.method == "OPTIONS":
                return self._cors_response(make_response("", 204))
            return None

        @self.app.after_request
        def add_headers(response):
            response.headers["X-Content-Type-Options"] = "nosniff"
            response.headers["X-Frame-Options"] = "DENY"
            response.headers["Referrer-Policy"] = "no-referrer"
            return self._cors_response(response)

        @self.app.errorhandler(Exception)
        def handle_error(error):
            self.app.logger.exception(error)
            return jsonify({"error": str(error) or "Error interno"}), 500

    def _cors_response(self, response):
        response.headers["Access-Control-Allow-Origin"] = self.config.cors_origin
        response.headers["Access-Control-Allow-Credentials"] = "true"
        response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization, stripe-signature"
        response.headers["Access-Control-Allow-Methods"] = "GET, POST, PATCH, PUT, DELETE, OPTIONS"
        return response

    def _register_routes(self):
        @self.app.get("/health")
        def health():
            return jsonify(
                {
                    "ok": True,
                    "service": "edumanage-backend",
                    "stripeConfigured": self.config.stripe_configured,
                    "supabaseConfigured": self.config.supabase_configured,
                }
            )

        self.app.register_blueprint(StripeRoutes(self.stripe).blueprint)
        self.app.register_blueprint(AdminRoutes(self.admin).blueprint)

        @self.app.errorhandler(404)
        def not_found(_error):
            return jsonify({"error": f"Ruta no encontrada: {request.method} {request.path}"}), 404

    def status_lines(self):
        frontend_url = self.config.cors_origin or "http://localhost:3000"
        return [
            "Backend EduManage encendido",
            f"Backend API: http://localhost:{self.config.port}",
            f"Pagina principal: {frontend_url}",
            f"Pagina administracion: {frontend_url}/admin",
            f"Health: http://localhost:{self.config.port}/health",
            "Rutas: /stripe/create-checkout, /stripe/session/<id>, /stripe/webhook",
            "Admin SaaS: /admin/register, /admin/users, /admin/invite-user",
            f"Supabase: {'configurado' if self.config.supabase_configured else 'sin configurar'}",
            f"Stripe: {'configurado' if self.config.stripe_configured else 'sin configurar'}",
        ]

    def run(self):
        for line in self.status_lines():
            print(line, flush=True)
        self.app.run(host="0.0.0.0", port=self.config.port)


def create_app():
    return EduManageBackend().app
