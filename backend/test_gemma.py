
import requests

url = "http://localhost:11434/api/generate"

data = {
    "model": "gemma2:2b",
    "prompt": "Summarize this meeting: The frontend must be completed by Friday. The backend team will finish API integration next week.",
    "stream": False
}

print("Connecting to Gemma 2...")

response = requests.post(url, json=data)
response.raise_for_status()

result = response.json()

print("\nMeeting Summary:")
print(result["response"])
