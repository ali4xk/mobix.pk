from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.models.message import Message
from app.models.user import User
from app.models.listing import Listing

messages_bp = Blueprint("messages", __name__)

@messages_bp.route("", methods=["POST"])
@jwt_required()
def send_message():
    user_id = int(get_jwt_identity())
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(error="Message required"), 400

    receiver_id = data.get("receiver_id")
    listing_id = data.get("listing_id")
    content = data.get("content")

    if type(receiver_id) is not int or type(listing_id) is not int or not isinstance(content, str):
        return jsonify(error="Invalid message"), 400
    content = content.strip()
    if "\x00" in content or not (0 < receiver_id <= 2147483647 and 0 < listing_id <= 2147483647 and 0 < len(content) <= 2000):
        return jsonify({"error": "receiver_id, listing_id and content are required"}), 400

    if str(receiver_id) == str(user_id):
        return jsonify({"error": "You cannot message yourself"}), 400

    listing = db.session.get(Listing, listing_id)
    if not listing or listing.status == "removed":
        return jsonify({"error": "Listing not found"}), 404

    if listing.user_id not in (user_id, receiver_id):
        return jsonify(error="Conversation must include the seller"), 403
    if listing.user_id == user_id and not Message.query.filter_by(
        listing_id=listing.id, sender_id=receiver_id, receiver_id=listing.user_id
    ).first():
        return jsonify(error="Only buyers can start conversations"), 403
    if listing.status != "active" and not Message.query.filter(
        Message.listing_id == listing.id, Message.sender_id.in_([user_id, receiver_id]),
        Message.receiver_id.in_([user_id, receiver_id])
    ).first():
        return jsonify(error="Listing is no longer active"), 400

    receiver = db.session.get(User, receiver_id)
    if not receiver:
        return jsonify({"error": "Receiver not found"}), 404

    message = Message(
        sender_id=user_id,
        receiver_id=receiver_id,
        listing_id=listing_id,
        content=content
    )

    db.session.add(message)
    db.session.commit()

    return jsonify({"message": "Message sent successfully", "message_id": message.id}), 201


@messages_bp.route("/conversations", methods=["GET"])
@jwt_required()
def get_conversations():
    user_id = int(get_jwt_identity())

    other_id = db.case((Message.sender_id == user_id, Message.receiver_id),
                       else_=Message.sender_id)
    ranked = db.session.query(
        Message.id.label("message_id"),
        other_id.label("other_id"),
        db.func.row_number().over(
            partition_by=(Message.listing_id, other_id),
            order_by=(Message.created_at.desc(), Message.id.desc())
        ).label("position")
    ).filter((Message.sender_id == user_id) | (Message.receiver_id == user_id)).subquery()

    # Read one message per conversation, including the names shown in the inbox.
    rows = db.session.query(Message, User.name, Listing.title, ranked.c.other_id).join(
        ranked, Message.id == ranked.c.message_id
    ).join(User, User.id == ranked.c.other_id).join(
        Listing, Listing.id == Message.listing_id
    ).filter(ranked.c.position == 1).order_by(Message.created_at.desc(), Message.id.desc())
    conversations = [{
        "listing_id": msg.listing_id,
        "listing_title": title,
        "other_user_id": other_user_id,
        "other_user_name": name,
        "last_message": msg.content,
        "is_read": msg.is_read,
        "created_at": msg.created_at.isoformat() + "Z"
    } for msg, name, title, other_user_id in rows]

    return jsonify({"conversations": conversations}), 200


@messages_bp.route("/<int:listing_id>/<int:other_user_id>", methods=["GET"])
@jwt_required()
def get_thread(listing_id, other_user_id):
    user_id = int(get_jwt_identity())

    messages = Message.query.filter(
        Message.listing_id == listing_id,
        (
            (Message.sender_id == user_id) & (Message.receiver_id == other_user_id) |
            (Message.sender_id == other_user_id) & (Message.receiver_id == user_id)
        )
    ).order_by(Message.created_at.asc(), Message.id.asc()).all()

    for msg in messages:
        if str(msg.receiver_id) == str(user_id) and not msg.is_read:
            msg.is_read = True

    thread = []
    for msg in messages:
        thread.append({
            "id": msg.id,
            "sender_id": msg.sender_id,
            "receiver_id": msg.receiver_id,
            "content": msg.content,
            "is_read": msg.is_read,
            "created_at": msg.created_at.isoformat() + "Z"
        })

    if db.session.dirty:
        db.session.commit()
    return jsonify({"messages": thread}), 200
