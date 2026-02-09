import json
import boto3
from langchain_community.chat_models import BedrockChat
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain.vectorstores import FAISS
from langchain.chains import RetrievalQA
from langchain.schema import Document
from langchain.text_splitter import RecursiveCharacterTextSplitter



# Configure HuggingFace Transformer-based Embeddings
def configure_embeddings():
    return HuggingFaceEmbeddings(model_name="sentence-transformers/all-MiniLM-L6-v2")


def configure_retriever(context):
    """
    Creates a FAISS retriever for the given HTML context.

    - If the context is small, use it as a single document.
    - If the context is large, split it into smaller chunks before creating the retriever.

    :param context: A single HTML string representing the DOM structure.
    :return: FAISS retriever
    """
    embedding_model = configure_embeddings()  # Ensure this function returns a valid embedding model

    # Define a threshold for splitting (e.g., 5000 characters)
    SPLIT_THRESHOLD = 5000  

    if len(context) <= SPLIT_THRESHOLD:
        # Treat the whole context as a single document
        documents = [Document(page_content=context, metadata={"source": "html_input"})]
    else:
        # Use a text splitter for large HTML content
        text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=2000,  # Define chunk size
            chunk_overlap=200,  # Overlap to maintain context across splits
            separators=["\n", ">", "<"]  # Better splits on HTML tags
        )
        split_texts = text_splitter.split_text(context)
        documents = [Document(page_content=chunk, metadata={"source": "html_input"}) for chunk in split_texts]

    # Create FAISS vector database with the processed documents
    vector_db = FAISS.from_documents(documents, embedding_model)
    
    return vector_db.as_retriever()


# Configure LLM Model (Claude 3.5 via Amazon Bedrock)
def configure_llm():
    return BedrockChat(
        model_id="anthropic.claude-3-5-sonnet-20240620-v1:0", 
        client=boto3.client("bedrock-runtime", region_name="us-east-1"),
        model_kwargs={
            "max_tokens": 4000
        }
    )

# Configure Retrieval QA Chain
def configure_qa_chain(retriever, llm, prompt):
    return RetrievalQA.from_chain_type(
        llm=llm,
        retriever=retriever,
        chain_type="stuff",
        chain_type_kwargs={"prompt": prompt}
    )
