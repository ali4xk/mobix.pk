from io import BytesIO
import os

# Cloudinary also supports CLOUDINARY_URL via its default configuration.
import cloudinary.uploader
from PIL import Image, ImageOps
from werkzeug.security import generate_password_hash, check_password_hash


def hash_password(password):
    return generate_password_hash(password)


def verify_password(password, hashed):
    return check_password_hash(hashed, password)


def prepare_image(file):
    raw = file.read(5 * 1024 * 1024 + 1)
    if len(raw) > 5 * 1024 * 1024:
        raise ValueError("Each photo must be 5 MB or smaller")
    try:
        with Image.open(BytesIO(raw), formats=("JPEG", "PNG", "WEBP")) as image:
            if image.width * image.height > 20000000 or getattr(image, "is_animated", False):
                raise ValueError("Use a still photo up to 20 megapixels")
            image.thumbnail((2048, 2048))
            clean = ImageOps.exif_transpose(image).convert("RGB")
            clean.info.clear()
            output = BytesIO()
            clean.save(output, "JPEG", quality=88)
            output.seek(0)
            return output
    except (OSError, SyntaxError, Image.DecompressionBombError) as error:
        raise ValueError("Use a readable JPEG, PNG or WebP photo") from error


def cloud_options():
    return {key: os.environ["CLOUDINARY_" + key.upper()]
            for key in ("cloud_name", "api_key", "api_secret")
            if os.getenv("CLOUDINARY_" + key.upper())}


def upload_image(file, public_id):
    result = cloudinary.uploader.upload(file, public_id=public_id, filename="listing.jpg", overwrite=False,
                                        resource_type="image", timeout=20, **cloud_options())
    return result["secure_url"]


def remove_image(public_id):
    cloudinary.uploader.destroy(public_id, timeout=10, **cloud_options())
