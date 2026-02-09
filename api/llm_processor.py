from llm_pipeline import configure_llm, configure_qa_chain, configure_retriever, configure_qa_chain
from langchain.prompts import PromptTemplate
from langchain.chains import LLMChain
import json
import os
import re


SUBTITLE_DIR = "./resources/subtitles"

def getContext(video_name) :
    subtitle_path = os.path.join(SUBTITLE_DIR, f"{video_name}.txt")

    if not os.path.exists(subtitle_path):
        return "Subtitle file not found."

    with open(subtitle_path, "r") as f:
        subtitle_text = f.read()
    
    return subtitle_text

def llm_get_query_response(query, video_name) :

    llm = configure_llm()
    
    context = getContext(video_name)

    if context == "Subtitle file not found.":
        return context

    retriever = configure_retriever(context)

    prompt= """
        Answer the user's query based on the transcript below.

        Transcript: {context}

        User Query: {question}

        Answer:
    """

    prompt_template = PromptTemplate(
        input_variables=["context", "question"],
        template=prompt
    )

    qa_chain = configure_qa_chain(retriever, llm, prompt_template)

    try:
        result = qa_chain.run(query)
        
    except Exception as e:
        print("Error from LLM QA Chain:", e)
        return "Sorry, I couldn't process the query right now."

    return result


def llm_categorize_user(responses, category_descriptions):
    llm = configure_llm()

    prompt = """
    Based on the survey responses and category descriptions below, return a JSON array of the most appropriate category names the user belongs to.

    Important: Only return the array and nothing else. Do not include any explanation.

    Survey Responses:
    {responses}

    Category Descriptions:
    {categories}
    """

    chain = LLMChain(
        llm=llm,
        prompt=PromptTemplate(
            input_variables=["responses", "categories"],
            template=prompt
        )
    )

    raw_output = chain.run({
        "responses": json.dumps(responses, indent=2),
        "categories": json.dumps(category_descriptions, indent=2)
    })

    try:
        return json.loads(raw_output)
    except json.JSONDecodeError:
        match = re.search(r"\[.*?\]", raw_output, re.DOTALL)
        if match:
            return json.loads(match.group(0))
        else:
            raise ValueError("Could not extract category list from LLM response.")
        



def llm_generate_video_question_bank(transcript):
    llm = configure_llm()

    prompt = """
    You are a quesion bank generator AI.

    Using the transcript of a financial education video, generate a JSON array of questions in the format shown below.

    JSON Format Example:
    [
        {{
            "question": "What is the capital of India?",
            "type": "single-choice",
            "options": ["Delhi", "Mumbai", "Pune"],
            "correctAnswer": "Delhi"
        }},
        {{
            "question": "What all cities are located in India?",
            "type": "multi-choice",
            "options": [
                "Delhi",
                "Mumbai",
                "Pune",
                "New york",
                "London",
                "Tokyo"
            ],
            "correctAnswer": ["Delhi", "Mumbai", "Pune"]
        }}
    ]

    Rules:
    - Generate exactly 30 questions.
    - Use question types: "single-choice", "multi-choice", or "yes-no".
    - Use the transcript to create educational, comprehension, or reflective questions.
    - Output valid JSON only. No explanations.
    - Ensure JSON is properly formed.

    Transcript:
    {transcript}
    """

    print("Initializing LLMChain")
    chain = LLMChain(
        llm=llm,
        prompt=PromptTemplate(
            input_variables=["transcript"],
            template=prompt
        )
    )

    print("Running LLMChain on Prompt")
    raw_output = chain.run({
        "transcript": transcript
    })

    try:
        return json.loads(raw_output)
    
    except json.JSONDecodeError:
        print("Difficulty in extracting question bank JSON from LLM response")

        match = re.search(r"\[.*?\]", raw_output, re.DOTALL)
        if match:
            return json.loads(match.group(0))
        else:
            raise ValueError("Could not extract question bank JSON from LLM response.")
