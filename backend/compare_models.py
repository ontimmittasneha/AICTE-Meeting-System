
import requests
import time

transcript = """
The team discussed project progress.
The frontend must be completed by Friday.
The backend team will finish API integration next week.
The testing team will begin testing after integration.
"""

models = ["gemma2:2b", "llama3.2:3b"]

for model in models:
    print("\nMODEL:", model)

    start = time.time()

    response = requests.post(
        "http://localhost:11434/api/generate",
        json={
            "model": model,
            "prompt": "Summarize this meeting transcript and list key points and action items:\n" + transcript,
            "stream": False
        },
        timeout=180
    )

    end = time.time()

    print("SUMMARY:")
    print("STATUS:", response.status_code)
    data = response.json()

print("SUMMARY:")
print(data.get("response", "No summary returned"))
print("TIME TAKEN:", round(end - start, 2), "seconds")
print("\n========== LLM COMPARISON ==========")

print("Models tested: Gemma 2 (2B) and Llama 3.2 (3B)")
print("Transcript: Same meeting transcript for both models")
print("Evaluation: Summary, key points, action items and response time")