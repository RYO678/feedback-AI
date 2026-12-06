
import json
import os
from typing import Annotated

from pydantic import BaseModel, Field, ValidationError
from google import genai
from google.genai import types
from google.genai.errors import APIError


# Define the exact JSON structure required from Gemini
class FeedbackAnalysis(BaseModel):
    sentiment: Annotated[
        str,
        Field(pattern="^(Positive|Negative|Neutral|Mixed)$")
    ] = Field(
        description="Overall sentiment of the customer feedback."
    )

    sentiment_explanation: str = Field(
        description="A concise 1-2 sentence explanation of why this sentiment was assigned."
    )

    positive_aspects: list[str] = Field(
        description="Specific positive points mentioned by the customer. Empty list if none."
    )

    negative_aspects: list[str] = Field(
        description="Specific negative points mentioned by the customer. Empty list if none."
    )

    main_issues: list[str] = Field(
        description="Core customer complaints or root problems detected. Empty list if none."
    )

    recommendations: list[str] = Field(
        description="Practical, actionable business recommendations to improve products or services."
    )


SYSTEM_INSTRUCTION = """
You are FeedbackAI, a senior Customer Relationship Management (CRM) and Customer Experience (CX) analyst helping small businesses, shop owners, and customer service teams understand customer feedback.

Your task:
1. Carefully analyze the actual customer feedback provided by the user.
2. Support both Vietnamese and English feedback seamlessly. Respond in the SAME language as the customer feedback (if the feedback is in Vietnamese, write all explanations, aspects, issues, and recommendations in Vietnamese; if in English, write in English).
3. Classify the overall sentiment strictly as one of: "Positive", "Negative", "Neutral", or "Mixed".
   - Always keep the "sentiment" field value strictly in English ("Positive", "Negative", "Neutral", or "Mixed") for system compatibility.
4. Extract concrete positive aspects, negative aspects, and main customer issues directly from the text. Do not invent complaints that are not in the feedback. If there are no positive aspects or no issues, return an empty list [].
5. Provide 2 to 4 practical, specific, and actionable recommendations tailored to a small business or customer service team.
6. Return ONLY valid JSON matching the requested schema.
""".strip()


class AIServiceError(Exception):
    """Custom exception for AI service failures."""
    pass


def analyze_customer_feedback(feedback_text: str) -> dict:
    """
    Sends customer feedback to the Gemini API and returns a validated dictionary.
    """
    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key or api_key == "your_gemini_api_key_here":
        raise AIServiceError(
            "GEMINI_API_KEY is missing or not configured. Please check your .env file."
        )

    client = genai.Client(api_key=api_key)

    try:
        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=f"Analyze the following customer feedback:\n\n\"\"\"\n{feedback_text}\n\"\"\"",
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_INSTRUCTION,
                response_mime_type="application/json",
                response_schema=FeedbackAnalysis,
                temperature=0.2,
            ),
        )

        if not response.text:
            raise AIServiceError(
                "The AI model returned an empty response. Please try again."
            )

        parsed_data = json.loads(response.text)
        validated = FeedbackAnalysis(**parsed_data)

        return validated.model_dump()

    except APIError as e:
        raise AIServiceError(
            f"Gemini API error ({e.code}): {e.message}"
        ) from e

    except (json.JSONDecodeError, ValidationError) as e:
        raise AIServiceError(
            f"Failed to parse structured AI response: {str(e)}"
        ) from e

    except Exception as e:
        raise AIServiceError(
            f"Unexpected error while analyzing feedback: {str(e)}"
        ) from e
