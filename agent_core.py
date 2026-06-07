import time
import logging
from tools import TOOL_REGISTRY

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("AgentCore")

def execute_agent_tool(tool_name: str, tool_args: dict) -> str:
    """
    Executes a registered tool from the TOOL_REGISTRY using tool_args.
    Includes simple exponential backoff retry logic:
    If a tool fails (especially the 'web_scrape' tool which may fail due to 
    remote rate-limiting, temporary IP throttling, or connection timeouts):
    - 1st retry: wait 1 second
    - 2nd retry: wait 2 seconds
    - 3rd retry: wait 4 seconds
    Max retries: 3.
    """
    if tool_name not in TOOL_REGISTRY:
        error_msg = f"Tool '{tool_name}' is not registered in TOOL_REGISTRY."
        logger.error(error_msg)
        return error_msg

    # Important fix: Retrieve tool function and invoke with unpacked args
    tool_fn = TOOL_REGISTRY[tool_name]
    
    max_retries = 3
    attempt = 0
    
    while True:
        try:
            # Try invoking the tool function
            obs = tool_fn(**tool_args)
            return obs
        except Exception as e:
            attempt += 1
            if attempt > max_retries:
                logger.error(f"Tool '{tool_name}' failed after {max_retries} retries. Error: {e}")
                raise e
            
            # Simple exponential backoff power of 2: 1s, 2s, 4s
            backoff_delay = 2 ** (attempt - 1)
            logger.warning(
                f"Tool '{tool_name}' execution failed. Attempt {attempt}/{max_retries}. "
                f"Retrying in {backoff_delay} seconds... Error: {e}"
            )
            time.sleep(backoff_delay)
