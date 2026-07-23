import warnings

warnings.filterwarnings("ignore", message=".*vertexai.preview.rag.*", category=UserWarning)

from vertexai.preview import rag

from config import RAG_CORPUS_NAME


def search_hr_policies(query: str, top_k: int = 5) -> list[dict]:
    """Search HR policy documents for content relevant to the query.

    Args:
        query: The user's question about HR policies.
        top_k: Number of results to return (default 5).

    Returns:
        A list of dicts with keys 'text', 'source', and 'score'.
    """
    response = rag.retrieval_query(
        text=query,
        rag_resources=[rag.RagResource(rag_corpus=RAG_CORPUS_NAME)],
        similarity_top_k=top_k,
    )
    results = []
    for ctx in response.contexts.contexts:
        source = ctx.source_uri.split("/")[-1] if ctx.source_uri else ""
        results.append(
            {
                "text": ctx.text,
                "source": source,
                "score": ctx.score if ctx.score else ctx.distance,
            }
        )
    return results


