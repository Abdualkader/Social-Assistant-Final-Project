# External AI API Configuration (Week 9: AI Assistant & Generative AI Integration via OpenRouter Free Models)
AI_API_KEY = os.getenv('AI_API_KEY', '').strip()
AI_MODEL_NAME = os.getenv('AI_MODEL_NAME', 'openrouter/free').strip()
AI_API_PROVIDER = os.getenv('AI_API_PROVIDER', 'openrouter').strip().lower()

# Mandatory Medical & Educational Disclaimer Policy
AI_MEDICAL_DISCLAIMER = (
    "Disclaimer: This advice is for informational and educational support only and is "
    "not a substitute for professional medical, behavioral, or psychological diagnosis or treatment."
)
