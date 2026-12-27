from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.models.listing import Listing, ListingImage
from app.utils import upload_image

listings_bp = Blueprint("listings", __name__)

VALID_CATEGORIES = [
    "mobile", "accessory", "laptop", "tablet", "gaming", "computer",
    "audio", "wearable", "camera", "tv", "appliance", "other",
]
VALID_CONDITIONS = ["Like New", "Excellent", "Good", "Fair", "For Parts"]


def whole_number(value, minimum=0, maximum=2147483647):
    digits = str(value)
    if not digits.isascii() or not digits.isdecimal() or len(digits) > 10:
        raise ValueError
    number = int(digits)
    if not minimum <= number <= maximum:
        raise ValueError
    return number


def listing_fields(data, partial=False):
    fields = {}
    for key, limit in (("title", 200), ("brand", 100), ("model", 100), ("city", 100),
                       ("condition", 20), ("category", 50), ("description", 10000)):
        if key not in data and (partial or key == "description"):
            continue
        value = data.get(key)
        if not isinstance(value, str) or len(value.strip()) > limit or (key != "description" and not value.strip()):
            raise ValueError(f"Invalid {key}")
        fields[key] = value.strip()
    if "category" in fields and fields["category"] not in VALID_CATEGORIES:
        raise ValueError("Invalid category")
    if "condition" in fields and fields["condition"] not in VALID_CONDITIONS:
        raise ValueError("Invalid condition")
    if not partial or "price" in data:
        try:
            fields["price"] = whole_number(data.get("price"), 1)
        except ValueError:
            raise ValueError("Enter a positive whole price in PKR") from None
    return fields


@listings_bp.route("", methods=["POST"])
@jwt_required()
def create_listing():
    user_id = get_jwt_identity()

    try:
        fields = listing_fields(request.form)
    except ValueError as error:
        return jsonify(error=str(error)), 400

    images = request.files.getlist("images")
    if len(images) < 2:
        return jsonify({"error": "At least 2 images are required"}), 400

    listing = Listing(user_id=int(user_id), **fields)

    db.session.add(listing)
    db.session.flush()

    for i, image in enumerate(images):
        url = upload_image(image)
        listing_image = ListingImage(
            listing_id=listing.id,
            image_url=url,
            is_primary=(i == 0)
        )
        db.session.add(listing_image)

    db.session.commit()

    return jsonify({"message": "Listing created successfully", "listing_id": listing.id}), 201


@listings_bp.route("", methods=["GET"])
def get_listings():
    category = request.args.get("category")
    city = request.args.get("city")
    condition = request.args.get("condition")
    min_price = request.args.get("min_price")
    max_price = request.args.get("max_price")
    search = request.args.get("search")
    try:
        page = whole_number(request.args.get("page", 1), 1, 1000000)
        per_page = whole_number(request.args.get("per_page", 20), 1, 100)
        low = whole_number(min_price or 0)
        high = whole_number(max_price or 2147483647)
        if low > high:
            return jsonify(error="Minimum price exceeds maximum price"), 400
    except ValueError:
        return jsonify(error="Invalid price or page number"), 400

    query = Listing.query.filter_by(status="active")

    if category:
        query = query.filter_by(category=category)
    if city:
        query = query.filter_by(city=city)
    if condition:
        query = query.filter_by(condition=condition)
    if min_price:
        query = query.filter(Listing.price >= low)
    if max_price:
        query = query.filter(Listing.price <= high)
    if search:
        search = search.strip()
        query = query.filter(
            Listing.title.ilike(f"%{search}%") |
            Listing.brand.ilike(f"%{search}%") |
            Listing.model.ilike(f"%{search}%")
        )

    query = query.order_by(Listing.created_at.desc(), Listing.id.desc())
    pagination = query.paginate(page=page, per_page=per_page, error_out=False)

    listings = []
    for listing in pagination.items:
        primary_image = ListingImage.query.filter_by(listing_id=listing.id, is_primary=True).first()
        listings.append({
            "id": listing.id,
            "title": listing.title,
            "brand": listing.brand,
            "model": listing.model,
            "price": listing.price,
            "condition": listing.condition,
            "category": listing.category,
            "city": listing.city,
            "image": primary_image.image_url if primary_image else None,
            "created_at": listing.created_at.isoformat()
        })

    return jsonify({
        "listings": listings,
        "total": pagination.total,
        "pages": pagination.pages,
        "current_page": page
    }), 200


@listings_bp.route("/my", methods=["GET"])
@jwt_required()
def get_my_listings():
    user_id = get_jwt_identity()
    listings = Listing.query.filter_by(user_id=int(user_id)).filter(Listing.status != "removed").order_by(Listing.created_at.desc(), Listing.id.desc()).all()

    result = []
    for listing in listings:
        primary_image = ListingImage.query.filter_by(listing_id=listing.id, is_primary=True).first()
        result.append({
            "id": listing.id,
            "title": listing.title,
            "brand": listing.brand,
            "model": listing.model,
            "price": listing.price,
            "condition": listing.condition,
            "category": listing.category,
            "city": listing.city,
            "status": listing.status,
            "image": primary_image.image_url if primary_image else None,
            "created_at": listing.created_at.isoformat()
        })

    return jsonify({"listings": result}), 200


@listings_bp.route("/<int:listing_id>", methods=["GET"])
def get_listing(listing_id):
    listing = Listing.query.get_or_404(listing_id)

    if listing.status == "removed":
        return jsonify(error="Listing not found"), 404
    images = ListingImage.query.filter_by(listing_id=listing.id).order_by(
        ListingImage.is_primary.desc(), ListingImage.id
    ).all()

    return jsonify({
        "id": listing.id,
        "title": listing.title,
        "brand": listing.brand,
        "model": listing.model,
        "price": listing.price,
        "condition": listing.condition,
        "category": listing.category,
        "city": listing.city,
        "description": listing.description,
        "status": listing.status,
        "seller_id": listing.user_id,
        "seller_name": listing.seller.name,
        "images": [img.image_url for img in images],
        "created_at": listing.created_at.isoformat()
    }), 200


@listings_bp.route("/<int:listing_id>", methods=["PUT"])
@jwt_required()
def update_listing(listing_id):
    user_id = get_jwt_identity()
    listing = Listing.query.get_or_404(listing_id)

    if str(listing.user_id) != str(user_id):
        return jsonify({"error": "Unauthorized"}), 403

    data = request.get_json(silent=True)
    if not isinstance(data, dict) or listing.status == "removed":
        return jsonify(error="Listing cannot be updated"), 400
    try:
        changes = listing_fields(data, partial=True)
    except ValueError as error:
        return jsonify(error=str(error)), 400
    if "status" in data:
        if data["status"] not in ("active", "sold"):
            return jsonify(error="Invalid status"), 400
        changes["status"] = data["status"]
    for field, value in changes.items():
        setattr(listing, field, value)

    db.session.commit()

    return jsonify({"message": "Listing updated successfully"}), 200


@listings_bp.route("/<int:listing_id>", methods=["DELETE"])
@jwt_required()
def delete_listing(listing_id):
    user_id = get_jwt_identity()
    listing = Listing.query.get_or_404(listing_id)

    if str(listing.user_id) != str(user_id):
        return jsonify({"error": "Unauthorized"}), 403

    listing.status = "removed"
    db.session.commit()

    return jsonify({"message": "Listing deleted successfully"}), 200
