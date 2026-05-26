from flask import Blueprint, jsonify, request


class StripeRoutes:
    """Registra las rutas /stripe manteniendo compatibilidad con el frontend."""

    def __init__(self, stripe_service):
        self.stripe_service = stripe_service
        self.blueprint = Blueprint("stripe", __name__, url_prefix="/stripe")
        self._register()

    def _register(self):
        self.blueprint.add_url_rule("/create-checkout", view_func=self.create_checkout, methods=["POST"])
        self.blueprint.add_url_rule("/session/<session_id>", view_func=self.retrieve_session, methods=["GET"])
        self.blueprint.add_url_rule("/webhook", view_func=self.webhook, methods=["POST"])

    def create_checkout(self):
        try:
            return jsonify(self.stripe_service.create_checkout_session(request.get_json(silent=True) or {}))
        except ValueError as error:
            return jsonify({"error": str(error)}), 400

    def retrieve_session(self, session_id):
        return jsonify(self.stripe_service.retrieve_session(session_id))

    def webhook(self):
        signature = request.headers.get("stripe-signature")
        try:
            event = self.stripe_service.construct_webhook_event(request.get_data(), signature)
        except Exception as error:
            return jsonify({"error": f"Webhook invalido: {error}"}), 400

        return jsonify(self.stripe_service.process_webhook(event))
