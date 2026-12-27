from flask import Flask, jsonify
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from werkzeug.exceptions import HTTPException
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_jwt_extended import JWTManager
from flask_cors import CORS
from dotenv import load_dotenv
import os

load_dotenv()

database_url = os.getenv("DATABASE_URL")
if database_url and database_url.startswith("postgres://"):
    database_url = database_url.replace("postgres://", "postgresql://", 1)


db = SQLAlchemy()
migrate = Migrate()
jwt = JWTManager()

def create_app():
    app = Flask(__name__)

    if not database_url or not os.getenv("JWT_SECRET_KEY"):
        raise RuntimeError("Set DATABASE_URL and JWT_SECRET_KEY before starting Mobix")
    app.config["SQLALCHEMY_DATABASE_URI"] = database_url
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY")

    app.config["MAX_CONTENT_LENGTH"] = 42 * 1024 * 1024
    app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {"pool_pre_ping": True}
    defaults = "https://www.mobix.com.pk,https://mobix.com.pk"
    if os.getenv("MOBIX_ENV") == "development":
        defaults += ",http://localhost:5173,http://127.0.0.1:5173"
    origins = [v.strip().rstrip("/") for v in os.getenv("FRONTEND_ORIGINS", defaults).split(",") if v.strip()]
    CORS(app, origins=origins, allow_headers=["Authorization", "Content-Type"])
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)

    from app.routes.auth import auth_bp
    from app.routes.listings import listings_bp
    from app.routes.messages import messages_bp

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(listings_bp, url_prefix="/api/listings")
    app.register_blueprint(messages_bp, url_prefix="/api/messages")

    @app.get("/api/health")
    def health():
        db.session.execute(text("SELECT 1"))
        return jsonify(status="ok")

    @app.errorhandler(SQLAlchemyError)
    def database_error(error):
        db.session.rollback()
        app.logger.error("Database request failed (%s)", type(error).__name__)
        return jsonify(error="Database unavailable. Please try again."), 503

    @app.errorhandler(HTTPException)
    def http_error(error):
        response = error.get_response()
        message = "Photos exceed the upload limit" if error.code == 413 else error.description
        response.data = app.json.dumps({"error": message})
        response.content_type = "application/json"
        return response

    return app


@jwt.user_lookup_loader
def lookup_user(header, payload):
    from app.models.user import User
    identity = payload.get("sub")
    if isinstance(identity, str) and identity.isascii() and identity.isdigit() and len(identity) <= 10:
        if 0 < int(identity) <= 2147483647:
            return db.session.get(User, int(identity))
    return None


@jwt.unauthorized_loader
@jwt.invalid_token_loader
@jwt.expired_token_loader
@jwt.user_lookup_error_loader
def invalid_session(*args):
    return jsonify(error="Please sign in again"), 401
