# Vector search and embeddings

> Embeddings turn meaning into geometry: nearest neighbor in 1536 dimensions replaces keyword match, and brings its own indexes, memory math and failure modes.

## What an embedding is
A model maps text or an image to a fixed-length vector where similar meanings sit close together: "How do I reset my password" and "I forgot my login" share almost no words yet end up as neighbors, which lexical [search](#/search) cannot see. Vectors are float32 arrays, and the memory math starts immediately: a 1536-dimension vector is 1536 times 4 bytes, about 6 KB, so 100 million vectors is roughly 600 GB raw before any index overhead.

## Similarity and ANN
Similarity is cosine distance — angle, not magnitude — and ranking by it means comparing the query to every vector, which dies past a few hundred thousand entries. Approximate nearest neighbor indexes trade recall for latency, and the choice is a table, not a religion (numbers illustrative, tuned per corpus):

| Index | Idea | Recall | Query latency | Memory |
|---|---|---|---|---|
| Brute force | Compare every vector | 100% | Tens of ms at 100k vectors | 6 KB per vector |
| HNSW | Navigable graph across layers | 95 to 99% | 1 to 10 ms | Vectors plus graph |
| IVF | Cluster, probe nearest cells | 90 to 97% | 5 to 20 ms | Vectors plus centroids |
| IVF-PQ | Compress vectors to short codes | 80 to 90% | 1 to 5 ms | Roughly 30 to 60x smaller |

<div class="deep">

### Deep dive: how HNSW spends memory
HNSW builds a multi-layer graph: the top layers are sparse with long-range links, the bottom holds every node, and a query enters at the top, greedily hops toward the target and descends. Two knobs dominate: M, the links kept per node, typically 16 to 32, and ef, the frontier size searched at query time — raising ef buys recall with latency. Graph links cost M times about 8 bytes per node, pocket change next to the 6 KB vectors, which is why quantizing the vectors themselves is what saves memory at 100M-plus scale. Deletions become tombstones in the graph, so a churning corpus needs periodic compaction or rebuild, and a rebuilt graph answers slightly differently — rerun your eval set after every rebuild.
</div>

## Hybrid search and reranking
Production retrieval is usually hybrid: lexical and vector retrievals run in parallel, their candidate lists merge, then a reranker orders the union.

```mermaid
flowchart LR
  Q[Query] --> V[Embed and search ANN]
  Q --> LX[Lexical search]
  V --> U[Merge candidates]
  LX --> U
  U --> F[Metadata filter]
  F --> R[Cross-encoder rerank]
  R --> K[Top k results]
```

A cross-encoder reads query and candidate together and scores them jointly — more accurate than the bi-encoders that built the index, far too slow to run over the whole corpus, so it reranks the top 100 or so. Evaluate retrieval as recall@k against a labelled set: of the relevant documents, how many did the retriever surface.

## Filtering, freshness and chunking
Metadata filters come in two flavors: pre-filter applies constraints inside the index before searching, post-filter retrieves first and drops after. A highly selective post-filter can return an empty page from a perfectly healthy index; pre-filters keep recall but can slow the search. Freshness is an index-design choice: HNSW accepts incremental upserts, IVF cells want periodic retraining, and full rebuilds re-order results, so rerun evaluation after every rebuild. Chunking decides retrieval quality as much as the index: split on document structure, 200 to 800 tokens per chunk with a little overlap, and keep one document per chunk where possible so metadata stays meaningful.

## Caching
Embedding the same text twice is waste: cache query embeddings, cache final results for popular queries, and reuse prefix caching at inference when many calls share the same long context, see [inference](#/inference) and [caching](#/caching). The cache key is the model version plus the text — a new embedding model invalidates every cached vector, so version your embeddings before you migrate a corpus.

## When exact scan is fine
Under roughly 100k vectors the whole corpus is about 600 MB, fits in memory, and a brute-force scan returns exact results in tens of milliseconds with no index to tune, no recall loss and no rebuilds. Start there. ANN indexes are an optimisation to reach for when scan latency or memory forces the trade.

## Numbers to remember
| Number | Meaning |
|---|---|
| 1536-dim float32 | About 6 KB per vector |
| 100M vectors | About 600 GB raw, before indexes |
| 100k vectors | Brute force stays cheap up to here |
| M of 16 to 32 | Typical HNSW links per node |
| Top 100 | Typical rerank set size |

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Support article search | Hybrid lexical plus vector with rerank | Rerank latency |
| Recommendations | ANN over item embeddings | Item freshness |
| Duplicate detection | Exact scan with cosine threshold | Corpus size limit |
| RAG grounding for [agents](#/agents) | Vector index with access filters | Filter recall loss |


## Dojo card
- **Mental model:** Meaning as geometry; recall is bought with latency and memory.
- **Estimation rule:** A 1536-dim float32 vector is about 6 KB; 100M vectors is about 600 GB raw.
- **Trade-off:** Recall vs latency and memory.
- **Illustrative failure and fix:** A selective filter dropped all hits after retrieval. Pre-filter inside the index.
