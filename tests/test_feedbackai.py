import json
import sys
import os

# Allow importing app from parent directory
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app import app

TEST_CASES = [
    {
        "id": "TC01",
        "name": "Completely positive feedback",
        "feedback": "Absolutely love this store! The shoes fit perfectly, arrived in 24 hours, and customer support helped me pick the right size.",
        "expected_status": 200,
        "expected_sentiments": ["Positive"],
    },
    {
        "id": "TC02",
        "name": "Completely negative feedback",
        "feedback": "Terrible experience. The blender stopped working after two uses and the store refused to refund or replace it.",
        "expected_status": 200,
        "expected_sentiments": ["Negative"],
    },
    {
        "id": "TC03",
        "name": "Neutral feedback",
        "feedback": "I received the package on Tuesday. The item matches the description on the website.",
        "expected_status": 200,
        "expected_sentiments": ["Neutral"],
    },
    {
        "id": "TC04",
        "name": "Mixed feedback",
        "feedback": "The hotel rooms are spotless and modern, but the check-in desk was understaffed and breakfast ran out by 8:30 AM.",
        "expected_status": 200,
        "expected_sentiments": ["Mixed"],
    },
    {
        "id": "TC05",
        "name": "Very short feedback",
        "feedback": "Great service!",
        "expected_status": 200,
        "expected_sentiments": ["Positive"],
    },
    {
        "id": "TC06",
        "name": "Long feedback",
        "feedback": (
            "I have been a loyal customer of your online grocery service for over a year. Initially, "
            "the produce quality was outstanding and deliveries were always within the chosen one-hour window. "
            "Over the past two months, however, orders have been consistently 45 to 60 minutes late. "
            "Last week, two cartons of milk were close to their expiration date and the strawberries were bruised. "
            "Your delivery drivers are always polite and apologetic, and the mobile app is very easy to use, "
            "but if freshness and delivery punctuality do not improve, I will have to switch to another provider."
        ),
        "expected_status": 200,
        "expected_sentiments": ["Mixed", "Negative"],
    },
    {
        "id": "TC07",
        "name": "Vietnamese feedback",
        "feedback": "Áo vải mát, đường may đẹp và đóng gói cẩn thận. Shop tư vấn size rất nhiệt tình, mình sẽ ủng hộ tiếp!",
        "expected_status": 200,
        "expected_sentiments": ["Positive"],
    },
    {
        "id": "TC08",
        "name": "English feedback",
        "feedback": "The software onboarding was smooth, though the reporting dashboard feels a bit slow when exporting CSV files.",
        "expected_status": 200,
        "expected_sentiments": ["Mixed"],
    },
    {
        "id": "TC09",
        "name": "Feedback containing multiple complaints",
        "feedback": (
            "Website checkout crashed twice, my discount code didn't apply, shipping took 10 days instead of 3, "
            "and when I emailed support I only got an automated reply that never solved my issue."
        ),
        "expected_status": 200,
        "expected_sentiments": ["Negative"],
    },
    {
        "id": "TC10",
        "name": "Empty input",
        "feedback": "   ",
        "expected_status": 400,
        "expected_sentiments": [],
    },
]

REQUIRED_KEYS = {
    "sentiment",
    "sentiment_explanation",
    "positive_aspects",
    "negative_aspects",
    "main_issues",
    "recommendations",
}


def run_tests():
    client = app.test_client()
    passed = 0

    print("Running FeedbackAI Integration Tests...\n" + "=" * 50)
    for tc in TEST_CASES:
        response = client.post(
            "/api/analyze",
            data=json.dumps({"feedback": tc["feedback"]}),
            content_type="application/json",
        )
        body = response.get_json()

        status_ok = response.status_code == tc["expected_status"]
        schema_ok = True
        sentiment_ok = True

        if tc["expected_status"] == 200:
            data = body.get("data", {})
            schema_ok = REQUIRED_KEYS.issubset(data.keys())
            sentiment_ok = data.get("sentiment") in tc["expected_sentiments"]

        if status_ok and schema_ok and sentiment_ok:
            passed += 1
            result_label = "PASS"
        else:
            result_label = "FAIL"

        print(f"[{result_label}] {tc['id']} - {tc['name']}")
        if tc["expected_status"] == 200 and body.get("data"):
            print(f"       Sentiment: {body['data'].get('sentiment')} | Issues: {len(body['data'].get('main_issues', []))} | Recs: {len(body['data'].get('recommendations', []))}")
        else:
            print(f"       Status: {response.status_code} | Message: {body.get('error')}")

    print("=" * 50)
    print(f"Result: {passed}/{len(TEST_CASES)} test cases passed.")


if __name__ == "__main__":
    run_tests()
