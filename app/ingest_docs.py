"""One-off script: upload PDFs from seed_docs/ to GCS, then import them
into the Vertex AI RAG Engine corpus (which parses, chunks, embeds, and
indexes automatically)."""

import sys
import warnings
from pathlib import Path

warnings.filterwarnings("ignore", message=".*vertexai.preview.rag.*", category=UserWarning)

from google.cloud.storage import Client as GCSClient
from vertexai.preview import rag
from vertexai.preview.rag import TransformationConfig, ChunkingConfig

from config import GCS_BUCKET, RAG_CORPUS_NAME

CHUNK_SIZE = 800
CHUNK_OVERLAP = 100
SEED_DIR = Path(__file__).parent / "seed_docs"

gcs_client = GCSClient()
bucket = gcs_client.bucket(GCS_BUCKET)


def upload_to_gcs(local_path: Path):
    blob = bucket.blob(local_path.name)
    blob.upload_from_filename(str(local_path))
    print(f"  Uploaded {local_path.name} to gs://{GCS_BUCKET}/{local_path.name}")


def main():
    if not SEED_DIR.exists():
        print(f"No seed_docs/ directory found at {SEED_DIR}")
        sys.exit(1)

    doc_files = list(SEED_DIR.glob("*.pdf")) + list(SEED_DIR.glob("*.txt")) + list(SEED_DIR.glob("*.md"))
    if not doc_files:
        print("No document files found in seed_docs/ (supported: .pdf, .txt, .md)")
        sys.exit(1)

    print(f"Found {len(doc_files)} document(s) to ingest.\n")

    gcs_paths = []
    for doc_path in doc_files:
        print(f"Uploading {doc_path.name}...")
        upload_to_gcs(doc_path)
        gcs_paths.append(f"gs://{GCS_BUCKET}/{doc_path.name}")

    print(f"\nImporting {len(gcs_paths)} file(s) into RAG corpus...")
    print(f"  Corpus: {RAG_CORPUS_NAME}")
    print(f"  Chunk size: {CHUNK_SIZE}, overlap: {CHUNK_OVERLAP}")

    response = rag.import_files(
        corpus_name=RAG_CORPUS_NAME,
        paths=gcs_paths,
        transformation_config=TransformationConfig(
            chunking_config=ChunkingConfig(
                chunk_size=CHUNK_SIZE,
                chunk_overlap=CHUNK_OVERLAP,
            ),
        ),
        timeout=600,
    )

    print(f"\nDone. Imported {response.imported_rag_files_count} file(s).")


if __name__ == "__main__":
    main()
