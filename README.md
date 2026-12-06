# FeedbackAI

AI-powered CRM web application that analyzes English and Vietnamese customer feedback using Flask and Google Gemini.

## Features
- Sentiment classification (`Positive`, `Negative`, `Neutral`, `Mixed`) with explanation.
- Positive/negative aspect extraction and core issue detection.
- Actionable business recommendations.
- Bilingual support (Vietnamese & English).
- Secure server-side API key handling via `.env`.

## Quick Start
1. Create a virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate      # macOS/Linux
   venv\Scripts\activate         # Windows
   ```
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and insert your `GEMINI_API_KEY`.
4. Run the application:
   ```bash
   python app.py
   ```
   Open `http://127.0.0.1:5000` in your browser.
5. Run the 10 automated test cases:
   ```bash
   python tests/test_feedbackai.py
   ```
