from langchain_huggingface import ChatHuggingFace, HuggingFaceEndpoint
from langchain_core.messages import HumanMessage, SystemMessage

HF_API_KEY = ""

llm = HuggingFaceEndpoint(
    repo_id="meta-llama/Llama-3.1-8B-Instruct",
    huggingfacehub_api_token=HF_API_KEY,
    task="conversational",
    max_new_tokens=512,
    temperature=0.7,
)

chat = ChatHuggingFace(llm=llm)

def ask_llm(system_prompt: str, user_message: str) -> str:
    messages = [
        SystemMessage(content=system_prompt),
        HumanMessage(content=user_message),
    ]
    response = chat.invoke(messages)
    content = getattr(response, "content", "")
    if not str(content).strip():
        raise ValueError("LLM returned an empty response")
    return content
