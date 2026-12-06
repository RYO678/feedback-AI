
from dotenv import load_dotenv
from pydantic import BaseModel, Field
import os
from google import genai
from google.genai import types

load_dotenv()

class FeedbackTest(BaseModel):
    sentiment: str = Field(
        description="Overall sentiment: Positive, Negative, Neutral, or Mixed."
    )
    sentiment_explanation: str = Field(
        description="A concise 1-2 sentence explanation."
    )
    positive_aspects: list[str] = Field(
        description="Specific positive points. Empty list if none."
    )
    negative_aspects: list[str] = Field(
        description="Specific negative points. Empty list if none."
    )
    main_issues: list[str] = Field(
        description="Core customer complaints. Empty list if none."
    )
    recommendations: list[str] = Field(
        description="Practical business recommendations."
    )

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

print("===== TEST: FULL SCHEMA WITH DESCRIPTIONS =====")

try:
    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents="Analyze this feedback: The staff was very slow and the food was cold.",
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=FeedbackTest,
            temperature=0.2,
        ),
    )

    print("SUCCESS:", response.text)

except Exception as e:
    print("FAILED:", type(e).__name__, str(e))
