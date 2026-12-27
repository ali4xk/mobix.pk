import re

from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, current_user
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError

from app import db
from app.models.user import User
from app.utils import hash_password, verify_password

auth_bp = Blueprint("auth", __name__)


def profile(user):
    return dict(id=user.id, name=user.name, email=user.email,
                phone=user.phone, city=user.city)


def session_response(user, message, status):
    return jsonify(message=message, token=create_access_token(identity=str(user.id)),
                   user=profile(user)), status


def text_field(data, key):
    value = data.get(key)
    return value.strip() if isinstance(value, str) and "\x00" not in value else ""


def phone_number(value):
    number = re.sub(r"[ ()-]", "", value)
    return re.sub(r"^(?:\+92|0092|92)(?=3)", "0", number)


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(error="Registration details are required"), 400
    name = text_field(data, "name")
    city = text_field(data, "city")
    email = text_field(data, "email").lower()
    phone = phone_number(text_field(data, "phone"))
    password = data.get("password")
    if not 1 <= len(name) <= 100 or len(city) > 100:
        return jsonify(error="Enter a name and keep name and city within 100 characters"), 400
    if len(email) > 150 or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        return jsonify(error="Enter a valid email address"), 400
    if not re.fullmatch(r"03[0-9]{9}", phone):
        return jsonify(error="Enter a Pakistani mobile number such as 03001234567"), 400
    if not isinstance(password, str) or not password.strip() or not 8 <= len(password) <= 128:
        return jsonify(error="Use 8 to 128 characters for your password"), 400

    if User.query.filter(func.lower(User.email) == email).first():
        return jsonify(error="Email already registered"), 409
    if User.query.filter(User.phone.in_([phone, "+92"+phone[1:], "92"+phone[1:]])).first():
        return jsonify(error="Phone number already registered"), 409
    user = User(name=name, city=city or None, email=email, phone=phone,
                password_hash=hash_password(password))
    db.session.add(user)
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return jsonify(error="Email or phone already registered"), 409
    return session_response(user, "User registered successfully", 201)


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(error="Email and password are required"), 400
    email = text_field(data, "email")
    password = data.get("password")
    if not email or not isinstance(password, str) or not password:
        return jsonify(error="Email and password are required"), 400
    # Prefer exact matches for existing accounts differing only in case.
    user = User.query.filter_by(email=email).first()
    if not user:
        matches = User.query.filter(func.lower(User.email) == email.lower()).limit(2).all()
        user = matches[0] if len(matches) == 1 else None
    if not user or not verify_password(password, user.password_hash):
        return jsonify(error="Invalid email or password"), 401
    return session_response(user, "Login successful", 200)


@auth_bp.get("/me")
@jwt_required()
def me():
    return jsonify(**profile(current_user), cnic_verified=current_user.cnic_verified,
                   created_at=current_user.created_at.isoformat())
