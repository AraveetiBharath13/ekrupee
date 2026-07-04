"""Razorpay client + helpers. Used by donation routes."""
import os
import razorpay
from dotenv import load_dotenv

load_dotenv()

_KEY_ID = os.environ["RAZORPAY_KEY_ID"]
_KEY_SECRET = os.environ["RAZORPAY_KEY_SECRET"]
_WEBHOOK_SECRET = os.environ["RAZORPAY_WEBHOOK_SECRET"]

client = razorpay.Client(auth=(_KEY_ID, _KEY_SECRET))


def create_order(amount_paise: int, receipt: str, notes: dict) -> dict:
    """Create a Razorpay Order. amount is in paise (₹1 = 100)."""
    return client.order.create(
        {
            "amount": amount_paise,
            "currency": "INR",
            "receipt": receipt[:40],  # Razorpay hard limit
            "payment_capture": 1,
            "notes": notes,
        }
    )


def verify_checkout_signature(order_id: str, payment_id: str, signature: str) -> bool:
    try:
        client.utility.verify_payment_signature(
            {
                "razorpay_order_id": order_id,
                "razorpay_payment_id": payment_id,
                "razorpay_signature": signature,
            }
        )
        return True
    except razorpay.errors.SignatureVerificationError:
        return False


def verify_webhook_signature(body_bytes: bytes, signature: str) -> bool:
    try:
        client.utility.verify_webhook_signature(
            body_bytes.decode("utf-8"), signature, _WEBHOOK_SECRET
        )
        return True
    except razorpay.errors.SignatureVerificationError:
        return False


def fetch_payment(payment_id: str) -> dict:
    return client.payment.fetch(payment_id)
