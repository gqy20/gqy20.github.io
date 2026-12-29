---
title: "Open-Source RAG for Knowledge Bases in 2026: Architecture, Hallucination Reduction and Commercial Use"
type: "survey"
date: "2026-06-27"
updated: "2026-06-30"
author: "Qingyu Ge"
tags: ["RAG","Knowledge bases","Embeddings","Hallucination reduction","GraphRAG"]
category: "AI Applications"
excerpt: "How eight leading open-source RAG platforms on GitHub preprocess files, split documents into chunks and configure embeddings, and what their licenses allow. I examine how RAGFlow combines two approaches to reducing hallucinations, how GraphRAG performs in tests and what GBrain, Mem0, Graphiti and A-RAG bring to the emerging field of agent memory and context graphs in 2026."
coverImage: "/blog/260627_rag_kb_survey.jpg"
published: true
id: "260627_rag_kb_survey"
slug: "260627_rag_kb_survey"
---

# Open-Source RAG for Knowledge Bases in 2026: Architecture, Hallucination Reduction and Commercial Use

> Suppose you want a mature platform like Coze, with a full set of embedding and preprocessing options for each file type. Which one will keep hallucinations to a minimum? That’s the question behind this comparison.

## 1. Why I ran this comparison

One of the hardest parts of building an AI knowledge base is keeping a large language model (LLM) from making things up. There are plenty of retrieval-augmented generation (RAG) frameworks, but they vary widely in how they split documents into chunks, configure embeddings and preprocess files.

I picked **eight of the most widely used, ready-to-deploy knowledge base and RAG platforms** on GitHub. All eight focus on knowledge bases and come with an API and a front end. I looked at how each one works and what its open-source license allows, with particular attention to how well it reduces hallucinations.

---

## 2. The projects at a glance

| Project | ⭐ Stars | Primary focus | Tech stack | Highlights for reducing hallucinations |
|------|----------|---------|--------|---------|
| **[RAGFlow](https://github.com/infiniflow/ragflow)** | 83.7k | Deep document understanding | Go / Python / TS | Combines both approaches · Built-in GraphRAG · Traceable citations |
| **[Dify](https://github.com/langgenius/dify)** | 146.8k | AI application development | Python / TS | Parent-child chunking · Knowledge Pipeline |
| **[FastGPT](https://github.com/labring/FastGPT)** | 28.7k | Knowledge bases and workflows | TypeScript | One of the big three knowledge base platforms · OpenAI-compatible API |
| **[Onyx (formerly Danswer)](https://github.com/onyx-dot-app/onyx)** | 30.6k | Enterprise knowledge search | Python | 40+ data sources · Traceable citations |
| **[AnythingLLM](https://github.com/Mintplex-Labs/anything-llm)** | 62.2k | Full-featured desktop RAG | TypeScript / Node | Multiple vector stores · Desktop GUI |
| **[PrivateGPT](https://github.com/zylon-ai/private-gpt)** | 57.3k | Private, local knowledge bases | Python | API-first design · All data stays local |
| **[MaxKB](https://github.com/1Panel-dev/MaxKB)** | 21.5k | Ready-to-use knowledge bases | Python / Django / Vue | One-click Docker deployment |
| **[QAnything](https://github.com/netease-youdao/QAnything)** | 14k | Local knowledge base Q&A | Python | BCEmbedding · Hybrid retrieval |

> ⚠️ **Scope of the comparison.** I focused on platforms you can deploy out of the box, with a knowledge base at their core, an API and a built-in front end. That leaves lower-level frameworks such as LangChain, LangGraph and LlamaIndex outside the main comparison. I cover Haystack separately in Section 4. For the emerging field of agent memory and context graphs in 2026 (GBrain, Mem0, Graphiti, Cognee, Letta and A-RAG), see Section 4.7.

---

## 3. How the platforms work

### 3.1 RAGFlow combines two approaches and does the most to reduce hallucinations

**GitHub** · [infiniflow/ragflow](https://github.com/infiniflow/ragflow)

#### 3.1.1 Quality in, quality out

RAGFlow takes the most systematic approach to reducing hallucinations among open-source projects. Relari AI’s [florinelchis](https://florinelchis.medium.com/top-10-rag-frameworks-on-github-by-stars-january-2026-e6edff1e0d91), a specialist in RAG evaluation, also singles it out as a benchmark for deep document understanding. The premise is that better input produces better output.

#### 3.1.2 Chunking templates tailored to each file type

One of RAGFlow’s most distinctive features is how finely you can tune chunking for each file format using dedicated templates.

| Template | What it does | Supported formats | Preprocessing |
|------|------|-------------|-----------|
| **General** | Splits text sequentially using a preset token count | MD, DOCX, XLSX, PPT, PDF, TXT, CSV, JSON, HTML, images and more | Standard paragraph splitting |
| **Q&A** | Retrieves relevant information and generates question-answer pairs | XLSX, CSV/TXT | Extracts structured Q&A pairs |
| **Table** | Uses TSI to parse tables efficiently | XLSX, CSV/TXT | Preserves table structure |
| **Book** | Optimizes chunking for books and long documents | DOCX, PDF, TXT | Follows chapter and section boundaries |
| **Laws** | Handles laws and regulations | DOCX, PDF, TXT | Splits precisely at clause boundaries |
| **Paper** | Processes academic papers | PDF | Separates the abstract, body and references |
| **Presentation** | Processes slide decks | PDF, PPTX | Creates one chunk per slide |
| **Resume** | Processes résumés (Enterprise edition) | DOCX, PDF, TXT | Organizes information into structured fields |
| **Picture** | Processes images and scans | JPEG, PNG, GIF, TIF | Combines OCR with visual understanding |
| **One** | Treats the entire document as one chunk | DOCX, XLSX, PDF, TXT | Keeps the document intact |
| **Manual** | Supports manual annotation | PDF | Lets a person adjust chunk boundaries |
| **Tag** | Works with sets of tags | XLSX, CSV/TXT | Tags and classifies content automatically |

#### 3.1.3 How parent-child chunking reduces hallucinations

RAGFlow introduced parent-child chunking in v0.23.0.

> **The problem.** Traditional RAG asks one chunk to serve two competing goals. It has to be specific enough for a close semantic match during retrieval and broad enough to give the model context during generation.
>
> **How parent-child chunking works**
> 1. Split the document into relatively large **parent chunks** that preserve complete units of meaning.
> 2. Divide each parent into smaller **child chunks** to pinpoint relevant passages.
> 3. **At retrieval time**, match the query to a child chunk, then **automatically return its parent** to supply the full context.
> 4. The LLM uses that context to generate its answer.

**Example.** A user searches a compliance manual for “liability for breach of contract.”

```mermaid
flowchart TB
    subgraph Parent["Parent chunk (full context of the clauses)"]
        direction TB
        A["Chapter 3. Liability for breach of contract"]
        B["Article 12. Ordinary breach — 5% penalty"]
        C["Article 13. Material breach"]
        subgraph Child["Child chunk (precise match)"]
            D["“The penalty is 20% of the total contract value.”"]
        end
    end
    C --- D
    D -->|"A match on the child automatically returns the parent"| LLM["The full context tells the LLM that this is<br/>a material breach, not an ordinary breach."]
```

Without the parent chunk, the LLM might mistakenly assign the 20% penalty to the clause on ordinary breaches.

#### 3.1.4 Built-in GraphRAG brings the two approaches together

There are two main approaches to reducing hallucinations (see Section 4). RAGFlow supports both out of the box.

| Mode | Entity extraction strategy | Best for |
|------|------------|---------|
| **Light** | Uses the entity extraction prompt from **LightRAG** | Everyday Q&A with low overhead and fewer tokens |
| **General** | Uses the prompt from Microsoft’s **GraphRAG** | More comprehensive relationship extraction and complex multi-hop reasoning |

You can work on input quality and use a knowledge graph in the same system. Other platforms, including Dify and FastGPT, don’t currently offer that combination.

#### 3.1.5 Key embedding settings

- **Model options** include OpenAI, Azure, Ollama and a local instance of TEI (Text Embeddings Inference).
- **One model per dataset.** All files in a dataset must use the same embedding model so you can compare their vectors in a shared space.
- **Language matters.** Some models are optimized for specific languages and perform worse across languages.
- **Switching models** requires deleting the existing chunks and rebuilding the index.

#### 3.1.6 How RAGFlow reduces hallucinations at each stage

| Stage | Technique | How it works |
|------|------|------|
| Input quality | Deep document understanding | Goes beyond simple text extraction with layout analysis, OCR and table recognition |
| Input quality | Template-based chunking | Offers 12 templates for different file formats |
| Input quality | Manual review | Lets you inspect and correct chunks visually |
| Retrieval quality | Parent-child chunking | Pinpoints the right passage and returns its full context |
| Retrieval quality | Hybrid retrieval | Combines vector search, full-text search and reranking |
| Retrieval quality | **Knowledge graphs** | Offers LightRAG and GraphRAG modes to reduce hallucinations in multi-hop reasoning |
| Generation quality | Traceable citations | Identifies the source chunks for each answer |
| Generation quality | Context window controls | Limits how much context the LLM receives |

#### 3.1.7 File preprocessing support

- **Layout parsing for 23 formats** covers Word documents, slides, Excel spreadsheets, TXT files, images, scans, structured data, web pages and more, with 98% OCR accuracy.
- **Data source integrations** include Confluence, S3, Notion, Discord and Google Drive.
- **PDF parser options** include DeepDoc (built in, with good Chinese OCR support), [MinerU 3.4](https://github.com/opendatalab/MinerU/releases/tag/mineru-3.4.0-released), Docling, [PaddleOCR-VL-1.6](https://www.paddleocr.ai/main/en/version3.x/algorithm/PaddleOCR-VL/PaddleOCR-VL-1.6.html) and TextIn. See Section 6.4 for help choosing a parser for documents that mix Chinese and English.
- **Excel2HTML** converts complex spreadsheets into HTML tables to preserve their structure.

---

### 3.2 Dify offers the most flexible visual pipeline

**GitHub** · [langgenius/dify](https://github.com/langgenius/dify)

> One of the fastest-growing AI projects in [florinelchis’s 2026 ranking](https://florinelchis.medium.com/top-10-rag-frameworks-on-github-by-stars-january-2026-e6edff1e0d91), Dify is an AI application development platform with a powerful knowledge base module. You can launch a standalone chat page, call the API or embed the app directly in another website. That gives Dify a more complete front-end experience than RAGFlow.

#### 3.2.1 The four processing stages in Dify’s ETL architecture (Knowledge Pipeline)

```
Extract data
    ↓
Transform
    ├── Parse     ← Choose the best document parser
    ├── Enrich    ← LLM entity extraction or rule-based cleanup
    ├── Chunk     ← Three splitting strategies
    └── Embed     ← Choice of providers
    ↓
Load              ← Vector database and metadata filters
```

#### 3.2.2 Three ways to chunk documents

| Strategy | Best suited to | How it works | Examples |
|------|---------|---------|---------|
| **General (ECO)** | Large batches of ordinary documents | Splits by paragraph and uses the economical indexing mode | News articles, blog posts and general documents |
| **Parent-Child (HQ)** | Long technical documents and reports | Uses hierarchical chunks to balance precision with broader context | API documentation, technical manuals and research reports |
| **Q&A** | Structured tabular data | Extracts Q&A pairs from table columns to support natural language queries | Product catalogs, FAQ spreadsheets and price lists |

#### 3.2.3 Seven built-in pipeline templates

| Template | Purpose | Key nodes |
|---------|------|---------|
| General document processing (ECO) | Process everyday documents | Extract → Parse → General Chunk → Embed |
| Long document processing (HQ) | Process long documents | Extract → Parse → Parent-Child Chunk → Embed |
| Table data extraction (Simple Q&A) | Extract data from tables | Extract → Parse → Q&A Chunk → Embed |
| Complex PDF with Images & Tables | Process complex PDFs | Extract → OCR Parse → Image/Table Extract → Multimodal Embed |
| Multimodal enrichment (LLM) | Enrich multimodal content | Extract → Parse → LLM Describe Images → Embed |
| Convert to Markdown | Convert file formats | Extract → Office → Markdown Converter |
| Intelligent Q&A generation | Generate Q&A pairs automatically | Extract → Parse → LLM Generate Q&A → Embed |

#### 3.2.4 Embeddings and multimodal settings

- **Provider options** include OpenAI, Azure, Voyage, local Ollama and Xinference.
- **Choose a model** based on cost, language and vector dimensionality.
- **Multimodal embeddings.** Models with the VISION icon can embed both text and images.
- **Each chunk can have up to 10 image attachments.**

#### 3.2.5 Observability

- **Test Run** lets you test the entire pipeline one step at a time.
- **Variable Inspect** shows the inputs and outputs of each step in real time.
- Together they make it easy to spot parsing errors, chunking issues and missing metadata.

---

### 3.3 FastGPT is one of the big three for Chinese-language knowledge bases

**GitHub** · [labring/FastGPT](https://github.com/labring/FastGPT)

Chinese developers count FastGPT, Dify and RAGFlow as the three leading knowledge base platforms. As [one comparative review on Zhihu](https://zhuanlan.zhihu.com/p/1908668807607751251) puts it, “FastGPT has a knack for knowledge bases.” Built by the Sealos team (labring), it combines a knowledge base with visual workflows and offers an OpenAI-compatible API.

#### 3.3.1 Key features

- **Strong retrieval.** Extensive tuning for Chinese-language knowledge bases makes its retrieval quality stand out among lightweight platforms.
- **OpenAI-compatible API.** You can call it directly with the OpenAI SDK, which keeps integration work to a minimum.
- **Visual workflows** let you orchestrate complex Q&A flows for customer support bots and FAQ systems.
- **Lightweight deployment.** FastGPT uses fewer resources than RAGFlow and works well for rapid prototyping.

#### 3.3.2 How it reduces hallucinations

- **Hybrid retrieval** combines vector and full-text search with optional reranking.
- **Citations** point back to the source documents for each answer.
- **Hierarchical dataset management** lets you organize knowledge bases by business area, such as products, after-sales support and technical support, to improve retrieval precision.

#### 3.3.3 When to use it

- Customer service assistants and FAQ knowledge bases for businesses
- Applications that need quick integration through an OpenAI-compatible API
- Teams that want a straightforward way to build knowledge base workflows

> 📌 **Licensing.** FastGPT adds conditions to Apache-2.0. You need written authorization for multi-tenant SaaS and must keep the logo in place (see Section 7).

---

### 3.4 Onyx (formerly Danswer) for enterprise knowledge search

**GitHub** · [onyx-dot-app/onyx](https://github.com/onyx-dot-app/onyx)

Onyx, formerly Danswer, is an enterprise AI search platform that competes with Glean. It connects a company’s internal data sources so employees can search them and ask questions in one place. It’s a benchmark for enterprise RAG among English-speaking practitioners.

#### 3.4.1 Key features

- **40+ connectors** automatically sync company knowledge from Google Drive, Slack, Confluence, Notion, GitHub, Jira and other sources.
- **A full REST API and a production-ready front end** give you both programmatic access and an admin interface as soon as you deploy.
- **Traceable citations** identify the source document and passage for every answer, giving companies an audit trail.
- **Permission-aware access** respects the permissions already set on each source to meet enterprise security needs.

#### 3.4.2 How it reduces hallucinations

- **Hybrid retrieval across sources** combines semantic and keyword search.
- **Reranking** uses a built-in reranker to improve relevance.
- **Mandatory citations** require a source for each answer, reducing the chances of unsupported claims.

#### 3.4.3 What sets the open-core business model apart

Onyx uses an **open-core** model. The core code is MIT-licensed. Enterprise features such as single sign-on (SSO), advanced permissions and auditing live in the `ee/` directory under a separate Onyx Enterprise License. Dify and FastGPT take a different approach to commercialization by adding terms to the Apache license (see Section 7).

#### 3.4.4 When to use it

- Internal knowledge bases and AI search at midsize and large companies
- Q&A across a wide range of SaaS data sources
- Deployments that require strict separation of access rights and an audit trail

---

### 3.5 PrivateGPT for private, local knowledge bases

**GitHub** · [zylon-ai/private-gpt](https://github.com/zylon-ai/private-gpt)

Zylon’s PrivateGPT has become synonymous with private, local knowledge bases. Its API-first design gives you a full REST API to build a knowledge base from private documents and query it programmatically. All of your data stays on your own machine.

#### 3.5.1 Key features

- **API-first design.** You can call the full RESTful API directly without writing custom integration code.
- **Fully local operation.** Run both the LLM and the embedding model locally to work offline and keep your data private.
- **Built-in front end.** A simple Gradio interface lets you browse documents and ask questions. It’s a demo-level UI, with the API serving as the primary interface.
- **Document parsing** supports common formats including PDF, Word, PowerPoint, HTML and Markdown.

#### 3.5.2 How it reduces hallucinations

- **A complete RAG pipeline** handles chunking, embedding, retrieval and citations.
- **Context isolation** grounds answers entirely in the supplied documents, without relying on knowledge stored in an external model’s parameters.
- **Configurable retrieval** lets you adjust chunk size, top-k and the similarity threshold.

#### 3.5.3 When to use it

- **Privacy-sensitive applications** in law, healthcare, finance and other fields where data can’t go to the cloud
- **Offline or intranet deployments** with no access to the public internet
- **API integration** when your application needs a private knowledge base as a back-end service

> PrivateGPT has 57k+ stars and uses the commercially friendly Apache-2.0 license.

---

### 3.6 QAnything by NetEase Youdao favors local deployment, but development has largely stalled

**GitHub** · [netease-youdao/QAnything](https://github.com/netease-youdao/QAnything)

#### 3.6.1 Key features

- **Fully local deployment**, including offline installation and operation with the network disconnected
- **Hybrid retrieval** combining BM25 keyword search and embedding-based vector search
- An in-house [BCEmbedding](https://huggingface.co/maidalun1020/bce-embedding-base_v1) model with over 600,000 downloads
- Precise source attribution for every answer

#### 3.6.2 Supported file formats

PDF / Word (docx) / PPT (pptx) / XLS (xlsx) / Markdown (md) / EML / TXT / images (jpg/png) / CSV / web links (html) / audio (mp3/wav)

#### 3.6.3 Important caveats about licensing and maintenance

> **License correction.** QAnything uses **AGPL-3.0**. Its strong network copyleft provisions extend source disclosure obligations to SaaS. Treating it as a permissive license could be a costly mistake for a commercial product.
>
> **Project activity.** Updates have largely stopped since March 2025. I’d use QAnything as a learning resource and avoid choosing it for a new production deployment.

---

### 3.7 MaxKB and AnythingLLM for a quick, lightweight setup

| Feature | MaxKB | AnythingLLM |
|------|-------|------------|
| Focus | Ready-to-use knowledge base | Full-featured desktop RAG |
| Deployment | One Docker command | Desktop app or Docker |
| Default embedding model | text2vec-base-Chinese | Configurable |
| Vector database | PostgreSQL/pgvector | Chroma, Qdrant, Drizzle and others |
| Chunking | General-purpose automatic splitting | Adjustable chunk size |
| Best for | Quick proofs of concept | Individuals and small teams |

> Both work well for a quick proof of concept or for internal use by individuals and small teams. In complex production deployments, they fall short of the first three platforms in this review.

---

## 4. Two approaches and five techniques for reducing hallucinations

> **When you choose a knowledge base, you’re also choosing how to reduce hallucinations and which generation of RAG architecture to use.** Each generation solves a different problem. Going straight to the latest one can drive up costs and latency. Understanding how they work makes it easier to compare any set of projects.

### 4.1 From naive RAG to the rise of agentic RAG in 2026

RAG has evolved through four stages in the past few years, each addressing limitations of the previous one.

| Generation | Core operations | Multi-hop reasoning and global synthesis | Self-correction | Typical cost | Best for |
|------|---------|----------|--------|---------|---------|
| **Naive RAG** | Retrieve the top-k vector matches → assemble the prompt → generate | ❌ | ❌ | Very low | FAQs and factual questions about a single document |
| **Advanced RAG** | Add query rewriting or HyDE before retrieval and reranking afterward | Limited | ❌ | Low | The sweet spot for enterprise Q&A |
| **GraphRAG** | Build a knowledge graph and summarize its communities | ✅ Strong | ❌ | **High indexing cost** | Research, legal work and corpus-wide summaries |
| **Agentic RAG** | Let an agent select sources dynamically, retrieve iteratively, evaluate and retry | ✅ Strong | ✅ | **High query cost (multiple rounds)** | Complex reasoning and mainstream enterprise deployments |

> ⚠️ **2026 is the year of agentic RAG.** The survey [*Agentic RAG: A Survey* (arXiv 2501.09136)](https://arxiv.org/abs/2501.09136) puts it bluntly. Naive RAG is “effectively dead” in production. It struggles with the complex, multistep reasoning that real queries demand, and agentic RAG has become the dominant approach in the enterprise.

#### 4.1.1 How agentic RAG turns a pipeline into a decision-making system

Naive and advanced RAG follow a fixed pipeline. They retrieve once and then generate an answer, even if they pulled in the wrong material and have to make something up. Agentic RAG puts an agent in charge of retrieval. It draws on four patterns — reflection, planning, tool use and multi-agent collaboration. Here’s how a query proceeds.

1. Analyze the user’s intent and break the question down into subquestions.
2. **Choose data sources dynamically** from a vector store, keyword search, a knowledge graph or web search.
3. Retrieve results and **check whether the evidence is sufficient**.
4. If it falls short, rewrite the query, switch tools or fall back to web search. Repeat until the evidence is good enough or the budget runs out.

Two architectures are particularly common in practice.

| Architecture | How it works | Strength |
|------|------|------|
| **Corrective RAG** | Five specialized agents handle retrieval, relevance assessment, query rewriting, supplementation from external sources and answer synthesis. A low relevance score automatically triggers a correction. | Protects evidence quality |
| **Adaptive RAG** | A classifier estimates question complexity up front. Simple questions skip retrieval entirely. Only complex ones go through multiple rounds. | **Saves money while preserving quality**, making it my first choice for cost control |

> 💡 **Watch the cost.** Agentic RAG gets expensive because rewriting, evaluation and retries all require repeated LLM calls. Set both a round limit and a spending cap. One difficult question can otherwise keep an agent rewriting and searching until it burns through your tokens. The biggest savings come from adaptive routing (skipping retrieval for simple questions) and prompt caching.

#### 4.1.2 Match the architecture to the questions you expect

| If most of your questions involve… | Choose | Why |
|----------------|---------|------|
| Facts in a single document or FAQs | **Advanced RAG (vector search and reranking)** | Best value for money. A more elaborate system would be overkill. |
| Comparisons across documents or themes across a corpus | **GraphRAG (preferably LazyGraphRAG)** | These are precisely the tasks vector RAG struggles with. |
| Automatic source selection, self-correction or multiple tools | **Agentic RAG** | A mainstream choice in the enterprise for complex reasoning |

> This progression also explains where the platforms in Section 3 fit. RAGFlow combines two approaches (advanced RAG and GraphRAG), and Dify already supports agentic RAG through its Agent node. For an actual deployment, hold other variables constant, build an evaluation set and weigh the cost of each option before adding complexity. See the [hands-on comparison of all four architectures](https://www.joinlearn.com/blog/agentic-rag-graphrag-guide).

### 4.2 Why focus on hallucinations?

RAG can reduce hallucinations substantially compared with using an LLM on its own, but it can’t eliminate them. Onyx’s 2026 enterprise report identifies reranking, hybrid search and citations as the key techniques. In practice, engineers have developed two complementary approaches.

### 4.3 Approach A focuses on input quality (RAGFlow)

**The guiding principle** is the flip side of “garbage in, garbage out.” The quality of the context you feed the model determines 80% of the answer’s accuracy.

**The pipeline** goes through six steps — deep document parsing (layout analysis, OCR and table recognition) → template-based chunking → parent-child chunking → hybrid retrieval → reranking → source citations.

**This approach targets factual hallucinations.** An answer might contradict the source, take a passage out of context or attribute a fact to the wrong person or thing.

### 4.4 Approach B uses structured reasoning (GraphRAG and LightRAG)

**The idea.** Conventional vector RAG is good at matching similar text but struggles with reasoning. Extracting entities and relationships from documents into a knowledge graph lets the system follow multiple hops across documents and make sense of the corpus as a whole.

**Why this matters.** Three kinds of questions expose the limits of vector retrieval.
- “What risks does this project face overall?” The answer calls for a synthesis of the whole project. Vector search returns fragments.
- “Who manages Zhang San’s colleague?” The answer takes multiple hops, and vector search can lose the chain of relationships.
- Questions about statistics or aggregates expose a systematic tendency for vector RAG to hallucinate numbers.

**What the data shows.** In tests on FinanceBench, [an ACL 2025 paper (GenAIK at COLING)](https://aclanthology.org/2025.genaik-1.6/) reported a 6% reduction in the hallucination rate and an 80% reduction in token use with GraphRAG compared with conventional vector RAG. A [February 2026 comparison using AWS Strands](https://dev.to/aws/rag-vs-graphrag-when-agents-hallucinate-answers-2mcb) also found systematic hallucinations on statistical and aggregation questions with traditional RAG. GraphRAG substantially reduced them.

**This approach targets hallucinations about relationships and reasoning.** These crop up when a model invents connections while reasoning across documents, summarizing a whole corpus or answering multi-hop questions.

#### 4.4.1 LightRAG is a lighter take on GraphRAG

Developed at the University of Hong Kong, LightRAG simplifies Microsoft’s GraphRAG by dropping the costly community structure. It keeps the core entity-relationship graph and two levels of retrieval (local entities and global relationships), cutting token costs substantially.

```
Traditional vector RAG
Query → Vector search → Text fragments → LLM
(Global context can get lost, leading to errors on reasoning questions.)

LightRAG / GraphRAG
Query → Extract keywords
          ├── Local search (entity vectors) ────┐
          ├── Global search (relation vectors) ─┤
          └── Original chunk search ────────────┤
                                                ↓
                                  Merge results → LLM generation
```

#### 4.4.2 How a new generation of GraphRAG systems brought costs down (2026 update)

Besides LightRAG, several more cost-effective approaches to graph-augmented RAG emerged in 2025–2026. They brought down the notoriously high cost of indexing in GraphRAG.

| Approach | Origin | Main improvement | Key results |
|------|------|---------|---------|
| **LazyGraphRAG** | Microsoft Research | **Defers LLM calls until query time** and only extracts noun phrases during indexing | Indexing costs just **0.1%** as much as full GraphRAG, on par with vector RAG. Global queries cost **1/700** as much ([Microsoft’s blog](https://www.microsoft.com/en-us/research/blog/lazygraphrag-setting-a-new-standard-for-quality-and-cost/)). |
| **HippoRAG** | Ohio State University NLP group | Models how the hippocampus indexes human memories | Comparable multi-hop reasoning accuracy at **1/10 to 1/30** of the cost |
| **PathRAG** | Open-source research project | Uses **path pruning** to keep only graph paths relevant to the query | Uses **44% less** of the context window, with lower latency and token use |
| **OG-RAG** | Open-source research project | Grounds generation in a domain ontology that constrains the output | **40% lower** hallucination rate |

> 📊 **How far indexing costs have fallen.** In 2024, indexing an enterprise corpus with Microsoft’s original GraphRAG cost about **$33,000**. Eighteen months later, LazyGraphRAG brought that down to **around $33**, a **1,000-fold** reduction that preserved the accuracy advantage on multi-hop questions ([review of production data](https://agentmarketcap.ai/blog/2026/05/02/graphrag-vs-vector-rag-production-agent-pipelines)). These economics explain why RAGFlow makes graph retrieval optional and defaults to a lightweight approach.
>
> By May 2026, Microsoft had released **v3.1.0** in the [official GraphRAG repository](https://github.com/microsoft/graphrag), with continuing improvements for production use. The figures for these newer approaches come from [TianPan’s 2026 architecture decision guide](https://tianpan.co/blog/2026-04-19-graphrag-vs-vector-rag-architecture-decision) and Microsoft’s post on LazyGraphRAG.

### 4.5 Five techniques for reducing hallucinations in any knowledge base

You can improve retrieval quality before, during and after retrieval. The five techniques below cover the last two stages. Optimizing the query up front is just as important. The user’s original wording often makes a poor search query, and a single rewrite can improve recall substantially.

| Pre-retrieval technique | How it works | When to use it |
|----------|------|------|
| **Query rewriting** | An LLM rephrases a conversational question to make it easier to match by vector similarity. | Vague wording or unclear references |
| **HyDE (Hypothetical Document Embeddings)** | An LLM drafts a hypothetical answer to use as the search query. The answer is semantically closer to the target documents. | Complex questions and zero-shot retrieval. Industry tests report **15–20% higher recall**. |
| **Multi-query expansion** | Rewrite one question as several subquestions, retrieve for each separately and merge the results. | Questions that span perspectives or domains |
| **Reciprocal rank fusion (RRF)** | Combine results from vector search, BM25 and graph retrieval using only each result’s rank, ignoring absolute scores. | Standard in hybrid retrieval, with a **10–30% gain** over a single retrieval method |

> For query optimization and RRF, I drew on [puppylpg’s *A Deep Dive into RAG Engineering*](https://puppylpg.github.io/ai/2026/06/13/rag-core-knowledge/).

| Technique | What it does | Observed benefit | Strong implementations |
|------|------|---------|---------|
| **1. Reranking** | A cross-encoder reorders the top-k results and filters out noise. | **10–30% higher relevance** ([NVIDIA’s tests](https://developer.nvidia.com/blog/how-using-a-reranking-microservice-can-improve-accuracy-and-costs-of-information-retrieval/)), the best return on investment | RAGFlow / Dify / Haystack / Onyx |
| **2. Hybrid retrieval** | Combines semantic vector search with BM25 full-text keyword matching. | Misses far fewer relevant passages | RAGFlow / FastGPT / Dify |
| **3. Traceable citations** | Requires answers to cite the source chunks. | Grounds claims in evidence you can trace | RAGFlow / Dify / Onyx |
| **4. Parent-child chunking** | Matches child chunks and returns their parents for context. | Keeps passages in context | RAGFlow / Dify (HQ mode) |
| **5. Knowledge graphs** | Supports reasoning over entities and relationships. | 6% fewer hallucinations in multi-hop reasoning and 80% fewer tokens | RAGFlow (built in) / LightRAG / GraphRAG |

> 💡 **Start with reranking.** It’s one of the most underrated ways to reduce hallucinations. Retrieval happens in two stages. A bi-encoder quickly produces a rough ranking, but compressing hundreds of characters into a single vector averages away details. A cross-encoder is slower and more precise. It processes the query and document together so their tokens can interact. Use the first stage to shortlist the top 50 or 100 results from the entire corpus, then rerank them to select the top 5 or 10. In tests, accuracy rose by 40–50% on complex queries, 18% on simple factual ones and 30–40% on ambiguous ones. Databricks also found that reranking could cut the hallucination rate by about 35% ([engineering review](https://puppylpg.github.io/ai/2026/06/13/rag-core-knowledge/)). You can get these benefits with one API call to Cohere Rerank or BGE-Reranker. It’s the best return on investment for reducing hallucinations, so put it first on the list if your knowledge base lacks a reranker.

### 4.6 A quick look at Haystack, LlamaIndex, txtai and Pathway

If you’ve outgrown ready-to-deploy platforms and need to assemble your own production RAG pipeline, these are the dedicated RAG frameworks that English-speaking practitioners recommend most highly (see [florinelchis’s 2026 ranking](https://florinelchis.medium.com/top-10-rag-frameworks-on-github-by-stars-january-2026-e6edff1e0d91)).

> ⚠️ **Integration work required.** These frameworks and libraries all require code. They come without a ready-made knowledge base UI, and you’ll need to build your own back end.

| Framework | ⭐ Stars | License | Focus | How it reduces hallucinations or adds value |
|------|---------|------|------|------------------|
| **[Haystack](https://github.com/deepset-ai/haystack)** (deepset) | 25.7k | Apache-2.0 | Production RAG and Q&A pipelines | Clear architecture, reranking and the most complete RAGAS evaluation support. **Customers include The Economist, Oxford University Press and government agencies.** |
| **[LlamaIndex](https://github.com/run-llama/llama_index)** | 50.5k | MIT | Data framework | 150+ data connectors and a tighter focus on document retrieval than LangChain |
| **[Pathway](https://github.com/pathwaycom/pathway)** | 62.8k | Custom | RAG over real-time data | Real-time indexing and streaming incremental updates make it the best fit for frequently changing knowledge bases. |
| **[txtai](https://github.com/neuml/txtai)** | 12.7k | Apache-2.0 | All-in-one embeddings and RAG | A lightweight, self-contained option with a built-in vector store for local and offline RAG |

> 💡 **Platform or framework?** Platforms like RAGFlow and Dify give you a front end and API as soon as you deploy. Frameworks like Haystack give you fine-grained control and room for extensive customization, but you’ll have to write both the front end and the back end. Pick a framework if your team has the engineering capacity and needs that level of customization. Pick a platform if you want to get up and running quickly.

### 4.7 What’s next for RAG in 2026? Agent memory and context graphs

> Section 4.1 called 2026 the year of agentic RAG. Here’s what that looks like in practice. Alongside the document knowledge base platforms in Section 3 and the lower-level RAG frameworks in Section 4.6, a third category has emerged. Agent memory and context graphs let agents remember things across sessions and track how relationships between entities change over time. That calls for different selection criteria from a traditional knowledge base, so I’ll cover these tools separately, starting with **GBrain**.

#### 4.7.1 GBrain, Garry Tan’s personal knowledge graph with automatic linking and hybrid retrieval

**GitHub** · [garrytan/gbrain](https://github.com/garrytan/gbrain) · **MIT license** · Open-sourced on April 5, 2026 · [Architecture deep dive](https://vectorize.io/articles/what-is-gbrain)

Y Combinator CEO **Garry Tan** open-sourced GBrain, the memory system he built for his own agents. It automatically links plain Markdown notes into a knowledge graph that agents can read, write to and reason over. GBrain goes beyond a traditional knowledge base by giving coding agents a way to remember things outside the codebase that they’d otherwise forget.

| Detail | Value |
|------|-----|
| Author | Garry Tan (President of YC) |
| License | MIT (allows proprietary commercial products and SaaS) |
| Data source | Markdown in a Git repository, the single source of truth |
| Storage | Postgres and pgvector (PGLite locally, ready in 2 seconds) |
| Retrieval | Hybrid search with HNSW vectors, tsvector keywords and RRF |
| Interfaces | CLI and MCP (stdio or HTTP with OAuth 2.1) |

**(1) Three layers**

| Layer | Implementation | Role |
|---|---|---|
| **Brain Repo** | Markdown in Git | Follows a “compiled truth + timeline” format. A summary of the best current understanding sits above an append-only timeline. Use `git diff` to audit what the agent learned overnight. |
| **Retrieval** | Postgres and pgvector | Combines HNSW vector and tsvector keyword results with **RRF** (`score = Σ(1/(60+rank))`), four layers of deduplication and backlink weighting. |
| **Skills** | 34 Markdown workflows | “Thin harness, fat skills” puts the intelligence in skill files and keeps the runtime simple. Examples include ingest, enrich, citation-fixer and cron-scheduler. |

**(2) Two features for reducing hallucinations that competing tools rarely offer together**

- **Automatic graph linking.** Every call to `put_page` uses regular expressions to extract entity references and create typed edges (`attended`, `works_at`, `invested_in`, `founded`, `advises`) with zero LLM calls. That accounts for its 31.4-point P@5 advantage over pure vector RAG. On BrainBench, GBrain scored 49.1% for P@5 and 97.9% for R@5 ([GitHub README](https://github.com/garrytan/gbrain), [Vectorize review](https://vectorize.io/articles/what-is-gbrain)).
- **Synthesis and gap analysis.** Along with a cited answer, `gbrain think` spells out “what the brain still doesn’t know.” It flags stale pages, claims without citations and pairs of pages that contradict each other. Exposing gaps in what the system knows is itself a way to cut hallucinations. A traditional knowledge base would simply hand you 10 relevant chunks to read for yourself.

```mermaid
flowchart LR
    S["Incoming signal<br/>Meeting, email or tweet"] --> SD["Signal detector<br/>Extract ideas and entities"]
    SD --> BF["Search the brain first<br/>gbrain search/get"]
    BF --> R["Respond with full context"]
    R --> W["Write to a brain page<br/>Add timeline entries and citations"]
    W --> AL["Link automatically<br/>Create typed edges with regex<br/>Zero LLM calls"]
    AL --> SY["Sync<br/>Keep data fresh with cron"]
    SY -. Reuse in the next round .-> BF
```

**(3) When to use it**

- **A good fit** for individuals or teams who want a Markdown-first memory system that gets more useful over time, especially if they already use OpenClaw, Hermes, Claude Code or Codex. MCP integration takes one line. Garry’s own deployment spans **146,646 pages, 24,585 people, 5,339 companies and 66 cron jobs**.
- **A poor fit** if you need a managed cloud memory service (GBrain has no hosted edition), a system that automatically organizes raw facts into structured knowledge (like Hindsight) or temporal reasoning such as “this was true last week but no longer is” (see Graphiti below).

#### 4.7.2 Mem0, Graphiti, Cognee and Letta all allow commercial use under Apache-2.0

| Project | License | What sets it apart | Key results | Primary source |
|------|------|-----------|---------|---------|
| **Mem0** | Apache-2.0 (YC S24) | General-purpose agent memory layer. Its April 2026 algorithm combines single-pass, ADD-only extraction with entity linking, multi-signal retrieval (semantic search, BM25 and entities) and temporal reasoning. | LongMemEval **94.8**, BEAM 10M **48.6** (one retrieval pass, no agent loop) | [github.com/mem0ai/mem0](https://github.com/mem0ai/mem0) |
| **Graphiti** (open-sourced by Zep) | Apache-2.0 | A **temporal context graph** gives each fact a validity window. When a fact changes, Graphiti marks it invalid and keeps the record. It supports provenance through episodes, predefined and learned ontologies, hybrid retrieval (semantic search, BM25 and graph traversal) and bitemporal tracking. | **Subsecond latency**, compared with a few seconds to several dozen seconds for GraphRAG | [github.com/getzep/graphiti](https://github.com/getzep/graphiti) |
| **Cognee** | Apache-2.0 | Four operations (`remember`, `recall`, `forget`, `improve`) and **a single Postgres instance for the entire memory layer** (graph, pgvector, sessions and metadata) | BEAM 100K **0.79** / 10M **0.67**. About 10% faster in CI than a setup with separate graph and vector databases. | [github.com/topoteretes/cognee](https://github.com/topoteretes/cognee) |
| **Letta** (formerly MemGPT) | Apache-2.0 | Model-agnostic platform for stateful agents, with memory blocks (human and persona), the Letta Code CLI and the Letta API | The project recommends Opus 4.5 or GPT-5.2. | [github.com/letta-ai/letta](https://github.com/letta-ai/letta) |

**How to tell them apart**

- **Mem0** is the most general-purpose memory middleware. With `pip install mem0ai`, you can give any agent long-term memory. It’s a good fit for integration into a product.
- **Graphiti** puts time first. Facts in its context graph can expire, so it handles real-time changes, a dimension missing from the GraphRAG family in Section 4.4.2. LazyGraphRAG, HippoRAG and PathRAG lean toward batch processing of static data.
- **Cognee** keeps operations simple by running everything on Postgres. Its memory layer has no need for a separate stack of Neo4j, Redis and a vector store.
- **Letta** focuses on stateful agents that improve over time. Memory is one of the platform’s core capabilities.

> 📊 **Graphiti vs. GraphRAG, according to the Graphiti README.** GraphRAG targets static document summaries and batch processing. Graphiti targets evolving data, incremental updates and precise historical queries. They complement each other. Use GraphRAG or LightRAG for a static corpus and Graphiti for frequently changing agent context.

#### 4.7.3 A-RAG gives the agent control of retrieval and achieves state-of-the-art results

**GitHub** · [Ayanami0730/arag](https://github.com/Ayanami0730/arag) · **Paper** · [arXiv 2602.03442](https://arxiv.org/abs/2602.03442) (February 2026) · MIT

A-RAG puts the agentic RAG approach from Section 4.1.1 into practice with a framework that delivers state-of-the-art benchmark results. The paper argues that existing **Graph-RAG** systems retrieve and concatenate results in one shot, while **Workflow-RAG** systems follow a predefined sequence of steps. Both leave the model out of retrieval decisions, so neither can take full advantage of stronger models as they become available.

**A-RAG** gives the model direct control over three retrieval tools at different levels of granularity. It chooses when to call each one in a ReAct-style loop of action → observation → reasoning.

| Tool | Granularity | How it works |
|------|------|------|
| `keyword_search` | Word | Exact, case-insensitive lexical matching for known entities, proper names and technical terms |
| `semantic_search` | Sentence | Dense retrieval using cosine similarity between sentence embeddings for concepts or queries where the exact wording is unknown |
| `chunk_read` | Chunk | Reads the full text of a specified chunk and one adjacent chunk on either side (±1) for context |

**Three principles** guide the design. The model chooses its retrieval strategy dynamically, works iteratively over multiple rounds to adapt to intermediate results and interleaves tool calls.

**Benchmark results (GPT-5-mini backbone, LLM-Acc %)**

| Method | MuSiQue | HotpotQA | 2Wiki |
|------|:---:|:---:|:---:|
| Naive RAG | 52.8 | 81.2 | 50.2 |
| GraphRAG | 48.3 | 82.5 | 66.5 |
| HippoRAG2 | 61.7 | 84.8 | 82.0 |
| LinearRAG | 62.4 | 86.2 | 87.2 |
| **A-RAG (Full)** | **74.1** | **94.5** | **89.7** |

> A-RAG outperformed HippoRAG2, LinearRAG and GraphRAG across the board on multi-hop Q&A ([results table from the paper](https://github.com/Ayanami0730/arag)). It builds its index with Qwen3-Embedding-0.6B. The main takeaway is that when the model makes retrieval decisions, a stronger model makes for stronger RAG. That’s what sets agentic RAG apart from a fixed pipeline.

#### 4.7.4 Choosing between agent memory and a traditional knowledge base

| What you need | Category | Examples |
|---------|-------|------|
| Document Q&A, an enterprise knowledge base or a focus on reducing hallucinations | **Traditional platforms from Section 3** | RAGFlow / Dify / Onyx |
| Long-term memory across agent sessions and a record of changing relationships between entities | **Agent memory systems in this section** | GBrain (personal or team memory), Mem0 (general purpose), Graphiti (temporal), Cognee (single Postgres instance), Letta (stateful agents) |
| State-of-the-art multi-hop reasoning or academic research | **Agentic RAG frameworks** | A-RAG |

> 💡 A traditional knowledge base answers “What do the documents say?” Agent memory answers “What has this agent experienced or learned?” You can use both. Many teams keep their documents in RAGFlow and give agents memory with Mem0 or Graphiti.

---

## 5. Production deployments and benchmark results

> Look at real deployment data alongside vendors’ claims when choosing a platform. The case studies and evaluations below all come from public sources, linked throughout.

### 5.1 Examples from production

#### 5.1.1 Onyx at Univeris, a Canadian fintech company with about 150 employees

This is the most thoroughly documented public example I’ve found of an enterprise running open-source RAG in production ([engineer Mike Sidorenko on LinkedIn, June 2025](https://www.linkedin.com/pulse/enterprise-onyx-from-deployment-production-ready-ai-mike-sidorenko-vqnwc)).

| Metric | Observed result |
|------|---------|
| Documents indexed | **Over 1.1 million** |
| Data source connectors | 565 |
| Average search response time | **0.4 seconds** (top-tier enterprise performance) |
| Adoption after 2 months | 3,665 messages, 93 active users and 1,190 chat sessions |
| Engagement | 39.4 messages per user (high engagement) |

> Univeris extensively customized Onyx’s open-source back end. It built GitLab code indexing with JavaParser and Roslyn for semantic analysis, indexed attachments from Confluence and Jira and drew on academic research to engineer its prompts. Assigning roles improved output correctness by 60%, and explicit instructions requiring a specific language improved compliance by 75%. These changes were key to keeping response times at 0.4 seconds across 1.1 million documents.

#### 5.1.2 Dify’s published case studies

The [Dify blog](https://dify.ai/blog/how-dify-ai-powers-the-company-that-is-powering-the-world) reports that one company cut the time it took to complete an analysis task from 8 hours to 3 after building an internal AI app with Dify. A [PingCap case study](https://www.pingcap.com/case-study/dify-consolidates-massive-database-containers-into-one-unified-system-with-tidb/) describes how Dify itself consolidated a large number of database containers into a single system with TiDB to support large-scale deployments.

#### 5.1.3 FastGPT’s tagging method in practice ([Qidi Prompter’s Zhihu column](https://zhuanlan.zhihu.com/p/1932186076337898898))

A power grid troubleshooting assistant had to answer questions across transmission and distribution, covering both fault diagnosis and resolution. Tagging in FastGPT combined collection-level metadata filtering with question classification in the workflow, improving Q&A accuracy across multiple knowledge bases by 80%.

> The author’s key insight was that “the knowledge and data sources, together with the workflow, are what matter most. The platform (FastGPT, Dify, n8n or Coze) is just the foundation.” The platform sets the floor. Knowledge governance and workflow design set the ceiling.

### 5.2 Measuring hallucinations in GraphRAG and vector RAG

| Scenario | Finding | Source |
|------|------|------|
| **Simple, single-hop questions** | Vector RAG achieved **68.73%** accuracy, beating GraphRAG. | [Tailored AI / arXiv 2502.11371](https://tailoredai.substack.com/p/rag-vs-graphrag-a-performance-analysis) (Llama 3.1-8B) |
| **RAG and GraphRAG combined** | **6.4% better** than either method alone (MultiHop-RAG, Llama 3.1-70B), at 1.5–2× the cost | Same as above |
| **Multi-hop reasoning with graph-augmented RAG** | Roughly **2×** the accuracy ([NVIDIA’s tests](https://developer.nvidia.com/blog/boosting-qa-accuracy-with-graphrag-using-pyg-and-graph-databases/)) | NVIDIA PyG + GraphRAG |

Here’s what production tests showed in 2026.

| Scenario (2026 production tests) | Vector RAG | GraphRAG | Source |
|-------------------|---------|----------|------|
| **Multi-hop reasoning tasks** | 32% | **86%** (a gap of 54 percentage points) | [TianPan, April 2026](https://tianpan.co/blog/2026-04-19-graphrag-vs-vector-rag-architecture-decision) |
| **Enterprise KPIs and aggregation queries** | **Fell to 0%** | Held at **90%** | Same as above |
| **Complex queries with 10+ entities** | Fell to 0% | Stayed at **70%+** | Same as above |
| **Simple factual queries** | **~72%** | Lower at ~62% | [AgentMarketCap, May 2026](https://agentmarketcap.ai/blog/2026/05/02/graphrag-vs-vector-rag-production-agent-pipelines) |
| **A finance team’s switch in production** | 43% on multi-hop queries | **91%**, with **97% lower** query costs and **zero hallucinations** over 2 months | Same as above |
| **Overall results on Diffbot KG-LM** | Baseline | **3.4×** the accuracy of vector RAG | Same as above |

> ⚠️ **GraphRAG doesn’t always beat vector RAG.** For straightforward factual retrieval, vector RAG is faster and more accurate. GraphRAG’s advantage shows up specifically in multi-hop reasoning and questions about relationships. The two complement each other, which explains why RAGFlow supports both modes, using vectors for retrieval and graphs for reasoning.

> Section 4.4.2 covers costs in more detail. LightRAG uses only about 1/6,000 as many tokens per query as Microsoft’s GraphRAG ([RagdollAI’s tests](https://www.ragdollai.io/blog/lightrag-vector-rags-speed-meets-graph-reasoning-at-1-100th-the-cost)), and LazyGraphRAG’s indexing cost is just 0.1% of the original. That’s why RAGFlow defaults to LightRAG for graphs and offers the GraphRAG prompt as a higher-precision option.

### 5.3 Where RAGFlow falls short

- **[A Zhihu review](https://zhuanlan.zhihu.com/p/1974251848698467673)** (*Search beats chat hands down, but the SDK is a pain*) found that RAGFlow’s **search mode far outperformed its chat mode**, while developers ran into problems with the SDK.
- **[A RAGAS evaluation on CSDN](https://blog.csdn.net/m0_59235945/article/details/153839845)** compared five RAGFlow configurations and found that the high-precision settings actually failed on some datasets.

> **My takeaway.** RAGFlow excels at **search and complex document parsing**. Chat generation and the SDK developer experience remain weak spots. These findings come from demos, so validate them on your own production workload.

### 5.4 How to measure and monitor hallucination rates

> Section 9 advises testing retrieval before going live. Here’s how to put that advice into practice.

**Step 1. Evaluate retrieval and generation separately.**

> ⚠️ **Retrieval accounts for 73% of RAG system failures** ([TianPan, 2026](https://tianpan.co/blog/2026-04-19-graphrag-vs-vector-rag-architecture-decision)). If you evaluate only the end result, you can’t tell whether the system failed to retrieve the evidence or the model failed to use evidence it had. You can easily end up optimizing the wrong part of the system.

| Stage | Metric | What it measures |
|--------|------|---------|
| **Retrieval quality** | Recall@K | How much of the relevant material did retrieval find? What did it miss? |
| | Precision@K | How many of the results were relevant? How much noise came through? |
| | NDCG / MRR | How well were the results ranked? Did the most relevant ones appear near the top? |
| **Generation quality** | **Faithfulness** | Does the answer stay faithful to the retrieved documents? This **directly quantifies hallucinations**. |
| | Answer Relevance | Does the answer address the user’s actual question? |
| | Context Precision / Recall | Are the retrieved documents relevant and complete? |

**Step 2. Choose an evaluation framework.**

| Framework | Focus | How it works |
|------|------|------|
| **[RAGAS](https://docs.ragas.io/)** | The most widely used open-source RAG evaluation framework | Uses a stronger LLM such as GPT-4 as a judge. Supply four fields (question, contexts, answer and ground_truth) to compute the metrics automatically. |
| **TruLens** | In-depth observability | Records diagnostic information at every stage of the RAG pipeline. Suited to **production monitoring** with alerts at three levels (retrieval, generation and end to end). |
| **DeepEval** | Integration with unit tests | Write evaluations as test cases and run them in **CI/CD** to catch regressions. |

**Step 3. Build an evaluation set and monitor continuously.** Sample 50–100 real queries from production logs, covering simple facts, complex reasoning, multi-hop questions and ambiguous queries. Label the ground truth and establish a baseline before you start tuning. Recall@K **below 60%** signals a retrieval bottleneck. Two developments in 2026 are worth watching. CHARM targets error propagation in multistep agentic RAG reasoning, and FaithLens outperforms GPT-4.1 on hallucination detection with just 8B parameters. Real-time, low-latency hallucination monitoring in production is becoming affordable ([evaluation framework review](https://callsphere.ai/blog/rag-evaluation-frameworks-2026-ragas-trulens-deepeval)).

---

## 6. Choosing an embedding model

### 6.1 Recommended models

| Use case | Recommended models | Dimensions | Notes |
|------|---------|------|------|
| Mostly Chinese | `bge-large-zh-v1.5` / `text2vec-base-Chinese` | 1024 | Optimized for semantic matching in Chinese |
| Mostly English | `text-embedding-3-small` (OpenAI) / `all-MiniLM-L6-v2` | 1536/384 | Good value for money |
| Chinese and English (2026 picks) | `bge-m3` / `Qwen3-Embedding-8B` | 1024 | Both use a shared multilingual vector space. On June 5, 2025, `Qwen3-Embedding-8B` ranked #1 on MTEB Multilingual at 70.58 ([Qwen3 blog](https://qwenlm.github.io/blog/qwen3-embedding/)). `bge-m3` supports 100+ languages and an 8K context window, combining dense, sparse and multi-vector retrieval ([BGE-M3 paper](https://arxiv.org/abs/2402.03216)). |
| Mixed Chinese and English text (new candidates in 2026) | `jina-embeddings-v5-text-small` / `voyage-4-large` / `Qwen3-VL-Embedding-8B` / `Granite-Embedding-Multilingual-R2` | Varies | These new model families are all registered on the [MTEB leaderboard](https://huggingface.co/spaces/mteb/leaderboard). Several vendors are chasing the 70.58 record. Check each model’s scores on the task-specific leaderboards. |
| Multimodal (images and text) | `clip-vit-base-patch32` / commercial vision embedding models | 512 | Joint image and text encoding |
| Local and private | Ollama with `nomic-embed-text` / `bge-large` | 768/1024 | No API calls needed |

### 6.2 Rules of thumb for chunking parameters

| Parameter | Recommended range | Notes |
|------|---------|------|
| **chunk_size** | 512–2048 tokens | Small chunks lose context. Large ones add noise. |
| **chunk_overlap** | 10%–20% of chunk_size | Keeps meaning intact across chunk boundaries |
| **Similarity threshold** | 0.15–0.3 | Too high and you miss matches. Too low and you pull in noise. |
| **Vector weight** | 0.3–0.5 | Use alongside BM25 full-text search. |

### 6.3 Best practices by file type

| File type | Recommended approach | Preprocessing tips |
|---------|---------|-----------|
| **Text-based PDF** | General template with parent-child chunking | Preserve the layout and convert tables to HTML. |
| **Scanned PDF** | Picture template with high-accuracy OCR | Use DeepDoc or MinerU and aim for >98% OCR accuracy. |
| **Markdown** | General or One template | Keep code blocks and tables intact. |
| **Source code** | One template or a custom strategy | Split at function or class boundaries and keep imports. |
| **Excel/CSV** | Table or Q&A template | Keep each data row linked to its column headers. |
| **PPT/PPTX** | Presentation template | Split by slide. |
| **Word (DOCX)** | General or Book template | Follow the heading hierarchy. |
| **Long reports and papers** | Paper template with parent-child chunking | Preserve the hierarchy of sections, subsections and paragraphs. |
| **Legal and compliance documents** | Laws template | Split precisely at the level of articles, clauses and subclauses. |

---

### 6.4 Best practices for corpora that mix Chinese and English (2026 update)

> The previous section covered chunking by file type. In production, a lot of material mixes Chinese and English within the same document, including technical documentation, papers, product manuals, code comments and API references. This section tackles the problems that creates. All the findings come from primary sources published in 2025–2026.

#### 6.4.1 Document parsing with the 2026 toolchain

The quality of parsing sets an upper limit on what a pipeline can do with mixed Chinese and English documents. Even the best embeddings can’t recover text that OCR has torn apart. Based on the official documentation, these are the tools I’d combine in 2026.

| Tool | Version date | Key capabilities | Best for | Primary sources |
|------|------------|---------|---------|---------|
| **PaddleOCR-VL-1.6** | 2026-06-02 | A 0.9B vision-language model (VLM) with two stages. PP-DocLayoutV2 analyzes layouts, then NaViT and ERNIE-4.5-0.3B recognize elements. Supports **111 languages** and scores **96.33%** on OmniDocBench v1.6. | Bilingual Chinese-English scans and PDFs with complex layouts | [PaddleOCR-VL-1.6 documentation](https://www.paddleocr.ai/main/en/version3.x/algorithm/PaddleOCR-VL/PaddleOCR-VL-1.6.html) · [Technical report (PDF)](https://ernie.baidu.com/blog/publication/PaddleOCR-VL_Technical_Report.pdf) |
| **MinerU 3.4** | 2026-06-18 | The pipeline back end upgraded to **PP-OCRv6**, improving OCR accuracy on scans by **11%** and speed by **100%**. Hybrid mode now defaults to effort=medium, sacrificing just 0.13 points of accuracy for a 35–220% speedup. | Open-source, self-hosted deployments needing broad format support (PDF, images, DOCX, PPTX and XLSX) | [MinerU 3.4.0 release](https://github.com/opendatalab/MinerU/releases/tag/mineru-3.4.0-released) · [Changelog](https://opendatalab.github.io/MinerU/reference/changelog/) |
| **RAGFlow v0.26.2** | 2026-06-29 | Integrated the **MinerU** back end in v0.21.1 (2025-10-23) and **Docling** in v0.22.0 (2025-11-12). A VLM has handled images in PDFs and DOCX files since v0.18.0 (2025-04-23). The README is available in 10 languages. | An all-in-one RAG platform with built-in parsing | [RAGFlow release notes](https://ragflow.io/docs/release_notes) |

**An important distinction.** RAGFlow relies on the MinerU and Docling back ends for parsing mixed Chinese and English text. Its README and changelog have no dedicated entries on native mixed-language parsing or choosing a multilingual embedding model.

Technical documents often contain **formulas with Chinese text**. To parse them, set the environment variable `MINERU_FORMULA_CH_SUPPORT=1` in MinerU 2.6.2 or later (2025-10-24). The 1.2B model released with MinerU 2.5.2 (2025-09-19) significantly improved accuracy on long formulas mixing Chinese and English in the tests reported in arXiv:2509.22186. Its formula CDM score of 88.46 beat Qwen2.5-VL-72B’s 88.27.

#### 6.4.2 Embeddings in a shared vector space vs. translation first

**I recommend a shared vector space.** A multilingual embedding model maps Chinese and English text into the same space so you can retrieve across languages directly.

| Approach | Representative models | Dimensions / context | Key features | Primary sources |
|------|---------|--------------|---------|---------|
| **Shared space (2026 recommendation)** | `BGE-M3` | 1024 / 8K | Combines dense, sparse and multi-vector retrieval across 100+ languages. On MIRACL Chinese it scores 62.7 for Dense, 63.7 for Multi-vec and 64.9 for All, well ahead of mE5-large (56.0) and BM25 (17.5). | [BGE-M3 paper, arXiv 2402.03216](https://arxiv.org/abs/2402.03216) · [FlagEmbedding](https://github.com/FlagOpen/FlagEmbedding) |
| | `Qwen3-Embedding-8B` | 1024 / 32K | A dual encoder fine-tuned with LoRA. **Ranked #1 on MTEB Multilingual with 70.58 as of June 5, 2025.** Scored 75.22 on MTEB Eng v2 and 73.84 on C-MTEB. | [Qwen3 blog](https://qwenlm.github.io/blog/qwen3-embedding/) · [Qwen3-Embedding on GitHub](https://github.com/QwenLM/Qwen3-Embedding) |
| **New candidates in 2026** | `jina-embeddings-v5-text-small` / `voyage-4-large` / `Qwen3-VL-Embedding-8B` / `Granite-Embedding-Multilingual-R2` | Varies | All appear on the [MTEB leaderboard](https://huggingface.co/spaces/mteb/leaderboard), which listed 748 registered models on June 29, 2026. **Several vendors are aiming to beat 70.58.** Verify each score on the relevant task-specific leaderboard. | Official MTEB leaderboard |
| **Translate first (not recommended)** | Use an LLM to translate the query or document before embedding it. | — | Higher cost, more latency and translation errors that propagate downstream. **Use only as a fallback when multilingual embeddings are unavailable.** | — |

> ⚠️ **MMTEB remains the de facto standard for benchmarking multilingual embeddings in 2026.** It extends MTEB (arXiv 2210.07316) to 250+ languages and 500+ tasks ([MMTEB paper, arXiv 2502.13595](https://arxiv.org/abs/2502.13595), ICLR 2025). The latest version of the MTEB platform is v2.16.1 (2026-06-23), with 783 releases to date.

#### 6.4.3 Match the tokenizer you use for chunking to your model

> ⚠️ **tiktoken can encode a single Chinese, Japanese or Korean (CJK) character as two or more tokens.** Using `TokenTextSplitter` directly can split those tokens across a chunk boundary. That produces malformed Unicode and disrupts the meaning of the text.

**How to avoid it** ([LangChain documentation](https://docs.langchain.com/oss/python/integrations/splitters/split_by_token))
- ✅ Use `RecursiveCharacterTextSplitter.from_tiktoken_encoder`.
- ✅ Or use `CharacterTextSplitter.from_tiktoken_encoder`.
- ⚠️ Make sure every chunk is a complete, valid Unicode string.

**Another pitfall for LlamaIndex users** ([LlamaIndex LLM models documentation](https://developers.llamaindex.ai/python/framework/module_guides/models/llms/))
- The default global tokenizer is `tiktoken cl100k` (for gpt-3.5-turbo).
- All token counting, chunking and prompt construction depend on it.
- **Whenever you switch LLMs, update the tokenizer too.** Use `Settings.tokenizer = tiktoken.encoding_for_model(...)` or `transformers.AutoTokenizer.from_pretrained(...)`.

#### 6.4.4 Cross-language retrieval

| Scenario | Recommended approach | Notes |
|------|---------|------|
| **Cross-language search (English queries over Chinese documents or vice versa)** | Use `BGE-M3` or `Qwen3-Embedding-8B` for direct, zero-shot cross-language retrieval. | The models’ multilingual alignment lets you skip translation. |
| **Splitting a mixed corpus into datasets by language** | Use the same embedding model for every chunk in a given dataset. | The constraint from Section 3.1.5 still applies. Vectors must share a space to be comparable. |
| **Evaluation benchmarks** | [MKQA](https://github.com/apple/ml-mkqa) (Apple, 10k questions × 26 languages, anchored to Wikidata QIDs) and [XOR-Retrieve](https://github.com/AkariAsai/XORQA) (NAACL 2021, R@2kt / R@5kt) | — |

> 💡 **What we learned in 2026.** The [DELTA paper, arXiv 2601.02956](https://arxiv.org/abs/2601.02956) (Findings of ACL 2026) identifies three structural biases in multilingual RAG (mRAG) evaluation — exposure bias, a gold availability prior and cultural priors rooted in topic locality. Its central finding is that “Retrievers fundamentally favor monolingual alignment between query and document language.” When evaluating mRAG, beware of an apparent preference for English. The apparent preference comes from how the evidence is distributed. It doesn’t reflect an inherent bias in the model.

#### 6.4.5 Choosing a multilingual reranker

| Reranker | Capabilities | Best for | Primary sources |
|---------|------|------|---------|
| **Qwen3-Reranker-8B** | CMTEB-R **77.45** / MMTEB-R 72.94 / MTEB-R 69.02 / MLDR 70.19 / MTEB-Code 81.22. Supports instructions and a 32K context window. | Strongest for Chinese and my first choice for mixed Chinese and English text | [Qwen3 blog](https://qwenlm.github.io/blog/qwen3-embedding/) · [Hugging Face](https://huggingface.co/Qwen/Qwen3-Reranker-8B) |
| **bge-reranker-v2-m3** | Balanced performance across languages | General multilingual use | [FlagEmbedding](https://github.com/FlagOpen/FlagEmbedding) |
| **Vultr Retriever Prime-Qwen3.5-8B** (new in 2026) | A late-interaction multimodal retriever released under Apache-2.0. ViDoRe V1/V2/V3 scores of 0.9208 / 0.6818 / 0.6472. | Multimodal retrieval and mixed Chinese and English content with charts and text | [Vultr on Hugging Face](https://huggingface.co/vultr/VultronRetrieverPrime-Qwen3.5-8B) |

> ⚠️ **Avoid English-only rerankers** for Chinese content. Watch for versions with no explicit multilingual label, such as `bge-reranker-large` and `bge-reranker-v2-gemma`.

#### 6.4.6 OCR and document preprocessing

- Scans that mix Chinese and English **require** an OCR model with Chinese support. Options include `PaddleOCR-VL-1.6`, `MinerU 3.4 + PP-OCRv6` and the Chinese version of `DeepDoc`.
- ⚠️ An English OCR engine may turn the Chinese characters for “knowledge base” into pinyin or gibberish.
- If you use PaddleOCR, pick a 2026 release (the PaddleOCR-VL series with PP-OCRv6). Accuracy is over 11% higher than in the 2024 version.

---

## 7. Open-source licenses and commercial use

> Many teams overlook licensing when choosing a platform. Even the best technology is of little use if its license rules out the commercial product you want to build.

### 7.1 License comparison

| Project | Open-source license | Commercial use | Proprietary commercial products | Multi-tenant SaaS | Copyleft |
|------|---------|-----------|-----------|---------------|--------|
| **RAGFlow** | Apache-2.0 | ✅ Unrestricted | ✅ Yes | ✅ Yes | None |
| **Dify** | Modified Apache-2.0 | ⚠️ Conditional | ✅ Yes | ❌ Authorization required | None |
| **FastGPT** | Modified Apache-2.0 | ⚠️ Conditional | ✅ Yes | ❌ Authorization required | None |
| **Onyx** | MIT (core) + Enterprise | ✅ Unrestricted for core | ✅ Yes (core) | ⚠️ Enterprise features cost extra | None |
| **PrivateGPT** | Apache-2.0 | ✅ Unrestricted | ✅ Yes | ✅ Yes | None |
| **LightRAG** | MIT | ✅ Unrestricted | ✅ Yes | ✅ Yes | None |
| **AnythingLLM** | MIT | ✅ Unrestricted | ✅ Yes | ✅ Yes | None |
| **MaxKB** | GPL-3.0 | ❌ Strong copyleft | ❌ No | ❌ No | **Strong** |
| **QAnything** | **AGPL-3.0** | ❌ Strong copyleft (including network use) | ❌ No | ❌ No | **Strong** |
| **GBrain** (4.7) | MIT | ✅ Unrestricted | ✅ Yes | ✅ Yes | None |
| **Mem0** (4.7) | Apache-2.0 | ✅ Unrestricted | ✅ Yes | ✅ Yes | None |
| **Graphiti** (4.7) | Apache-2.0 | ✅ Unrestricted | ✅ Yes | ✅ Yes | None |
| **Cognee** (4.7) | Apache-2.0 | ✅ Unrestricted | ✅ Yes | ✅ Yes | None |
| **Letta** (4.7) | Apache-2.0 | ✅ Unrestricted | ✅ Yes | ✅ Yes | None |
| **A-RAG** (4.7) | MIT | ✅ Unrestricted | ✅ Yes | ✅ Yes | None |

### 7.2 What the terms mean in practice

#### 7.2.1 Broad commercial rights under Apache-2.0 and MIT

**RAGFlow, PrivateGPT, LightRAG and AnythingLLM** all fall into this category. The same goes for **GBrain and A-RAG (MIT) and Mem0, Graphiti, Cognee and Letta (Apache-2.0)** from Section 4.7.

- ✅ You can use, modify and distribute the software commercially and sell closed-source products.
- ✅ You can offer SaaS and multi-tenant services.
- ✅ Apache-2.0 automatically grants a patent license.
- ✅ MIT permits sublicensing.
- **The only obligations** are to retain the original LICENSE file and document any modifications. You can keep your changes private.

> **My conclusion.** Any of these projects can serve directly as the foundation for a commercial product.

#### 7.2.2 Conditions on commercial use of Dify and FastGPT

Dify and FastGPT add nearly identical restrictions to the standard Apache-2.0 license.

**❌ Restriction 1. Multi-tenant SaaS requires commercial authorization.**

> "Unless explicitly authorized in writing, you may not use the source code to operate a **multi-tenant SaaS service**."
>
> One tenant is defined as one workspace.

**❌ Restriction 2. You must keep the logo and copyright notices.**

> You may not remove or modify the logo or copyright notices in the console or application while using the software.

**What this means for commercial use**

| Use case | Allowed? |
|---------|---------|
| Single-tenant internal deployment | ✅ Yes |
| Use as a back-end API service | ✅ Generally yes |
| Sell a modified, closed-source single-tenant edition | ✅ Yes |
| Run a multi-tenant SaaS platform | ❌ **Written authorization required** |
| Remove the brand logo and sell a white-label product | ❌ **No** |

#### 7.2.3 Onyx’s open-core model

Onyx takes a different approach with its **open-core** business model.

- ✅ **The core code is MIT-licensed**, so you can use it freely in commercial products, closed-source software and SaaS.
- 🔒 **Enterprise features** such as SSO, advanced permissions and auditing live in `ee/` under a separate Onyx Enterprise License. Commercial use of those features requires payment.
- The terms are clearer than those of the modified Apache licenses. The open-source core is free, extra features cost money and there are no restrictions on logos or multi-tenancy.

#### 7.2.4 Strong copyleft in MaxKB and QAnything

Both **MaxKB (GPL-3.0)** and **QAnything (AGPL-3.0)** use strong copyleft licenses.

- ❌ **Copyleft extends to derivative works.** You must release them as open source under the same license.
- ❌ **You can’t keep the code closed.** If you modify and distribute the software, you must make the source available.
- ❌ **The AGPL goes further.** Providing a service over a network (SaaS) also triggers source disclosure obligations.
- ❌ **Embedding the code in a proprietary product can subject the entire product to the license.**

> **My conclusion.** I’d limit these projects to internal use or study and avoid building a commercial product on them. QAnything’s development has also largely stalled, giving me a second reason to rule it out.

#### 7.2.5 A 2026 licensing change for document parsers

> My previous survey in June 2025 didn’t cover this licensing development.

On **April 18, 2026 (v3.1.0)**, **[MinerU](https://github.com/opendatalab/MinerU)** switched from **AGPLv3** to the **MinerU Open Source License, based on Apache 2.0** (see [LICENSE.md](https://github.com/opendatalab/MinerU/blob/master/LICENSE.md)). The change is an important signal for companies considering commercial use.

**What changed for commercial products**
- Before the switch (MinerU ≤ 3.0), AGPLv3’s strong copyleft extended to commercial products that integrated the software.
- After the switch (MinerU ≥ 3.1), commercial use, closed-source products and distribution are allowed. See LICENSE.md for the exact terms.
- **RAGFlow has supported MinerU as a back-end parser since v0.21.1 (2025-10-23)**, so the licensing risk for this pairing was gone after April 2026.

> 💡 **When to reconsider MinerU.** If you ruled out this combination in 2025 because of MinerU’s AGPLv3 license, it’s worth another look. For the mixed Chinese and English RAG use case in Section 6.4 in particular, MinerU 3.4 (2026-06-18) with PP-OCRv6 is currently one of the best open-source OCR options for scanned documents.

---

## 8. Decision matrix

| What you need | Recommendation | Why |
|---------|---------|---------|
| **The strongest protection against hallucinations in a commercial product** | **RAGFlow** | Combines both approaches through built-in GraphRAG, has no commercial restrictions under Apache-2.0 and offers the most mature chunking templates. |
| **An enterprise knowledge base or search across many sources** | **Onyx** | 40+ sources, traceable citations and a free core under the open-core model |
| **A Chinese-language knowledge base with an OpenAI-compatible API** | **FastGPT** | Strong knowledge retrieval and accessible workflow tools. Check the SaaS authorization requirements. |
| **Privacy or offline operation with API access** | **PrivateGPT** | 100% local, API-first and licensed under Apache-2.0 |
| **Flexible orchestration and custom pipelines** | **Dify** | Visual pipelines and a plugin ecosystem. Check the multi-tenancy restrictions. |
| **A production RAG system you build in code** | **Haystack** | Clear architecture, adoption by organizations such as The Economist and RAGAS evaluation support |
| **A fully local or offline project to learn from** | **QAnything** | Works without internet access. Take care with the AGPL and stalled development. |
| **A quick proof of concept** | **MaxKB / AnythingLLM** | One-click deployment, ready to use out of the box. Check MaxKB’s GPL terms. |
| **Long-term agent memory across sessions** | **GBrain / Mem0 / Graphiti** (see Section 4.7) | All three use MIT or Apache licenses and support relationships between entities that evolve over time. |

> RAGFlow is the only platform whose multilingual support I verified against primary sources. Starting with v0.21.1, RAGFlow added integrations with MinerU and later Docling. Its README is available in 10 languages. RAGFlow relies on MinerU to parse mixed Chinese and English text. This survey didn’t check the other projects’ 2026 multilingual updates against primary sources.

---

## 9. Pitfalls to avoid

Section 8 gives recommendations by use case. Here are the traps I’d watch for across the board.

- **Don’t build a commercial product on MaxKB (GPL-3.0) or QAnything (AGPL-3.0)** unless you’re willing to open-source the entire product.
- **Don’t skip reranking.** One API call can improve relevance by 10–30%, giving you the best return on investment for reducing hallucinations.
- **Don’t rely on conventional vector RAG for reasoning or statistical questions.** Use GraphRAG for those tasks. Tests showed a 6% drop in hallucinations.
- **Check the languages your embedding model supports.** An English model can perform much worse on Chinese text.
- **Test retrieval before going live.** Verify that the system can find the material you need. Otherwise, all the work downstream goes to waste.
- **Avoid monolingual embedding models and rerankers for mixed Chinese and English corpora.** My first choices are `BGE-M3` or `Qwen3-Embedding-8B` for a shared vector space and `Qwen3-Reranker-8B` or `bge-reranker-v2-m3` for reranking. See Section 6.4.
- **Check the tokenizer’s handling of CJK characters.** LangChain’s `TokenTextSplitter` can produce malformed Unicode in mixed Chinese and English text, destroying a chunk’s meaning. Switch to `RecursiveCharacterTextSplitter.from_tiktoken_encoder`. In LlamaIndex, update the global tokenizer whenever you change LLMs.
- **Beware of the apparent preference for English on MTEB’s multilingual leaderboards.** The DELTA paper (Findings of ACL 2026) traces it to the distribution of evidence, ruling out an intrinsic model bias as the explanation ([arXiv 2601.02956](https://arxiv.org/abs/2601.02956)).
- **Don’t build a commercial product on a pre-2025 version of MinerU (AGPLv3).** In April 2026, v3.1.0 switched to the MinerU Open Source License, an Apache 2.0 derivative that allows commercial use.

When comparing candidates, check each one against the five techniques in Section 4.5 — reranking, hybrid retrieval, citations, parent-child chunking and knowledge graphs.

---

## References

| Project | GitHub | Documentation |
|------|--------|------|
| RAGFlow | [github.com/infiniflow/ragflow](https://github.com/infiniflow/ragflow) | [ragflow.io/docs](https://ragflow.io/docs/) |
| Dify | [github.com/langgenius/dify](https://github.com/langgenius/dify) | [docs.dify.ai](https://docs.dify.ai) |
| FastGPT | [github.com/labring/FastGPT](https://github.com/labring/FastGPT) | [doc.fastgpt.in](https://doc.fastgpt.in) |
| Onyx | [github.com/onyx-dot-app/onyx](https://github.com/onyx-dot-app/onyx) | [docs.onyx.app](https://docs.onyx.app) |
| PrivateGPT | [github.com/zylon-ai/private-gpt](https://github.com/zylon-ai/private-gpt) | [docs.privategpt.dev](https://docs.privategpt.dev) |
| LightRAG | [github.com/HKUDS/LightRAG](https://github.com/HKUDS/LightRAG) | [GitHub Wiki](https://github.com/HKUDS/LightRAG/wiki) |
| AnythingLLM | [github.com/Mintplex-Labs/anything-llm](https://github.com/Mintplex-Labs/anything-llm) | [anythingllm.com](https://anythingllm.com) |
| MaxKB | [github.com/1Panel-dev/MaxKB](https://github.com/1Panel-dev/MaxKB) | [maxkb.cn](https://maxkb.cn) |
| QAnything | [github.com/netease-youdao/QAnything](https://github.com/netease-youdao/QAnything) | [GitHub README](https://github.com/netease-youdao/QAnything) |
| Haystack | [github.com/deepset-ai/haystack](https://github.com/deepset-ai/haystack) | [haystack.deepset.ai](https://haystack.deepset.ai) |
| LlamaIndex | [github.com/run-llama/llama_index](https://github.com/run-llama/llama_index) | [docs.llamaindex.ai](https://docs.llamaindex.ai) |
| Pathway | [github.com/pathwaycom/pathway](https://github.com/pathwaycom/pathway) | [pathway.com/developers](https://pathway.com/developers/) |
| txtai | [github.com/neuml/txtai](https://github.com/neuml/txtai) | [neuml.github.io/txtai](https://neuml.github.io/txtai) |
| Microsoft GraphRAG | [github.com/microsoft/graphrag](https://github.com/microsoft/graphrag) | [microsoft.github.io/graphrag](https://microsoft.github.io/graphrag/) |
| GBrain | [github.com/garrytan/gbrain](https://github.com/garrytan/gbrain) | [Architecture deep dive (Vectorize)](https://vectorize.io/articles/what-is-gbrain) |
| Mem0 | [github.com/mem0ai/mem0](https://github.com/mem0ai/mem0) | [docs.mem0.ai](https://docs.mem0.ai) |
| Graphiti | [github.com/getzep/graphiti](https://github.com/getzep/graphiti) | Zep’s temporal context graph engine |
| Cognee | [github.com/topoteretes/cognee](https://github.com/topoteretes/cognee) | AI memory and a self-hosted knowledge graph |
| Letta | [github.com/letta-ai/letta](https://github.com/letta-ai/letta) | Stateful agent platform (formerly MemGPT) |
| A-RAG | [github.com/Ayanami0730/arag](https://github.com/Ayanami0730/arag) | [arXiv 2602.03442](https://arxiv.org/abs/2602.03442) |

### Further reading and expert perspectives

- [florinelchis: Top 10 RAG Frameworks by Stars (Jan 2026)](https://florinelchis.medium.com/top-10-rag-frameworks-on-github-by-stars-january-2026-e6edff1e0d91) — A data-driven ranking by the founder of Relari AI
- [Onyx: Enterprise RAG Platforms 2026 Buyer's Guide](https://onyx.app/insights/enterprise-rag-platforms-2026) — Market size estimates for enterprise RAG
- [Using and Optimizing Knowledge Graphs in RAGFlow](https://zhuanlan.zhihu.com/p/1891156928022939096) — Hands-on tests of RAGFlow’s GraphRAG integration
- [Leveraging Graph-Based Efficiency to Minimize Hallucinations (ACL 2025 GenAIK)](https://aclanthology.org/2025.genaik-1.6/) — The original study reporting a 6% reduction in hallucinations and 80% lower token use with GraphRAG
- [Enterprise Onyx in Production at Univeris](https://www.linkedin.com/pulse/enterprise-onyx-from-deployment-production-ready-ai-mike-sidorenko-vqnwc) — A real deployment with 1.1 million documents and 0.4-second response times
- [RAG vs. GraphRAG: A Performance Analysis (Tailored AI)](https://tailoredai.substack.com/p/rag-vs-graphrag-a-performance-analysis) — A systematic comparison of single-hop and multi-hop accuracy
- [GraphRAG vs LightRAG: Accuracy or Cost 2026](https://www.bestaiweb.ai/microsoft-graphrag-vs-lightrag-the-accuracy-versus-cost-race-defining-knowledge-graph-rag-in-2026/) — The trade-off between cost and accuracy
- [FastGPT’s Tagging Method in Practice](https://zhuanlan.zhihu.com/p/1932186076337898898) — An 80% improvement in Q&A accuracy across multiple knowledge bases
- [A Deep Dive into RAG Engineering (puppylpg)](https://puppylpg.github.io/ai/2026/06/13/rag-core-knowledge/) — The most comprehensive engineering account of chunking, the evolution of embeddings, reranking, RRF, evaluation and multiple layers of protection against hallucinations
- [Testing Four RAG Architectures (joinlearn)](https://www.joinlearn.com/blog/agentic-rag-graphrag-guide) — A comparison of naive RAG, advanced RAG, GraphRAG and agentic RAG on the same corpus, with setup instructions for Dify
- [Agentic RAG: A Survey (arXiv 2501.09136)](https://arxiv.org/abs/2501.09136) — The academic survey behind “naive RAG is dead,” covering six types of agentic architecture
- [Choosing Between GraphRAG and Vector RAG (TianPan, 2026)](https://tianpan.co/blog/2026-04-19-graphrag-vs-vector-rag-architecture-decision) — 86% vs. 32% accuracy, 73% of failures at retrieval and four stages of migration
- [GraphRAG in Production (AgentMarketCap, 2026)](https://agentmarketcap.ai/blog/2026/05/02/graphrag-vs-vector-rag-production-agent-pipelines) — Accuracy rising from 43% to 91% with zero hallucinations, and indexing costs falling from $33k to $33
- [RAG Evaluation Frameworks in 2026: RAGAS, TruLens and DeepEval](https://callsphere.ai/blog/rag-evaluation-frameworks-2026-ragas-trulens-deepeval) — A comparison of metrics and tools for continuous evaluation
- [Microsoft’s LazyGraphRAG blog post](https://www.microsoft.com/en-us/research/blog/lazygraphrag-setting-a-new-standard-for-quality-and-cost/) — Indexing at 0.1% of the original cost and a 700-fold reduction in query costs
- [What Is GBrain? (Vectorize)](https://vectorize.io/articles/what-is-gbrain) — A full guide to GBrain’s three layers, BrainBench and all 34 skills
- [Mem0’s New Memory Algorithm (April 2026)](https://github.com/mem0ai/mem0) — A LongMemEval score of 94.8, BEAM 10M and single-pass, ADD-only extraction
- [Graphiti vs. GraphRAG (getzep)](https://github.com/getzep/graphiti) — Temporal context graphs, subsecond latency and bitemporal tracking
- [A-RAG: Scaling Agentic RAG (arXiv 2602.03442)](https://arxiv.org/abs/2602.03442) — Hierarchical retrieval interfaces and state-of-the-art multi-hop Q&A
- [15 Best Open-Source RAG Frameworks 2026 (Firecrawl)](https://www.firecrawl.dev/blog/best-open-source-rag-frameworks) — A comparative ranking that includes Mem0 and R2R

---

*This survey covers information available through June 2026. Star counts, licenses and features can change, so check the latest release before making a final decision. The hallucination figures and benchmark results come from the ACL 2025 paper, the Agentic RAG survey (arXiv 2501.09136), the systematic evaluation in arXiv 2502.11371, Tailored AI, NVIDIA’s GraphRAG tests, the AWS Strands comparison, the 2026 production reviews by TianPan and AgentMarketCap and the Onyx deployment at Univeris.*
