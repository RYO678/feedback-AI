import os
from flask import Flask, jsonify, render_template, request
from dotenv import load_dotenv
from services.ai_service import AIServiceError, analyze_customer_feedback

# Load environment variables from .env
load_dotenv()

app = Flask(__name__)

MAX_FEEDBACK_LENGTH = 5000


@app.route("/", methods=["GET"])
def index():
    """Render the main FeedbackAI web interface."""
    return render_template("index.html")


@app.route("/api/analyze", methods=["POST"])
def analyze():
    """
    Analyze customer feedback via Gemini API.
    Expects JSON payload: { "feedback": "..." }
    """
    if not request.is_json:
        return jsonify({"error": "Invalid request format. JSON payload is required."}), 400

    data = request.get_json(silent=True)
    if data is None:
        return jsonify({"error": "Malformed JSON payload."}), 400

    feedback = data.get("feedback", "")
    if not isinstance(feedback, str):
        return jsonify({"error": "Feedback must be a text string."}), 400

    feedback = feedback.strip()

    if not feedback:
        return jsonify({"error": "Please enter customer feedback before analyzing."}), 400

    if len(feedback) > MAX_FEEDBACK_LENGTH:
        return jsonify({
            "error": f"Feedback is too long. Maximum allowed length is {MAX_FEEDBACK_LENGTH} characters."
        }), 400

    try:
        analysis_result = analyze_customer_feedback(feedback)
        return jsonify({"success": True, "data": analysis_result}), 200
    except AIServiceError as e:
        return jsonify({"success": False, "error": str(e)}), 502
    except Exception:
        return jsonify({
            "success": False,
            "error": "An internal server error occurred. Please try again later."
        }), 500


if __name__ == "__main__":
    debug_mode = os.getenv("FLASK_DEBUG", "False").lower() == "true"
    port = int(os.getenv("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=debug_mode)
