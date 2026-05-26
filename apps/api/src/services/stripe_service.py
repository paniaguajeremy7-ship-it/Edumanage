import stripe


class StripeService:
    """Encapsula Stripe Checkout y webhooks."""

    def __init__(self, config, supabase_client):
        self.config = config
        self.supabase = supabase_client

    def _client(self):
        if not self.config.stripe_secret_key:
            raise RuntimeError("Falta STRIPE_SECRET_KEY en apps/api/.env")
        stripe.api_key = self.config.stripe_secret_key
        return stripe

    def create_checkout_session(self, data):
        required = ["inscripcionId", "monto", "concepto", "successUrl", "cancelUrl"]
        missing = [field for field in required if not data.get(field)]
        if missing:
            raise ValueError("Faltan campos: inscripcionId, monto, concepto, successUrl, cancelUrl")

        stripe_client = self._client()
        session = stripe_client.checkout.Session.create(
            payment_method_types=["card"],
            line_items=[
                {
                    "price_data": {
                        "currency": "usd",
                        "product_data": {"name": data["concepto"]},
                        "unit_amount": round(float(data["monto"]) * 100),
                    },
                    "quantity": 1,
                }
            ],
            mode="payment",
            success_url=data["successUrl"],
            cancel_url=data["cancelUrl"],
            metadata={"inscripcionId": data["inscripcionId"]},
        )

        return {"id": session.id, "url": session.url}

    def retrieve_session(self, session_id):
        stripe_client = self._client()
        session = stripe_client.checkout.Session.retrieve(session_id)
        customer_details = getattr(session, "customer_details", None) or {}
        return {
            "id": session.id,
            "status": session.payment_status,
            "amountTotal": session.amount_total,
            "customerEmail": customer_details.get("email") if isinstance(customer_details, dict) else getattr(customer_details, "email", None),
        }

    def construct_webhook_event(self, payload, signature):
        stripe_client = self._client()
        if not self.config.stripe_webhook_secret:
            raise RuntimeError("Falta STRIPE_WEBHOOK_SECRET en apps/api/.env")
        return stripe_client.Webhook.construct_event(payload, signature, self.config.stripe_webhook_secret)

    def process_webhook(self, event):
        event_type = event.get("type")
        data_object = event.get("data", {}).get("object", {})

        if event_type == "checkout.session.completed":
            inscripcion_id = data_object.get("metadata", {}).get("inscripcionId")
            if inscripcion_id and self.supabase.is_configured:
                self.supabase.update_transaction_by_enrollment(
                    inscripcion_id,
                    {
                        "estado": "pagado",
                        "fecha_pago": self.supabase.now_iso(),
                        "stripe_session_id": data_object.get("id"),
                    },
                )

        if self.supabase.is_configured:
            customer_details = data_object.get("customer_details") or {}
            self.supabase.log_payment_event(
                {
                    "id": event.get("id"),
                    "type": event_type,
                    "customer_email": customer_details.get("email"),
                    "data": data_object,
                }
            )

        return {"received": True}
