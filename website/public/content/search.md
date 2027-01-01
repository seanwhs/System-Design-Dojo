# Search systems in depth

> Search is two problems: find the candidates fast, then rank them so the best is first.

## Index anatomy
An inverted index maps each term to the documents containing it, with term frequency stored in the postings list. A query looks up its terms, intersects or unions the postings, then scores. Scoring weighs term frequency, document length and how rare the term is across the corpus.

<div class="deep">

### Deep dive: one BM25 score, worked
Query term: kubernetes. Corpus: 1,000,000 documents, and the term appears in 1,000, so its inverse document frequency is about ln(1,000,000 / 1,000), roughly 6.9. Document A has tf 3 and length 100 against an average length of 200. With k1 1.2 and b 0.75, the length factor is 1 - 0.75 + 0.75 x 0.5 = 0.625, so the tf part is (3 x 2.2) / (3 + 1.2 x 0.625) = 6.6 / 3.75, about 1.76, and the score is roughly 12. Document B has tf 1 at average length, giving about 6.9. The rare term dominates the score; a word appearing in 500,000 documents contributes almost nothing.
</div>

## The analysis chain
Before indexing or querying, text passes through analysis: tokenise, lowercase, fold diacritics, remove stop words, stem or lemmatise. The same chain must run on both sides, or queries silently miss documents.
```mermaid
flowchart LR
  Q[Query text] --> A[Analyse to terms] --> R[Retrieve postings] --> F[Filters and facets] --> RK[Rank and boost] --> O[Results page]
```
Multilingual notes: Chinese and Japanese have no spaces, so use bigram or dictionary tokenisation; German compounds need splitting; for mixed content keep per-field language analysers and pick by document language.

## Relevance tuning
Start with BM25, then layer signals: field boosts so a title match outweighs a body match, recency decay so news ages, and business boosts for stock or margin. Change one signal at a time and judge with a fixed judgement set and interleaving tests, because relevance feel drifts and it is the fastest way to make search worse.

## Vector search
Embeddings turn documents and queries into vectors, typically 768 to 1536 dimensions, and similarity is cosine distance. Exact search scans every vector, so approximate nearest neighbour indexes trade a little recall for a lot of speed.
| Index | How it works | Tuning |
|---|---|---|
| HNSW | Navigable small-world graph | ef_search: higher is slower and more exact |
| IVF | Cluster centroids, scan the nearest few | nprobe: clusters scanned per query |
Pick a recall target, say 95% of the exact top 10, then tune the parameter that meets it inside the latency budget. HNSW uses more memory and updates incrementally; IVF needs retraining as the corpus drifts.

## Hybrid retrieval and fusion
Keyword search handles rare terms and exact identifiers; vector search handles paraphrase and meaning. Run both and merge with reciprocal rank fusion: each document scores the sum of 1 / (60 + rank) over the lists, so a document ranked 1st and 3rd gets about 0.033. It needs no score calibration between the two systems, which is why it is the sensible default.

## Facets, filters and typos
Filters such as category, price and date restrict the candidate set and should run before scoring; facets count matches per bucket, usually from columnar doc values rather than re-scanning documents. Typo tolerance uses an n-gram or fuzzy index and allows one or two edits depending on word length, with prefix matching on the last typed word so suggestions work mid-word.

## Freshness and access control
Most engines make new documents searchable within about a second through near-real-time segments, so a CDC feed from the source keeps freshness low, as in [pipelines](#/pipelines). Access control runs at query time: every query carries the allowed groups of the caller and filters postings by them. Never index a private document into a shared view hoping to filter later, and never cache results across users, because the cache becomes the leak. Tenants and ACLs share the same rule; see [multitenancy](#/multitenancy).

## Sizing a 100M-document index
| Item | Number |
|---|---|
| Raw documents | 100M at 2 KB, about 200 GB |
| Index size | Roughly 1 to 1.5 times raw |
| Shards | About 20M documents per shard, so 5 primaries |
| Replicas | 1 extra copy, so 10 shard copies total |
| Query fan-out | A query hits every primary shard, so more shards add latency |
Keep shards near 20 to 50M documents or 20 to 50 GB, and resist oversharding, because fan-out and merge costs grow with shard count. Size heap so hot postings stay in memory; 30 GB is a common practical ceiling per node.

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Product search with typos | Fuzzy matching plus hybrid ranking | More index memory |
| Knowledge base search | BM25 with field boosts | Tuning effort |
| Semantic documentation search | Embeddings plus ANN index | Embedding refresh costs |
| Multi-tenant search | Tenant filter at query time | Cross-user cache danger |
| News with recency | Recency decay function | Older quality content sinks |

## Dojo card
- **Mental model:** Retrieve candidates, then rank.
- **Estimation rule:** Shard count = documents / 20M to 50M.
- **Trade-off:** Recall vs latency.
- **Illustrative failure and fix:** Cached results leaked private documents across users. Cache per user or filter before caching.
