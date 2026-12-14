"""Groq client helper module"""

from groq import Groq
import os
from dotenv import load_dotenv

load_dotenv()


def get_groq_client():
    """Get configured Groq client"""
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        raise ValueError("GROQ_API_KEY environment variable not set")
    return Groq(api_key=api_key)