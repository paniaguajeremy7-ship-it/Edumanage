from flask import Blueprint, jsonify, request


class AdminRoutes:
    """Protected SaaS tenant admin routes."""

    def __init__(self, admin_service):
        self.admin_service = admin_service
        self.blueprint = Blueprint("admin", __name__, url_prefix="/admin")
        self._register()

    def _register(self):
        self.blueprint.add_url_rule("/register", view_func=self.register_staff_user, methods=["POST"])
        self.blueprint.add_url_rule("/users", view_func=self.list_users, methods=["GET"])
        self.blueprint.add_url_rule("/invite-user", view_func=self.invite_user, methods=["POST"])
        self.blueprint.add_url_rule("/users/<user_id>/role", view_func=self.update_user_role, methods=["PATCH"])

    def _token(self):
        header = request.headers.get("Authorization", "")
        return header.replace("Bearer ", "", 1).strip()

    def list_users(self):
        return jsonify(self.admin_service.list_users(self._token()))

    def register_staff_user(self):
        try:
            return jsonify(self.admin_service.register_staff_user(request.get_json(silent=True) or {}))
        except ValueError as error:
            return jsonify({"error": str(error)}), 400
        except PermissionError as error:
            return jsonify({"error": str(error)}), 403
        except RuntimeError as error:
            return jsonify({"error": str(error)}), 400

    def invite_user(self):
        try:
            return jsonify(self.admin_service.invite_user(self._token(), request.get_json(silent=True) or {}))
        except ValueError as error:
            return jsonify({"error": str(error)}), 400
        except PermissionError as error:
            return jsonify({"error": str(error)}), 403
        except RuntimeError as error:
            return jsonify({"error": str(error)}), 400
        except RuntimeError as error:
            return jsonify({"error": str(error)}), 400

    def update_user_role(self, user_id):
        try:
            return jsonify(self.admin_service.update_user_role(self._token(), user_id, request.get_json(silent=True) or {}))
        except ValueError as error:
            return jsonify({"error": str(error)}), 400
        except PermissionError as error:
            return jsonify({"error": str(error)}), 403
