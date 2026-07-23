import os
from dotenv import load_dotenv
import vertexai

load_dotenv()

GCP_PROJECT_ID = os.environ["GCP_PROJECT_ID"]
GCP_LOCATION = os.environ.get("GCP_LOCATION", "us-central1")
GCS_BUCKET = os.environ["GCS_BUCKET"]
RAG_CORPUS_NAME = os.environ["RAG_CORPUS_NAME"]

vertexai.init(project=GCP_PROJECT_ID, location=GCP_LOCATION)
